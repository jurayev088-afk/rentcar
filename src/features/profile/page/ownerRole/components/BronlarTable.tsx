"use client";

import { useMemo, useRef, useState } from "react";
import {
  Table,
  Button,
  Image,
  Space,
  Tooltip,
  Empty,
  App,
  Dropdown,
} from "antd";
import {
  PhoneOutlined,
  CalendarOutlined,
  UserOutlined,
  MoreOutlined,
  IdcardOutlined,
  FileImageOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps } from "antd";
import {
  useAttachBookingPassport,
  useCompanyBookings,
  useConfirmBooking,
  useHideCompanyBookings,
  useRejectBooking,
  type ApiBooking,
} from "@/src/hooks/use-bookings";
import { useMarkHubSeen } from "@/src/hooks/use-mark-hub-seen";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { bookingFingerprint } from "@/src/lib/hub-unseen";
import { formatMoney } from "@/src/lib/format";
import { bookingPassportSrc, carPrimaryImage } from "@/src/lib/media";
import { DocImage } from "@/src/components/DocImage";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

const statusStyles: Record<string, string> = {
  PENDING_COMPANY: "bg-[#fff4e5] text-[#c47a10] ring-[#f0d4a8]",
  CONFIRMED: "bg-[#eaf6ef] text-[#00863e] ring-[#b9dfc6]",
  REJECTED: "bg-red-50 text-red-600 ring-red-200",
  CANCELLED: "bg-red-50 text-red-600 ring-red-200",
  ACTIVE: "bg-[#e7f3ff] text-[#1d6fb8] ring-[#b7d7f0]",
  COMPLETED: "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]",
};

const statusKeys: Record<string, MessageKey> = {
  PENDING_COMPANY: "st.pending",
  CONFIRMED: "st.confirmed",
  REJECTED: "st.rejected",
  CANCELLED: "st.cancelled",
  ACTIVE: "st.active",
  COMPLETED: "st.completed",
};

function PassportSlot({
  record,
  wide,
}: {
  record: ApiBooking;
  wide?: boolean;
}) {
  const { message } = App.useApp();
  const { t } = useLocale();
  const attach = useAttachBookingPassport();
  const inputRef = useRef<HTMLInputElement>(null);
  const raw = record.passportImageUrl || "";
  const src = /localhost|127\.0\.0\.1/i.test(raw)
    ? ""
    : bookingPassportSrc(record);

  const onPick = async (file?: File) => {
    if (!file) return;
    try {
      await attach.mutateAsync({ id: record.id, file });
      message.success(t("bk.passportSaved"));
    } catch (err) {
      message.error(getApiErrorMessage(err, t("bk.passportFail")));
    }
  };

  if (src) {
    return (
      <DocImage
        src={src}
        alt={t("bk.passport")}
        width={wide ? 140 : 48}
        height={wide ? 72 : 42}
        className={
          wide ? "h-[72px] w-full rounded-lg object-cover" : undefined
        }
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      disabled={attach.isPending}
      className={
        wide
          ? "flex h-[72px] w-full flex-col items-center justify-center rounded-lg bg-[#eef2f0] text-[10px] font-medium text-[#00863e]"
          : "text-xs font-medium text-[#00863e]"
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          void onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {attach.isPending ? t("nav.loading") : t("book.passportUpload")}
    </button>
  );
}

export default function BronlarTable() {
  const { message, modal } = App.useApp();
  const { t } = useLocale();
  const { data, isLoading } = useCompanyBookings();
  const { data: statsData } = useCompanyBookings({ includeHidden: true });
  const confirmBooking = useConfirmBooking();
  const rejectBooking = useRejectBooking();
  const hideBookings = useHideCompanyBookings();

  const items = useMemo(() => {
    const list = [...(data?.items ?? [])];
    const pendingRank = (status: string) =>
      status === "PENDING_COMPANY" ? 0 : 1;
    list.sort((a, b) => {
      const byPending = pendingRank(a.status) - pendingRank(b.status);
      if (byPending !== 0) return byPending;
      const ta = Date.parse(a.createdAt || "") || 0;
      const tb = Date.parse(b.createdAt || "") || 0;
      if (tb !== ta) return tb - ta;
      return b.id.localeCompare(a.id);
    });
    return list;
  }, [data?.items]);
  const seenItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        fingerprint: bookingFingerprint(item.status),
      })),
    [items],
  );
  useMarkHubSeen("company-bookings", seenItems, !isLoading && Boolean(data));


  const [actionId, setActionId] = useState<string | null>(null);

  const formatDay = (date?: string | null) => {
    if (!date) return "-";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "-";
    return `${String(d.getDate()).padStart(2, "0")}.${String(
      d.getMonth() + 1,
    ).padStart(2, "0")}.${d.getFullYear()}`;
  };

  const formatDate = (date?: string | null) => {
    if (!date) return "-";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "-";
    const soat = `${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes(),
    ).padStart(2, "0")}`;
    return `${formatDay(date)} · ${soat}`;
  };

  const bookingDays = (record: ApiBooking) => {
    if (record.days && record.days > 0) return record.days;

    const start = new Date(record.startAt).getTime();
    const end = new Date(record.endAt).getTime();

    if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
      return 0;
    }

    return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
  };

  const handleConfirm = async (id: string) => {
    setActionId(id);
    const hide = message.loading(t("bk.confirming"), 0);
    try {
      await confirmBooking.mutateAsync(id);
      hide();
      message.success(t("bk.confirmed"));
    } catch (error: unknown) {
      hide();
      message.error(getApiErrorMessage(error, t("bk.confirmFail")));
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionId(id);
    const hide = message.loading(t("bk.rejecting"), 0);
    try {
      await rejectBooking.mutateAsync({ id });
      hide();
      message.success(t("bk.rejected"));
    } catch (error: unknown) {
      hide();
      message.error(getApiErrorMessage(error, t("bk.rejectFail")));
    } finally {
      setActionId(null);
    }
  };

  const pendingVisible = items.filter(
    (x) => x.status === "PENDING_COMPANY",
  ).length;
  const statsItems = statsData?.items ?? [];

  const confirmClearPage = () => {
    if (pendingVisible === 0) {
      message.info(t("bk.noneToClear"));
      return;
    }
    modal.confirm({
      title: t("bk.clearTitle"),
      okText: t("bk.clearOk"),
      cancelText: t("own.no"),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const result = await hideBookings.mutateAsync();
          message.success(
            result.hidden
              ? t("bk.hidden", { n: result.hidden })
              : t("bk.cleared"),
          );
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, t("bk.clearFail")));
          throw error;
        }
      },
    });
  };

  const getActionItems = (record: ApiBooking): MenuProps["items"] => {
    const menuItems: MenuProps["items"] = [];

    if (record.status === "PENDING_COMPANY") {
      menuItems.push(
        {
          key: "confirm",
          label: t("bk.confirmBron"),
          icon: <CheckOutlined />,
          onClick: () => handleConfirm(record.id),
        },
        {
          key: "reject",
          label: t("bk.rejectBron"),
          icon: <CloseOutlined />,
          danger: true,
          onClick: () => {
            modal.confirm({
              title: t("bk.rejectAsk"),
              content: t("bk.rejectBody"),
              okText: t("bk.reject"),
              cancelText: t("details.authCancel"),
              okButtonProps: { danger: true },
              onOk: () => handleReject(record.id),
            });
          },
        },
      );
    }

    return menuItems;
  };

  const columns: ColumnsType<ApiBooking> = [
    {
      title: t("bk.car"),
      key: "carImage",
      width: 96,
      fixed: "left",
      render: (_, record) => {
        const src = carPrimaryImage(record.car?.images);
        const label = record.car
          ? `${record.car.brand} ${record.car.model}`
          : t("bk.car");

        return (
          <Image
            src={src}
            alt={label}
            width={72}
            height={52}
            className="rounded-xl object-cover"
            preview={{ src }}
          />
        );
      },
    },
    {
      title: t("bk.client"),
      key: "customer",
      width: 170,
      render: (_, record) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-lg text-[#00863e]">
            <UserOutlined />
          </div>
          <div>
            <p className="font-semibold text-[#1f2d25]">
              {record.firstName} {record.lastName}
            </p>
            <p className="mt-1 text-xs text-[#8d9892]">
              {record.code || record.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      title: t("book.phone"),
      dataIndex: "phone",
      key: "phone",
      width: 155,
      render: (phone: string) => (
        <a
          href={`tel:${phone}`}
          className="flex items-center gap-2 font-medium text-[#3f4b44] transition hover:text-[#00863e]"
        >
          <PhoneOutlined className="text-[#00863e]" />
          {phone}
        </a>
      ),
    },
    {
      title: t("bk.passport"),
      key: "passportImageUrl",
      width: 120,
      render: (_: unknown, record: ApiBooking) => (
        <PassportSlot record={record} />
      ),
    },
    {
      title: t("book.birth"),
      dataIndex: "birthDate",
      key: "birthDate",
      width: 145,
      render: (date: string) => (
        <span className="text-sm text-[#6d7a73]">{formatDay(date)}</span>
      ),
    },
    {
      title: t("bk.start"),
      dataIndex: "startAt",
      key: "startAt",
      width: 155,
      render: (date: string) => (
        <div className="flex items-center gap-2">
          <CalendarOutlined className="text-[#00863e]" />
          <span className="text-sm font-medium text-[#3f4b44]">
            {formatDate(date)}
          </span>
        </div>
      ),
    },
    {
      title: t("bk.end"),
      dataIndex: "endAt",
      key: "endAt",
      width: 145,
      render: (date: string) => (
        <div className="flex items-center gap-2">
          <CalendarOutlined className="text-red-500" />
          <span className="text-sm font-medium text-[#3f4b44]">
            {formatDate(date)}
          </span>
        </div>
      ),
    },
    {
      title: t("bk.days"),
      key: "days",
      width: 100,
      render: (_, record) => {
        const days = bookingDays(record);

        return (
          <span className="inline-flex rounded-full bg-[#eaf6ef] px-3 py-1.5 text-xs font-bold text-[#00863e]">
            {days > 0 ? t("details.days", { n: days }) : "—"}
          </span>
        );
      },
    },
    {
      title: t("bk.totalAmt"),
      key: "totalAmount",
      width: 160,
      render: (_, record) => (
        <span className="text-sm font-bold text-[#00863e]">
          {formatMoney(record.totalAmount)}
        </span>
      ),
    },
    {
      title: t("book.comment"),
      dataIndex: "comment",
      key: "comment",
      width: 180,
      render: (comment: string) => (
        <Tooltip title={comment}>
          <p className="max-w-[160px] truncate text-sm text-[#6d7a73]">
            {comment || t("bk.noComment")}
          </p>
        </Tooltip>
      ),
    },
    {
      title: t("bk.license"),
      dataIndex: "licenseImageUrl",
      key: "licenseImageUrl",
      width: 120,
      render: (url: string) =>
        url ? (
          <DocImage src={url} alt={t("bk.license")} width={48} height={42} />
        ) : (
          <span className="text-xs text-[#8d9892]">Rasm yo‘q</span>
        ),
    },
    {
      title: t("own.status"),
      dataIndex: "status",
      key: "status",
      width: 140,
      fixed: "right",
      render: (status: string) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
            statusStyles[status] || "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {statusKeys[status] ? t(statusKeys[status]) : status}
        </span>
      ),
    },
    {
      title: t("own.actions"),
      key: "actions",
      width: 200,
      fixed: "right",
      render: (_, record) => (
        <Space>
          {record.status === "PENDING_COMPANY" && (
            <>
              <Tooltip title={t("bk.confirmBron")}>
                <Button
                  type="primary"
                  size="small"
                  loading={actionId === record.id && confirmBooking.isPending}
                  className="!rounded-full !border-0 !bg-[#00863e]"
                  onClick={() => handleConfirm(record.id)}
                >
                  {t("pd.confirm")}
                </Button>
              </Tooltip>
              <Tooltip title={t("bk.rejectBron")}>
                <Button
                  danger
                  size="small"
                  loading={actionId === record.id && rejectBooking.isPending}
                  className="!rounded-full"
                  onClick={() => handleReject(record.id)}
                >
                  {t("bk.reject")}
                </Button>
              </Tooltip>
            </>
          )}

          {record.status === "COMPLETED" && (
            <span className="text-xs font-semibold text-[#5a675f]">
              {t("st.completed")}
              {record.ratingScore ? ` · ${record.ratingScore}/5` : ""}
            </span>
          )}

          {record.status === "REJECTED" && (
            <span className="text-xs font-semibold text-red-600">
              {t("st.rejected")}
            </span>
          )}
        </Space>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center rounded-3xl border border-[#e5e9e7] bg-white py-20 text-[#00863e]">
        {t("nav.loading")}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-5">
      {/* Header va statistika */}
      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:rounded-3xl sm:p-6">
        <div className="hidden lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
            {t("own.kicker")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
            {t("hub.bookings")}
          </h1>
          <p className="mt-1 text-sm text-[#6d7a73]">
            {t("bk.hint")}
          </p>
        </div>

        <div className="mb-3 flex justify-end lg:mt-5">
          <Button
            danger
            icon={<DeleteOutlined />}
            loading={hideBookings.isPending}
            disabled={pendingVisible === 0}
            onClick={confirmClearPage}
            className="!rounded-full !border-0 !bg-red-600 !text-white hover:!bg-red-700 disabled:!border-0 disabled:!bg-red-600/45 disabled:!text-white"
          >
            {t("bk.clearList")}
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
          <div className="min-w-0 rounded-xl border border-[#e5e9e7] bg-[#f6faf7] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#8d9892] sm:text-xs">
              {t("bookings.total")}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#1f2d25] sm:text-2xl">
              {statsItems.length}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#f0d4a8] bg-[#fff4e5] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#c47a10] sm:text-xs">
              {t("bookings.pending")}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#c47a10] sm:text-2xl">
              {statsItems.filter((x) => x.status === "PENDING_COMPANY").length}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#b9dfc6] bg-[#eaf6ef] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#00863e] sm:text-xs">
              {t("st.active")}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#00863e] sm:text-2xl">
              {
                statsItems.filter(
                  (x) => x.status === "CONFIRMED" || x.status === "ACTIVE",
                ).length
              }
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#b9dfc6] bg-[#eaf6ef] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#00863e] sm:text-xs">
              {t("st.completed")}
            </p>
            <p className="mt-0.5 text-base font-bold text-[#00863e] sm:text-2xl">
              {statsItems.filter((x) => x.status === "COMPLETED").length}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop jadval */}
      <div className="hidden overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white shadow-[0_8px_24px_rgba(16,37,26,0.03)] md:block">
        <Table<ApiBooking>
          columns={columns}
          dataSource={items}
          rowKey="id"
          scroll={{ x: 1600 }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => t("bk.totalN", { n: total }),
          }}
          className="[&_.ant-table-thead>tr>th]:!bg-[#f6faf7] [&_.ant-table-thead>tr>th]:!text-[#6d7a73] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-pagination]:!px-4 [&_.ant-pagination]:!py-3"
          rowClassName="hover:!bg-[#f8fbf9]"
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={t("bookings.empty")}
              />
            ),
          }}
        />
      </div>

      {/* Mobile cards */}
      <div className="space-y-2.5 md:hidden">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#e5e9e7] bg-white py-10">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={t("bookings.empty")}
            />
          </div>
        ) : (
          items.map((record) => {
            const car = record.car;
            const carName = car ? `${car.brand} ${car.model}` : t("bk.car");
            const carImage = carPrimaryImage(car?.images);
            const days = bookingDays(record);
            const menuItems = getActionItems(record);
            const customerName =
              [record.firstName, record.lastName].filter(Boolean).join(" ") ||
              record.user?.fullName ||
              t("bk.client");
            return (
              <div
                key={record.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_4px_14px_rgba(16,37,26,0.04)]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Image
                    src={carImage}
                    alt={carName}
                    width={56}
                    height={42}
                    className="h-[42px] w-14 shrink-0 rounded-xl object-cover"
                    preview={{ src: carImage }}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold leading-tight text-[#1f2d25]">
                      {carName}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[10px] text-[#8d9892]">
                        {record.code || record.id}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold ring-1 ring-inset ${
                          statusStyles[record.status] ||
                          "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
                        }`}
                      >
                        {statusKeys[record.status]
                          ? t(statusKeys[record.status])
                          : record.status}
                      </span>
                    </div>
                  </div>

                  {(menuItems ?? []).length > 0 && (
                    <Dropdown
                      trigger={["click"]}
                      placement="bottomRight"
                      menu={{ items: menuItems }}
                    >
                      <Button
                        type="text"
                        size="small"
                        shape="circle"
                        icon={<MoreOutlined />}
                        className="shrink-0 !h-8 !w-8 !bg-[#f3f6f4] !text-[#3f4b44]"
                        aria-label={t("bk.actionsAria")}
                      />
                    </Dropdown>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#f6faf7] px-2.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#00863e]">
                      <UserOutlined className="text-xs" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[9px] font-medium text-[#8d9892]">
                        {t("bk.client")}
                      </p>
                      <p className="truncate text-[12px] font-bold text-[#1f2d25]">
                        {customerName}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`tel:${record.phone}`}
                    className="shrink-0 text-[11px] font-semibold text-[#00863e]"
                  >
                    {record.phone || "-"}
                  </a>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded-lg bg-[#f8faf9] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">{t("book.birth")}</p>
                    <p className="font-semibold text-[#3f4b44]">
                      {formatDay(record.birthDate)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#f8faf9] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">{t("rb.period")}</p>
                    <p className="font-semibold text-[#3f4b44]">
                      {days > 0 ? t("details.days", { n: days }) : "-"}
                    </p>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#8d9892]">
                      <IdcardOutlined className="text-[#00863e]" />
                      {t("bk.passport")}
                    </p>
                    <PassportSlot record={record} wide />
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#8d9892]">
                      <FileImageOutlined className="text-[#00863e]" />
                      {t("bk.license")}
                    </p>
                    {record.licenseImageUrl ? (
                      <DocImage
                        src={record.licenseImageUrl}
                        alt={t("bk.license")}
                        width={140}
                        height={72}
                        className="h-[72px] w-full rounded-lg object-cover"
                      />
                    ) : (
                      <p className="flex h-[72px] items-center justify-center rounded-lg bg-[#eef2f0] text-[10px] text-[#8d9892]">
                        {t("rb.noPhoto")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">{t("bk.start")}</p>
                    <p className="text-[11px] font-bold text-[#00863e]">
                      {formatDate(record.startAt)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">{t("bk.end")}</p>
                    <p className="text-[11px] font-bold text-red-500">
                      {formatDate(record.endAt)}
                    </p>
                  </div>
                </div>

                {record.comment ? (
                  <p className="mt-2 line-clamp-2 rounded-lg bg-[#f6faf7] px-2 py-1.5 text-[11px] leading-4 text-[#3f4b44]">
                    {record.comment}
                  </p>
                ) : null}

                {record.status === "PENDING_COMPANY" ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button
                      type="primary"
                      size="small"
                      loading={
                        actionId === record.id && confirmBooking.isPending
                      }
                      disabled={actionId !== null && actionId !== record.id}
                      className="!h-9 !rounded-full !border-0 !bg-[#00863e] !text-xs !font-bold"
                      onClick={() => void handleConfirm(record.id)}
                    >
                      {t("pd.confirm")}
                    </Button>
                    <Button
                      danger
                      size="small"
                      loading={
                        actionId === record.id && rejectBooking.isPending
                      }
                      disabled={actionId !== null && actionId !== record.id}
                      className="!h-9 !rounded-full !text-xs !font-bold"
                      onClick={() => {
                        modal.confirm({
                          title: t("bk.rejectAsk"),
                          content: t("bk.rejectBody"),
                          okText: t("bk.reject"),
                          cancelText: t("details.authCancel"),
                          okButtonProps: { danger: true },
                          onOk: () => handleReject(record.id),
                        });
                      }}
                    >
                      {t("bk.reject")}
                    </Button>
                  </div>
                ) : null}

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#eef2f0] pt-2">
                  <p className="text-[13px] font-extrabold text-[#00863e]">
                    {formatMoney(record.totalAmount)}
                  </p>
                  {record.status === "COMPLETED" ? (
                    <span className="text-[10px] font-semibold text-[#5a675f]">
                      {t("st.completed")}
                      {record.ratingScore ? ` · ${record.ratingScore}/5` : ""}
                    </span>
                  ) : null}
                  {record.status === "REJECTED" ? (
                    <span className="text-[10px] font-semibold text-red-600">
                      {t("st.rejected")}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
