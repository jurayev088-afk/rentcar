"use client";

import { useMemo, useState } from "react";
import {
  Button,
  Empty,
  Form,
  Input,
  Select,
  Spin,
  Tag,
  App,
} from "antd";
import { AlertTriangle, Send } from "lucide-react";
import { useMarkHubSeen } from "@/src/hooks/use-mark-hub-seen";
import {
  useCreateShikoyat,
  useMyShikoyatlar,
} from "@/src/hooks/use-shikoyatlar";
import { shikoyatFingerprint } from "@/src/lib/hub-unseen";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

const { TextArea } = Input;

const SUBJECT_VALUES = ["bron", "payment", "car", "company", "other"] as const;

const STATUS_KEYS: Record<string, { key: MessageKey; color: string }> = {
  NEW: { key: "comp.status.NEW", color: "blue" },
  IN_REVIEW: { key: "comp.status.IN_REVIEW", color: "orange" },
  RESOLVED: { key: "comp.status.RESOLVED", color: "green" },
  REJECTED: { key: "comp.status.REJECTED", color: "red" },
};

function typeKey(value: string): MessageKey {
  const map: Record<string, MessageKey> = {
    bron: "comp.type.bron",
    payment: "comp.type.payment",
    car: "comp.type.car",
    company: "comp.type.company",
    other: "comp.type.other",
  };
  return map[value] ?? "comp.type.other";
}

export default function ShikoyatlarPage({
  variant,
}: {
  variant: "owner" | "renter";
}) {
  const { t, locale } = useLocale();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const { data, isLoading, refetch } = useMyShikoyatlar();
  const create = useCreateShikoyat();
  const [submitting, setSubmitting] = useState(false);

  const dateLocale =
    locale === "ru" ? "ru-RU" : locale === "uz-cyrl" ? "uz-Cyrl-UZ" : "uz-UZ";

  const items = data?.items ?? [];
  const seenItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        fingerprint: shikoyatFingerprint(item),
      })),
    [items],
  );
  useMarkHubSeen("shikoyatlar", seenItems, !isLoading && Boolean(data));

  const subjectOptions = SUBJECT_VALUES.map((value) => ({
    label: t(typeKey(value)),
    value,
    subject: t(typeKey(value)),
  }));

  const onFinish = async (values: {
    type: string;
    description: string;
  }) => {
    const option = subjectOptions.find((o) => o.value === values.type);
    setSubmitting(true);
    try {
      await create.mutateAsync({
        type: values.type,
        subject: option?.subject ?? values.type,
        description: values.description.trim(),
      });
      message.success(t("comp.sent"));
      form.resetFields();
      void refetch();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message;
      message.error(
        Array.isArray(msg)
          ? msg[0]
          : typeof msg === "string"
            ? msg
            : t("comp.fail"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (value: string) => {
    try {
      return new Intl.DateTimeFormat(dateLocale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value));
    } catch {
      return value;
    }
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          {t(variant === "owner" ? "help.owner.kicker" : "help.renter.kicker")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">{t("comp.title")}</h1>
        <p className="mt-1 text-sm text-[#6d7a73]">{t("comp.subtitle")}</p>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff4e8] text-[#c2410c]">
            <AlertTriangle size={16} />
          </div>
          <div>
            <h2 className="text-[14px] font-bold leading-4 text-[#1f2d25]">
              {t("comp.sendTitle")}
            </h2>
            <p className="text-[11px] text-[#6d7a73]">{t("comp.sendHint")}</p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          requiredMark={false}
          className="[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!h-auto [&_.ant-form-item-label>label]:!text-[12px]"
        >
          <Form.Item
            label={t("comp.type")}
            name="type"
            rules={[{ required: true, message: t("comp.needType") }]}
          >
            <Select
              placeholder={t("comp.typePh")}
              options={subjectOptions.map(({ label, value }) => ({
                label,
                value,
              }))}
              className="!h-9"
            />
          </Form.Item>

          <Form.Item
            label={t("comp.desc")}
            name="description"
            rules={[
              { required: true, message: t("comp.needDesc") },
              { min: 5, message: t("comp.minChars") },
            ]}
          >
            <TextArea
              rows={2}
              maxLength={2000}
              placeholder={t("comp.descPh")}
              className="!rounded-lg !text-[13px]"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            icon={<Send size={14} />}
            className="!h-9 !w-full !rounded-full !border-0 !bg-[#00863e] !text-[13px] !font-bold hover:!bg-[#006f35] sm:!w-auto sm:!px-5"
          >
            {t("comp.send")}
          </Button>
        </Form>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <h2 className="mb-2 text-[14px] font-bold text-[#1f2d25] sm:text-lg">
          {t("comp.mine")}
        </h2>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spin />
          </div>
        ) : items.length === 0 ? (
          <Empty description={t("comp.empty")} className="py-4" />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const status = STATUS_KEYS[item.status];
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-[var(--h-line)] bg-[var(--h-card)] p-2.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="text-[13px] font-semibold text-[#1f2d25]">
                      {t(typeKey(item.type))}
                    </p>
                    <Tag color={status?.color ?? "default"} className="!m-0 !text-[11px]">
                      {status ? t(status.key) : item.status}
                    </Tag>
                  </div>
                  <p className="mt-1 text-[12px] leading-5 text-[#6d7a73]">
                    {item.description}
                  </p>
                  {item.adminReply && (
                    <div className="mt-2 rounded-lg border border-[var(--h-line)] bg-[var(--h-card)] p-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#00863e]">
                        {t("comp.crmReply")}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#2f6b49]">
                        {item.adminReply}
                      </p>
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] text-[#9aa59e]">
                    {formatDate(item.createdAt)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
