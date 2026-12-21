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

const statusStyles: Record<string, string> = {
  PENDING_COMPANY: "bg-[#fff4e5] text-[#c47a10] ring-[#f0d4a8]",
  CONFIRMED: "bg-[#eaf6ef] text-[#00863e] ring-[#b9dfc6]",
  REJECTED: "bg-red-50 text-red-600 ring-red-200",
  CANCELLED: "bg-red-50 text-red-600 ring-red-200",
  ACTIVE: "bg-[#e7f3ff] text-[#1d6fb8] ring-[#b7d7f0]",
  COMPLETED: "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]",
};

const statusLabels: Record<string, string> = {
  PENDING_COMPANY: "Kutilmoqda",
  CONFIRMED: "Tasdiqlangan",
  REJECTED: "Rad etilgan",
  CANCELLED: "Bekor qilingan",
  ACTIVE: "Faol",
  COMPLETED: "Yakunlangan",
};

function PassportSlot({
  record,
  wide,
}: {
  record: ApiBooking;
  wide?: boolean;
}) {
  const { message } = App.useApp();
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
      message.success("Pasport CDN ga saqlandi");
    } catch (err) {
      message.error(getApiErrorMessage(err, "Pasport yuklanmadi"));
    }
  };

  if (src) {
    return (
      <DocImage
        src={src}
        alt="Pasport"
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
      {attach.isPending ? "Yuklanmoqda..." : "Pasport yuklash"}
    </button>
  );
}

export default function BronlarTable() {
  const { message, modal } = App.useApp();
  const { data, isLoading } = useCompanyBookings();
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
    const hide = message.loading("Bron tasdiqlanmoqda...", 0);
    try {
      await confirmBooking.mutateAsync(id);
      hide();
      message.success("Bron tasdiqlandi");
    } catch (error: unknown) {
      hide();
      message.error(getApiErrorMessage(error, "Tasdiqlashda xatolik"));
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionId(id);
    const hide = message.loading("Bron rad etilmoqda...", 0);
    try {
      await rejectBooking.mutateAsync({ id });
      hide();
      message.success("Bron rad etildi");
    } catch (error: unknown) {
      hide();
      message.error(getApiErrorMessage(error, "Rad etishda xatolik"));
    } finally {
      setActionId(null);
    }
  };

  const confirmClearPage = () => {
    if (items.length === 0) {
      message.info("Tozalash uchun bron yo‘q");
      return;
    }
    modal.confirm({
      title: "Hammasini o‘chirmoqchimisiz?",
      okText: "Ha, hammasini o‘chirish",
      cancelText: "Yo‘q",
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const result = await hideBookings.mutateAsync();
          message.success(
            result.hidden
              ? `${result.hidden} ta bron sahifadan yashirildi`
              : "Ro‘yxat tozalandi",
          );
        } catch (error: unknown) {
          message.error(getApiErrorMessage(error, "Tozalashda xatolik"));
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
          label: "Bronni tasdiqlash",
          icon: <CheckOutlined />,
          onClick: () => handleConfirm(record.id),
        },
        {
          key: "reject",
          label: "Bronni rad etish",
          icon: <CloseOutlined />,
          danger: true,
          onClick: () => {
            modal.confirm({
              title: "Bronni rad etmoqchimisiz?",
              content: "Ushbu bron rad etiladi.",
              okText: "Rad etish",
              cancelText: "Bekor qilish",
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
      title: "Mashina",
      key: "carImage",
      width: 96,
      fixed: "left",
      render: (_, record) => {
        const src = carPrimaryImage(record.car?.images);
        const label = record.car
          ? `${record.car.brand} ${record.car.model}`
          : "Mashina";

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
      title: "Mijoz",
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
      title: "Telefon",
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
      title: "Pasport",
      key: "passportImageUrl",
      width: 120,
      render: (_: unknown, record: ApiBooking) => (
        <PassportSlot record={record} />
      ),
    },
    {
      title: "Tug‘ilgan sana",
      dataIndex: "birthDate",
      key: "birthDate",
      width: 145,
      render: (date: string) => (
        <span className="text-sm text-[#6d7a73]">{formatDay(date)}</span>
      ),
    },
    {
      title: "Boshlanishi",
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
      title: "Tugashi",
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
      title: "Kunlar",
      key: "days",
      width: 100,
      render: (_, record) => {
        const days = bookingDays(record);

        return (
          <span className="inline-flex rounded-full bg-[#eaf6ef] px-3 py-1.5 text-xs font-bold text-[#00863e]">
            {days > 0 ? `${days} kun` : "—"}
          </span>
        );
      },
    },
    {
      title: "Umumiy summa",
      key: "totalAmount",
      width: 160,
      render: (_, record) => (
        <span className="text-sm font-bold text-[#00863e]">
          {formatMoney(record.totalAmount)}
        </span>
      ),
    },
    {
      title: "Izoh",
      dataIndex: "comment",
      key: "comment",
      width: 180,
      render: (comment: string) => (
        <Tooltip title={comment}>
          <p className="max-w-[160px] truncate text-sm text-[#6d7a73]">
            {comment || "Izoh yo'q"}
          </p>
        </Tooltip>
      ),
    },
    {
      title: "Guvohnoma",
      dataIndex: "licenseImageUrl",
      key: "licenseImageUrl",
      width: 120,
      render: (url: string) =>
        url ? (
          <DocImage src={url} alt="Guvohnoma" width={48} height={42} />
        ) : (
          <span className="text-xs text-[#8d9892]">Rasm yo‘q</span>
        ),
    },
    {
      title: "Holati",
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
          {statusLabels[status] || status}
        </span>
      ),
    },
    {
      title: "Amallar",
      key: "actions",
      width: 200,
      fixed: "right",
      render: (_, record) => (
        <Space>
          {record.status === "PENDING_COMPANY" && (
            <>
              <Tooltip title="Bronni tasdiqlash">
                <Button
                  type="primary"
                  size="small"
                  loading={actionId === record.id && confirmBooking.isPending}
                  className="!rounded-full !border-0 !bg-[#00863e]"
                  onClick={() => handleConfirm(record.id)}
                >
                  Tasdiqlash
                </Button>
              </Tooltip>
              <Tooltip title="Bronni rad etish">
                <Button
                  danger
                  size="small"
                  loading={actionId === record.id && rejectBooking.isPending}
                  className="!rounded-full"
                  onClick={() => handleReject(record.id)}
                >
                  Rad etish
                </Button>
              </Tooltip>
            </>
          )}

          {record.status === "COMPLETED" && (
            <span className="text-xs font-semibold text-[#5a675f]">
              Yakunlangan
              {record.ratingScore ? ` · ${record.ratingScore}/5` : ""}
            </span>
          )}

          {record.status === "REJECTED" && (
            <span className="text-xs font-semibold text-red-600">
              Rad etilgan
            </span>
          )}
        </Space>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center rounded-3xl border border-[#e5e9e7] bg-white py-20 text-[#00863e]">
        Ma'lumotlar yuklanmoqda...
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-3 sm:space-y-5">
      {/* Header va statistika */}
      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:rounded-3xl sm:p-6">
        <div className="hidden lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
            Egasi kabineti
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">Bronlar</h1>
          <p className="mt-1 text-sm text-[#6d7a73]">
            Mijozlar tomonidan yuborilgan barcha bronlarni boshqaring.
          </p>
        </div>

        <div className="mb-3 flex justify-end lg:mt-5">
          <Button
            danger
            icon={<DeleteOutlined />}
            loading={hideBookings.isPending}
            disabled={items.length === 0}
            onClick={confirmClearPage}
            className="!rounded-full !border-0 !bg-red-600 !text-white hover:!bg-red-700 disabled:!border-0 disabled:!bg-red-600/45 disabled:!text-white"
          >
            Ro‘yxatni tozalash
          </Button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
          <div className="min-w-0 rounded-xl border border-[#e5e9e7] bg-[#f6faf7] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#8d9892] sm:text-xs">
              Jami
            </p>
            <p className="mt-0.5 text-base font-bold text-[#1f2d25] sm:text-2xl">
              {items.length}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#f0d4a8] bg-[#fff4e5] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#c47a10] sm:text-xs">
              Kutilmoqda
            </p>
            <p className="mt-0.5 text-base font-bold text-[#c47a10] sm:text-2xl">
              {items.filter((x) => x.status === "PENDING_COMPANY").length}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#b9dfc6] bg-[#eaf6ef] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#00863e] sm:text-xs">
              Faol
            </p>
            <p className="mt-0.5 text-base font-bold text-[#00863e] sm:text-2xl">
              {items.filter((x) => x.status === "CONFIRMED").length}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#b9dfc6] bg-[#eaf6ef] px-1.5 py-2 text-center sm:rounded-2xl sm:px-4 sm:py-3 sm:text-left">
            <p className="text-[9px] leading-tight text-[#00863e] sm:text-xs">
              Yakunlangan
            </p>
            <p className="mt-0.5 text-base font-bold text-[#00863e] sm:text-2xl">
              {items.filter((x) => x.status === "COMPLETED").length}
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
            showTotal: (total) => `Jami ${total} ta bron`,
          }}
          className="[&_.ant-table-thead>tr>th]:!bg-[#f6faf7] [&_.ant-table-thead>tr>th]:!text-[#6d7a73] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-pagination]:!px-4 [&_.ant-pagination]:!py-3"
          rowClassName="hover:!bg-[#f8fbf9]"
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Hozircha bronlar mavjud emas"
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
              description="Hozircha bronlar mavjud emas"
            />
          </div>
        ) : (
          items.map((record) => {
            const car = record.car;
            const carName = car ? `${car.brand} ${car.model}` : "Mashina";
            const carImage = carPrimaryImage(car?.images);
            const days = bookingDays(record);
            const menuItems = getActionItems(record);
            const customerName =
              [record.firstName, record.lastName].filter(Boolean).join(" ") ||
              record.user?.fullName ||
              "Mijoz";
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
                        {statusLabels[record.status] || record.status}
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
                        aria-label="Bron amallari"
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
                        Mijoz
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
                    <p className="text-[9px] text-[#8d9892]">Tug‘ilgan sana</p>
                    <p className="font-semibold text-[#3f4b44]">
                      {formatDay(record.birthDate)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#f8faf9] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">Ijara muddati</p>
                    <p className="font-semibold text-[#3f4b44]">
                      {days > 0 ? `${days} kun` : "-"}
                    </p>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#8d9892]">
                      <IdcardOutlined className="text-[#00863e]" />
                      Pasport
                    </p>
                    <PassportSlot record={record} wide />
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#8d9892]">
                      <FileImageOutlined className="text-[#00863e]" />
                      Guvohnoma
                    </p>
                    {record.licenseImageUrl ? (
                      <DocImage
                        src={record.licenseImageUrl}
                        alt="Guvohnoma"
                        width={140}
                        height={72}
                        className="h-[72px] w-full rounded-lg object-cover"
                      />
                    ) : (
                      <p className="flex h-[72px] items-center justify-center rounded-lg bg-[#eef2f0] text-[10px] text-[#8d9892]">
                        Rasm yo‘q
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">Boshlanishi</p>
                    <p className="text-[11px] font-bold text-[#00863e]">
                      {formatDate(record.startAt)}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-1.5">
                    <p className="text-[9px] text-[#8d9892]">Tugashi</p>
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
                      Tasdiqlash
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
                          title: "Bronni rad etmoqchimisiz?",
                          content: "Ushbu bron rad etiladi.",
                          okText: "Rad etish",
                          cancelText: "Bekor qilish",
                          okButtonProps: { danger: true },
                          onOk: () => handleReject(record.id),
                        });
                      }}
                    >
                      Rad etish
                    </Button>
                  </div>
                ) : null}

                <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#eef2f0] pt-2">
                  <p className="text-[13px] font-extrabold text-[#00863e]">
                    {formatMoney(record.totalAmount)}
                  </p>
                  {record.status === "COMPLETED" ? (
                    <span className="text-[10px] font-semibold text-[#5a675f]">
                      Yakunlangan
                      {record.ratingScore ? ` · ${record.ratingScore}/5` : ""}
                    </span>
                  ) : null}
                  {record.status === "REJECTED" ? (
                    <span className="text-[10px] font-semibold text-red-600">
                      Rad etilgan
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
