"use client";

import { useState } from "react";
import {
  Table,
  Button,
  Image,
  Space,
  Tooltip,
  Empty,
  App,
  Dropdown,
  Modal,
} from "antd";
import {
  PhoneOutlined,
  CalendarOutlined,
  UserOutlined,
  MoreOutlined,
  CarOutlined,
  IdcardOutlined,
  ClockCircleOutlined,
  FileImageOutlined,
  CheckOutlined,
  CloseOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import type { MenuProps } from "antd";
import {
  useCompanyBookings,
  useCompleteBooking,
  useConfirmBooking,
  useRejectBooking,
  type ApiBooking,
} from "@/src/hooks/use-bookings";
import { getApiErrorMessage } from "@/src/lib/api-error";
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

export default function BronlarTable() {
  const { message } = App.useApp();
  const { data, isLoading } = useCompanyBookings();
  const confirmBooking = useConfirmBooking();
  const rejectBooking = useRejectBooking();
  const completeBooking = useCompleteBooking();

  const items = data?.items ?? [];


  const [actionId, setActionId] = useState<string | null>(null);

  const formatDate = (date?: string | null) => {
    if (!date) return "-";

    const d = new Date(date);

    if (Number.isNaN(d.getTime())) return "-";

    const sana = `${String(d.getDate()).padStart(2, "0")}.${String(
      d.getMonth() + 1,
    ).padStart(2, "0")}.${d.getFullYear()}`;

    const soat = `${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes(),
    ).padStart(2, "0")}`;

    return `${sana} · ${soat}`;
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
    try {
      await confirmBooking.mutateAsync(id);
      message.success("Bron tasdiqlandi");
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "Tasdiqlashda xatolik"));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectBooking.mutateAsync({ id });
      message.success("Bron rad etildi");
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "Rad etishda xatolik"));
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await completeBooking.mutateAsync(id);
      message.success("Bron yakunlandi");
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "Yakunlashda xatolik"));
    }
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
            Modal.confirm({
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

    if (record.status === "CONFIRMED" || record.status === "ACTIVE") {
      menuItems.push({
        key: "complete",
        label: "Ijarani yakunlash",
        icon: <CheckCircleOutlined />,
        onClick: () => {
          Modal.confirm({
            title: "Ijarani yakunlaysizmi?",
            content: "Bron yakunlangan holatga o'tkaziladi.",
            okText: "Yakunlash",
            cancelText: "Bekor qilish",
            onOk: () => handleComplete(record.id),
          });
        },
      });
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
      render: (_: unknown, record: ApiBooking) => {
        const src = bookingPassportSrc(record);
        return src ? (
          <DocImage src={src} alt="Pasport" width={48} height={42} />
        ) : (
          <span className="text-xs text-[#8d9892]">Rasm yo‘q</span>
        );
      },
    },
    {
      title: "Tug‘ilgan sana",
      dataIndex: "birthDate",
      key: "birthDate",
      width: 145,
      render: (date: string) => (
        <span className="text-sm text-[#6d7a73]">{formatDate(date)}</span>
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
                  loading={confirmBooking.isPending}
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
                  loading={rejectBooking.isPending}
                  className="!rounded-full"
                  onClick={() => handleReject(record.id)}
                >
                  Rad etish
                </Button>
              </Tooltip>
            </>
          )}

          {(record.status === "CONFIRMED" || record.status === "ACTIVE") && (
            <Button
              type="primary"
              size="small"
              loading={completeBooking.isPending}
              className="!rounded-full !border-0 !bg-[#00863e]"
              onClick={() => handleComplete(record.id)}
            >
              Yakunlash
            </Button>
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
    <div className="w-full min-w-0 space-y-5">
      {/* Header va statistika */}
      <div className="rounded-3xl border border-[#e5e9e7] bg-white p-4 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:p-6">
        <div className="hidden lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
            Egasi kabineti
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">Bronlar</h1>
          <p className="mt-1 text-sm text-[#6d7a73]">
            Mijozlar tomonidan yuborilgan barcha bronlarni boshqaring.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3">
          <div className="min-w-0 rounded-2xl border border-[#e5e9e7] bg-[#f6faf7] p-3 sm:px-4 sm:py-3">
            <p className="text-[11px] text-[#8d9892] sm:text-xs">
              Jami bronlar
            </p>
            <p className="mt-1 text-xl font-bold text-[#1f2d25] sm:text-2xl">
              {items.length}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#f0d4a8] bg-[#fff4e5] p-3 sm:px-4 sm:py-3">
            <p className="text-[11px] text-[#c47a10] sm:text-xs">Kutilmoqda</p>
            <p className="mt-1 text-xl font-bold text-[#c47a10] sm:text-2xl">
              {items.filter((x) => x.status === "PENDING_COMPANY").length}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#b9dfc6] bg-[#eaf6ef] p-3 sm:px-4 sm:py-3">
            <p className="text-[11px] text-[#00863e] sm:text-xs">
              Faol
            </p>
            <p className="mt-1 text-xl font-bold text-[#00863e] sm:text-2xl">
              {items.filter((x) => x.status === "CONFIRMED").length}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#b9dfc6] bg-[#eaf6ef] p-3 sm:px-4 sm:py-3">
            <p className="text-[11px] text-[#00863e] sm:text-xs">
              Yakunlangan
            </p>
            <p className="mt-1 text-xl font-bold text-[#00863e] sm:text-2xl">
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
      <div className="space-y-3 md:hidden">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-[#e5e9e7] bg-white py-12">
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

            return (
              <div
                key={record.id}
                className="w-full min-w-0 overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white p-4 shadow-[0_5px_18px_rgba(16,37,26,0.04)]"
              >
                {/* Mashina va amallar */}
                <div className="flex min-w-0 items-start gap-3">
                  <Image
                    src={carImage}
                    alt={carName}
                    width={88}
                    height={72}
                    className="shrink-0 rounded-2xl object-cover"
                    preview={{ src: carImage }}
                  />

                  <div className="min-w-0 flex-1 pt-1">
                    <p className="break-words text-sm font-bold text-[#1f2d25]">
                      {carName}
                    </p>
                    <p className="mt-1 break-all text-[11px] text-[#8d9892]">
                      {record.code || record.id}
                    </p>
                    <span
                      className={`mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
                        statusStyles[record.status] ||
                        "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                      {statusLabels[record.status] || record.status}
                    </span>
                  </div>

                  {(menuItems ?? []).length > 0 && (
                    <Dropdown
                      trigger={["click"]}
                      placement="bottomRight"
                      menu={{ items: menuItems }}
                    >
                      <Button
                        type="text"
                        shape="circle"
                        icon={<MoreOutlined className="text-xl" />}
                        className="shrink-0 !bg-[#f3f6f4] !text-[#3f4b44]"
                        aria-label="Bron amallari"
                      />
                    </Dropdown>
                  )}
                </div>

                {/* Mijoz */}
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#f6faf7] p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-lg text-[#00863e]">
                    <UserOutlined />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium text-[#8d9892]">
                      Mijoz
                    </p>
                    <p className="break-words text-sm font-bold text-[#1f2d25]">
                      {record.user?.fullName}
                    </p>
                  </div>
                </div>

                {/* Ma'lumotlar */}
                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#8d9892]">
                      <PhoneOutlined className="text-[#00863e]" />
                      Telefon
                    </p>
                    <a
                      href={`tel:${record.phone}`}
                      className="mt-1 block break-all text-xs font-semibold text-[#3f4b44]"
                    >
                      {record.phone || "-"}
                    </a>
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#8d9892]">
                      <IdcardOutlined className="text-[#00863e]" />
                      Pasport
                    </p>
                    {bookingPassportSrc(record) ||
                    record.passportImageUrl ? (
                      <DocImage
                        src={
                          bookingPassportSrc(record) ||
                          record.passportImageUrl
                        }
                        alt="Pasport"
                        width={160}
                        height={112}
                        className="h-28 w-full rounded-xl object-cover"
                      />
                    ) : (
                      <p className="mt-1 text-xs text-[#8d9892]">
                        Rasm yo‘q
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#8d9892]">
                      <CalendarOutlined className="text-[#00863e]" />
                      Tug‘ilgan sana
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#3f4b44]">
                      {formatDate(record.birthDate)}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#8d9892]">
                      <ClockCircleOutlined className="text-[#00863e]" />
                      Ijara muddati
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#3f4b44]">
                      {days > 0 ? `${days} kun` : "-"}
                    </p>
                  </div>
                </div>

                {/* Sana */}
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="min-w-0 rounded-xl border border-[#e5e9e7] p-3">
                    <p className="flex items-center gap-1.5 text-[10px] text-[#8d9892]">
                      <CalendarOutlined className="text-[#00863e]" />
                      Boshlanishi
                    </p>

                    <p className="mt-2 text-sm font-bold text-[#00863e]">
                      {formatDate(record.startAt)}
                    </p>
                  </div>

                  <div className="min-w-0 rounded-xl border border-[#e5e9e7] p-3">
                    <p className="flex items-center gap-1.5 text-[10px] text-[#8d9892]">
                      <CalendarOutlined className="text-red-500" />
                      Tugashi
                    </p>

                    <p className="mt-2 text-sm font-bold text-red-500">
                      {formatDate(record.endAt)}
                    </p>
                  </div>
                </div>

                {/* Guvohnoma */}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] text-[#8d9892]">
                      <FileImageOutlined className="text-[#00863e]" />
                      Haydovchilik guvohnomasi
                    </p>
                    {!record.licenseImageUrl && (
                      <p className="mt-1 text-xs text-[#8d9892]">
                        Rasm yuklanmagan
                      </p>
                    )}
                  </div>

                  {record.licenseImageUrl && (
                    <DocImage
                      src={record.licenseImageUrl}
                      alt="Guvohnoma"
                      width={160}
                      height={112}
                      className="h-28 w-36 rounded-xl object-cover"
                    />
                  )}
                </div>

                {/* Izoh */}
                {record.comment && (
                  <div className="mt-4 rounded-xl bg-[#f6faf7] p-3">
                    <p className="text-[10px] font-semibold text-[#8d9892]">
                      Mijoz izohi
                    </p>
                    <p className="mt-1 break-words text-xs leading-5 text-[#3f4b44]">
                      {record.comment}
                    </p>
                  </div>
                )}

                {/* Summa */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#e5e9e7] pt-4">
                  <div>
                    <p className="text-[11px] text-[#8d9892]">Umumiy summa</p>
                    <p className="mt-1 text-lg font-extrabold text-[#00863e]">
                      {formatMoney(record.totalAmount)}
                    </p>
                  </div>

                  {record.status === "COMPLETED" && (
                    <span className="text-right text-xs font-semibold text-[#5a675f]">
                      Yakunlangan
                      {record.ratingScore ? ` · ${record.ratingScore}/5` : ""}
                    </span>
                  )}

                  {record.status === "REJECTED" && (
                    <span className="text-xs font-semibold text-red-600">
                      Rad etilgan
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
