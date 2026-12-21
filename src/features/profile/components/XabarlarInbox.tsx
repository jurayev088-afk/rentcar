"use client";

import { App, Button, Empty, Spin, Tag } from "antd";
import { Bell, CheckCheck, MailOpen, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  useClearNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/src/hooks/use-notifications";
import { localizeStatusText } from "@/src/lib/uz-labels";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

function asText(value: unknown, fallback = "") {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value instanceof Date) return value.toISOString();
  return fallback;
}

function formatDate(value: unknown) {
  const raw = asText(value);
  if (!raw) return "";
  try {
    return new Intl.DateTimeFormat("uz-UZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(raw));
  } catch {
    return raw;
  }
}

function typeLabel(
  t: (key: MessageKey) => string,
  type: string,
  entityType?: string | null,
) {
  if (entityType === "SupportTicket" || type === "YANGI_MUROJAAT") {
    return t("inbox.ticket");
  }
  if (entityType === "Complaint" || type === "YANGI_SHIKOYAT") {
    return t("inbox.complaint");
  }
  if (type.includes("BRON")) return t("inbox.bron");
  if (type.includes("TOLOV")) return t("inbox.pay");
  return t("sidebar.messages");
}

export default function XabarlarInbox({
  roleLabel,
}: {
  roleLabel: string;
}) {
  const { message, modal } = App.useApp();
  const { t } = useLocale();
  // localStorage token SSR’da yo‘q — mount bo‘lguncha bir xil skeleton
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { data, isLoading, isError, refetch } = useNotifications(mounted);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const clearAll = useClearNotifications();

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;
  const showLoading = !mounted || isLoading;

  const onMarkRead = async (id: string, isRead: boolean) => {
    if (isRead) return;
    try {
      await markRead.mutateAsync(id);
    } catch {
      message.error(t("inbox.readFail"));
    }
  };

  const onMarkAll = async () => {
    try {
      await markAll.mutateAsync();
      message.success(t("inbox.readAllOk"));
    } catch {
      message.error(t("inbox.refreshFail"));
    }
  };

  const confirmClearAll = () => {
    if (items.length === 0) {
      message.info(t("inbox.noneToDelete"));
      return;
    }
    modal.confirm({
      title: t("inbox.deleteTitle"),
      okText: t("inbox.deleteOk"),
      cancelText: t("own.no"),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await clearAll.mutateAsync();
          message.success(t("inbox.cleared"));
        } catch {
          message.error(t("inbox.deleteFail"));
          throw new Error("clear failed");
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="hidden rounded-3xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
              {roleLabel}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
              {t("sidebar.messages")}
            </h1>
            <p className="mt-1 text-sm text-[#6d7a73]">
              {t("inbox.subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Tag className="!m-0 !rounded-full !border-0 !bg-[#eaf6ef] !px-3 !py-1 !text-[#00863e]">
                {t("inbox.unreadCount", { n: unreadCount })}
              </Tag>
            )}
            <Button
              icon={<CheckCheck size={16} />}
              disabled={unreadCount === 0 || markAll.isPending}
              onClick={() => void onMarkAll()}
              className="!h-10 !rounded-full"
            >
              {t("inbox.readAll")}
            </Button>
            <Button
              danger
              icon={<Trash2 size={16} />}
              disabled={items.length === 0 || clearAll.isPending}
              loading={clearAll.isPending}
              onClick={confirmClearAll}
              className="!h-10 !rounded-full !border-0 !bg-red-600 !text-white hover:!bg-red-700"
            >
              {t("common.clear")}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 lg:hidden">
        <Button
          icon={<CheckCheck size={16} />}
          disabled={unreadCount === 0 || markAll.isPending}
          onClick={() => void onMarkAll()}
          className="!h-10 !rounded-full"
        >
          {t("inbox.readAll")}
        </Button>
        <Button
          danger
          icon={<Trash2 size={16} />}
          disabled={items.length === 0 || clearAll.isPending}
          loading={clearAll.isPending}
          onClick={confirmClearAll}
          className="!h-10 !rounded-full !border-0 !bg-red-600 !text-white hover:!bg-red-700"
        >
          {t("common.clear")}
        </Button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        {showLoading ? (
          <div className="flex justify-center py-16">
            <Spin />
          </div>
        ) : isError ? (
          <div className="space-y-3 py-12 text-center">
            <p className="text-sm text-[#6d7a73]">{t("inbox.loadFail")}</p>
            <Button onClick={() => void refetch()}>{t("common.retry")}</Button>
          </div>
        ) : items.length === 0 ? (
          <Empty
            className="py-16"
            description={t("inbox.empty")}
          />
        ) : (
          <ul className="divide-y divide-[#eef2f0]">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void onMarkRead(item.id, item.isRead)}
                  className={`flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-[#f7faf8] sm:px-6 ${
                    item.isRead ? "bg-white" : "bg-[#f3faf6]"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.isRead
                        ? "bg-[#eef2f0] text-[#6d7a73]"
                        : "bg-[#eaf6ef] text-[#00863e]"
                    }`}
                  >
                    {item.isRead ? <MailOpen size={18} /> : <Bell size={18} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#1f2d25]">
                        {localizeStatusText(asText(item.title, "Xabar"))}
                      </p>
                      <Tag className="!m-0 !rounded-full !border-0 !bg-[#eef2f0] !text-[#4d5a53]">
                        {typeLabel(t, asText(item.type), asText(item.entityType) || null)}
                      </Tag>
                      {!item.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#00863e]" />
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-[#6d7a73]">
                      {localizeStatusText(asText(item.body))}
                    </p>
                    <p className="mt-2 text-xs text-[#9aa59e]">
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
