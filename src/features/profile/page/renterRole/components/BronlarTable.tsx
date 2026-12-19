"use client";

import { useMemo, useState } from "react";
import { Table, Button, Input, Select, App, Modal, Rate, Dropdown } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Search,
  CalendarDays,
  CarFront,
  Clock,
  XCircle,
  Star,
  MoreVertical,
  Phone,
  Trash2,
} from "lucide-react";

import SafeImage from "@/src/components/SafeImage";
import { DocImage } from "@/src/components/DocImage";
import {
  useCancelBooking,
  useHideMyBookings,
  useMyBookings,
  useRateBooking,
  type ApiBooking,
} from "@/src/hooks/use-bookings";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { formatMoney } from "@/src/lib/format";
import { bookingPassportSrc, resolveMediaUrl } from "@/src/lib/media";
import { CarRenterStatus } from "@/src/types";

const STATUS_UI: Record<string, CarRenterStatus> = {
  PENDING_COMPANY: CarRenterStatus.Kutilmoqda,
  CONFIRMED: CarRenterStatus.Tasdiqlangan,
  ACTIVE: CarRenterStatus.Faol,
  COMPLETED: CarRenterStatus.Yakunlangan,
  CANCELLED: CarRenterStatus.BekorQilingan,
  REJECTED: CarRenterStatus.RadEtilgan,
};

type Row = {
  id: string;
  car: string;
  startDate: string;
  endDate: string;
  startAtIso?: string;
  price: string;
  status: CarRenterStatus;
  rawStatus: string;
  phone: string;
  image: string;
  companyName?: string;
  ratingScore?: number | null;
  passportImageUrl?: string | null;
  licenseImageUrl?: string | null;
  passportNumber?: string | null;
};

function formatDate(value?: string) {
  if (!value) return "-";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "-";

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatPrice(value?: number | string) {
  return formatMoney(value);
}

function mapBooking(item: ApiBooking): Row {
  return {
    id: item.id,
    car: item.car ? `${item.car.brand} ${item.car.model}` : "Avtomobil",
    startDate: formatDate(item.startAt),
    endDate: formatDate(item.endAt),
    startAtIso: item.startAt,
    price: formatPrice(item.totalAmount),
    status: STATUS_UI[item.status] || CarRenterStatus.Kutilmoqda,
    rawStatus: item.status,
    phone: item.company?.phone || item.phone || "-",
    image:
      item.car?.images?.[0]?.url ||
      "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=200&q=80",
    companyName: item.company?.name,
    ratingScore: item.ratingScore,
    passportImageUrl: bookingPassportSrc(item) || null,
    licenseImageUrl: item.licenseImageUrl
      ? resolveMediaUrl(item.licenseImageUrl)
      : null,
    passportNumber: item.passportNumber,
  };
}

export default function BronlarTable() {
  const { message } = App.useApp();
  const { data, isLoading } = useMyBookings();

  const cancelBooking = useCancelBooking();
  const rateBooking = useRateBooking();
  const hideBookings = useHideMyBookings();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("BARCHASI");
  const [ratingTarget, setRatingTarget] = useState<Row | null>(null);
  const [stars, setStars] = useState(5);

  const bronlar = useMemo(
    () => (data?.items ?? []).map(mapBooking),
    [data?.items],
  );

  const handleCancel = async (id: string) => {
    try {
      await cancelBooking.mutateAsync(id);
      message.success("Bron muvaffaqiyatli bekor qilindi");
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "Bekor qilishda xatolik"));
    }
  };

  const confirmClearPage = () => {
    if (bronlar.length === 0) {
      message.info("Tozalash uchun bron yo‘q");
      return;
    }
    Modal.confirm({
      title: "Bronlar ro‘yxatini tozalaysizmi?",
      content:
        "Bronlar faqat shu sahifadan yashiriladi. Ma’lumotlar, tasdiqlangan mashinalar va CRM to‘lovlari o‘chmaydi. Yangi bronlar yana chiqadi.",
      okText: "Tozalash",
      cancelText: "Bekor qilish",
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

  const handleRateSubmit = async () => {
    if (!ratingTarget) return;

    try {
      await rateBooking.mutateAsync({
        id: ratingTarget.id,
        score: stars,
      });

      message.success(`${stars} yulduz baho qo‘yildi`);

      setRatingTarget(null);
      setStars(5);
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, "Baholashda xatolik"));
    }
  };

  const filteredBronlar = useMemo(() => {
    return bronlar.filter((item) => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        item.car.toLowerCase().includes(searchValue) ||
        item.phone.toLowerCase().includes(searchValue) ||
        item.id.toLowerCase().includes(searchValue) ||
        (item.companyName || "").toLowerCase().includes(searchValue);

      const matchesStatus =
        filterStatus === "BARCHASI" || item.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [bronlar, search, filterStatus]);

  const total = bronlar.length;

  const pending = bronlar.filter(
    (item) => item.status === CarRenterStatus.Kutilmoqda,
  ).length;

  const confirmed = bronlar.filter(
    (item) => item.status === CarRenterStatus.Tasdiqlangan,
  ).length;

  const cancelled = bronlar.filter(
    (item) =>
      item.status === CarRenterStatus.BekorQilingan ||
      item.status === CarRenterStatus.RadEtilgan,
  ).length;

  const statusStyles: Record<string, string> = {
    [CarRenterStatus.Tasdiqlangan]:
      "bg-[#eaf6ef] text-[#00863e] ring-[#b9dfc6]",

    [CarRenterStatus.Kutilmoqda]: "bg-[#fff4e5] text-[#c47a10] ring-[#f0d4a8]",

    [CarRenterStatus.Faol]: "bg-[#e7f3ff] text-[#1d6fb8] ring-[#b7d7f0]",

    [CarRenterStatus.Yakunlangan]: "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]",

    [CarRenterStatus.BekorQilingan]: "bg-red-50 text-red-600 ring-red-200",

    [CarRenterStatus.RadEtilgan]: "bg-red-50 text-red-600 ring-red-200",
  };

  // Uchta nuqta orqali ochiladigan amallar
  const renderActions = (record: Row) => {
    const startMs = record.startAtIso ? Date.parse(record.startAtIso) : NaN;

    const canCancelConfirmed =
      record.rawStatus === "CONFIRMED" &&
      !Number.isNaN(startMs) &&
      startMs > Date.now();

    const canCancel =
      record.rawStatus === "PENDING_COMPANY" || canCancelConfirmed;

    const items: any[] = [];

    if (canCancel) {
      items.push({
        key: "cancel",
        label: "Bronni bekor qilish",
        icon: <XCircle size={15} className="text-red-500" />,
        danger: true,
        onClick: () => {
          Modal.confirm({
            title: "Bronni bekor qilmoqchimisiz?",
            content: "Ijara boshlanishidan oldin bekor qilishingiz mumkin.",
            okText: "Ha, bekor qilish",
            cancelText: "Yo‘q",
            okButtonProps: { danger: true },
            onOk: () => handleCancel(record.id),
          });
        },
      });
    }

    if (record.rawStatus === "COMPLETED" && !record.ratingScore) {
      items.push({
        key: "rate",
        label: "Kompaniyani baholash",
        icon: <Star size={15} />,
        onClick: () => {
          setRatingTarget(record);
          setStars(5);
        },
      });
    }

    if (record.rawStatus === "COMPLETED" && record.ratingScore) {
      items.push({
        key: "rated",
        label: `${record.ratingScore}/5 baholangan`,
        icon: <Star size={15} />,
        disabled: true,
      });
    }

    if (items.length === 0) {
      items.push({
        key: "none",
        label: "Amal mavjud emas",
        disabled: true,
      });
    }

    return (
      <Dropdown trigger={["click"]} placement="bottomRight" menu={{ items }}>
        <Button
          type="text"
          shape="circle"
          icon={<MoreVertical size={20} />}
          className="!flex !items-center !justify-center !text-[#536159]"
        />
      </Dropdown>
    );
  };

  // Desktop jadval ustunlari
  const columns: ColumnsType<Row> = [
    {
      title: "Avtomobil",
      dataIndex: "car",
      key: "car",
      width: 260,
      render: (car: string, record) => (
        <div className="flex items-center gap-3">
          <div className="relative h-[58px] w-[82px] shrink-0 overflow-hidden rounded-xl bg-[#eef2f0]">
            <SafeImage
              className="object-cover"
              fill
              sizes="82px"
              src={record.image}
              alt={car}
            />
          </div>

          <div className="min-w-0">
            <p className="font-semibold text-[#1f2d25]">{car}</p>

            <p className="mt-1 text-xs text-[#8d9892]">
              {record.companyName || record.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      title: "Ijara muddati",
      key: "date",
      width: 190,
      render: (_, record) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm font-medium text-[#3f4b44]">
            <CalendarDays size={15} className="text-[#00863e]" />
            {record.startDate}
          </div>

          <div className="pl-[23px] text-xs text-[#8d9892]">
            {record.endDate} gacha
          </div>
        </div>
      ),
    },
    {
      title: "Narxi",
      dataIndex: "price",
      key: "price",
      width: 160,
      render: (price: string) => (
        <span className="font-semibold text-[#00863e]">{price}</span>
      ),
    },
    {
      title: "Telefon",
      dataIndex: "phone",
      key: "phone",
      width: 150,
      render: (phone: string) => (
        <span className="text-sm text-[#3f4b44]">{phone}</span>
      ),
    },
    {
      title: "Pasport",
      key: "passport",
      width: 110,
      render: (_, record) =>
        record.passportImageUrl ? (
          <DocImage
            src={record.passportImageUrl}
            alt="Pasport"
            width={48}
            height={42}
          />
        ) : (
          <span className="text-xs text-[#8d9892]">Rasm yo‘q</span>
        ),
    },
    {
      title: "Guvohnoma",
      key: "license",
      width: 120,
      render: (_, record) =>
        record.licenseImageUrl ? (
          <DocImage
            src={record.licenseImageUrl}
            alt="Guvohnoma"
            width={48}
            height={42}
          />
        ) : (
          <span className="text-xs text-[#8d9892]">Rasm yo‘q</span>
        ),
    },
    {
      title: "Bron holati",
      dataIndex: "status",
      key: "status",
      width: 160,
      render: (status: string) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
            statusStyles[status] || "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {status}
        </span>
      ),
    },
    {
      title: "Amallar",
      key: "action",
      width: 90,
      align: "center",
      render: (_, record) => renderActions(record),
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Sahifa sarlavhasi */}
      <div className="hidden flex-col justify-between gap-4 rounded-3xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:flex md:flex-row md:items-center md:p-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
            Ijarachi kabineti
          </p>

          <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
            Mening bronlarim
          </h1>

          <p className="mt-1 text-sm text-[#6d7a73]">
            Avtomobil ijaralaringizni boshqaring va kuzatib boring
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#d7e8dd] bg-[#f6faf7] px-4 py-3 md:self-auto">
          <CalendarDays size={18} className="text-[#00863e]" />

          <span className="text-sm font-semibold text-[#3f4b44]">
            Jami {total} ta bron
          </span>
        </div>
      </div>

      {/* Statistika */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {[
          {
            title: "Jami bronlar",
            value: total,
            icon: CarFront,
            tone: "bg-[#eaf6ef] text-[#00863e]",
          },
          {
            title: "Kutilmoqda",
            value: pending,
            icon: Clock,
            tone: "bg-[#fff4e5] text-[#c47a10]",
          },
          {
            title: "Tasdiqlangan",
            value: confirmed,
            icon: CalendarDays,
            tone: "bg-[#e7f3ff] text-[#1d6fb8]",
          },
          {
            title: "Bekor qilingan",
            value: cancelled,
            icon: XCircle,
            tone: "bg-red-50 text-red-600",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="min-w-0 rounded-3xl border border-[#e5e9e7] bg-white p-4 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-[#6d7a73] sm:text-sm">
                    {item.title}
                  </p>

                  <h2 className="mt-2 text-2xl font-bold text-[#1f2d25] sm:text-3xl">
                    {item.value}
                  </h2>
                </div>

                <div
                  className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${item.tone}`}
                >
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bronlar */}
      <div className="w-full min-w-0 overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        {/* Qidiruv va filter */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#eef2f0] p-4 sm:p-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#1f2d25]">
              Bronlar ro‘yxati
            </h2>

            <p className="mt-1 text-xs text-[#8d9892]">
              Barcha avtomobil bronlaringiz
            </p>
          </div>

          <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row md:w-auto">
            <Input
              allowClear
              prefix={<Search size={17} className="text-[#8d9892]" />}
              placeholder="Avtomobil yoki telefon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="!h-10 !w-full !rounded-full sm:!w-[230px]"
            />

            <Select
              value={filterStatus}
              onChange={setFilterStatus}
              className="!h-10 !w-full sm:!w-[180px]"
              options={[
                {
                  label: "Barcha holatlar",
                  value: "BARCHASI",
                },
                ...Object.values(CarRenterStatus).map((status) => ({
                  label: status,
                  value: status,
                })),
              ]}
            />

            <Button
              danger
              icon={<Trash2 size={15} />}
              loading={hideBookings.isPending}
              disabled={bronlar.length === 0}
              onClick={confirmClearPage}
              className="!h-10 !rounded-full"
            >
              Ro‘yxatni tozalash
            </Button>
          </div>
        </div>

        {/* MOBILE CARD */}
        <div className="w-full min-w-0 space-y-3 p-3 md:hidden">
          {isLoading ? (
            <div className="py-10 text-center text-sm text-[#8d9892]">
              Bronlar yuklanmoqda...
            </div>
          ) : filteredBronlar.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#8d9892]">
              Hozircha bronlar mavjud emas
            </div>
          ) : (
            filteredBronlar.map((record) => (
              <div
                key={record.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white"
              >
                {/* Avtomobil ma'lumoti */}
                <div className="flex min-w-0 items-center gap-3 p-3">
                  <div className="relative h-[76px] w-[100px] shrink-0 overflow-hidden rounded-xl bg-[#eef2f0]">
                    <SafeImage
                      className="object-cover"
                      fill
                      sizes="100px"
                      src={record.image}
                      alt={record.car}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-[#1f2d25]">
                      {record.car}
                    </p>

                    <p className="mt-1 break-words text-xs text-[#8d9892]">
                      {record.companyName || record.id}
                    </p>

                    <span
                      className={`mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                        statusStyles[record.status] ||
                        "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                      {record.status}
                    </span>
                  </div>

                  <div className="shrink-0">{renderActions(record)}</div>
                </div>

                {/* Boshqa ma'lumotlar */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-4 border-t border-[#eef2f0] px-3 py-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-xs text-[#8d9892]">
                      <CalendarDays size={13} />
                      Boshlanish sanasi
                    </p>

                    <p className="mt-1 break-words text-sm font-semibold text-[#3f4b44]">
                      {record.startDate}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-xs text-[#8d9892]">
                      <CalendarDays size={13} />
                      Tugash sanasi
                    </p>

                    <p className="mt-1 break-words text-sm font-semibold text-[#3f4b44]">
                      {record.endDate}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-xs text-[#8d9892]">
                      <Phone size={13} />
                      Telefon
                    </p>

                    <p className="mt-1 break-all text-sm font-semibold text-[#3f4b44]">
                      {record.phone}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-[#8d9892]">Jami narxi</p>

                    <p className="mt-1 break-words text-sm font-bold text-[#00863e]">
                      {record.price}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-[#8d9892]">Pasport</p>
                    {record.passportImageUrl ? (
                      <DocImage
                        src={record.passportImageUrl}
                        alt="Pasport"
                        width={72}
                        height={52}
                        className="mt-1 rounded-lg object-cover"
                      />
                    ) : (
                      <p className="mt-1 text-sm text-[#8d9892]">
                        Rasm yo‘q
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-[#8d9892]">Guvohnoma</p>
                    {record.licenseImageUrl ? (
                      <DocImage
                        src={record.licenseImageUrl}
                        alt="Guvohnoma"
                        width={72}
                        height={52}
                        className="mt-1 rounded-lg object-cover"
                      />
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-[#3f4b44]">
                        Rasm yo‘q
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* DESKTOP TABLE */}
        <div className="hidden min-w-0 md:block">
          <Table
            columns={columns}
            dataSource={filteredBronlar}
            loading={isLoading}
            rowKey="id"
            pagination={{
              pageSize: 5,
              showSizeChanger: false,
              showTotal: (count) => `Jami ${count} ta bron`,
            }}
            locale={{
              emptyText: "Hozircha bronlar mavjud emas",
            }}
            className="[&_.ant-table-thead>tr>th]:!bg-[#f6faf7] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!text-[#6d7a73] [&_.ant-pagination]:!px-4 [&_.ant-pagination]:!py-3"
            rowClassName="hover:!bg-[#f8fbf9]"
          />
        </div>
      </div>

      {/* Baholash modal */}
      <Modal
        open={Boolean(ratingTarget)}
        title="Kompaniyani baholash"
        okText="Yulduz qo‘yish"
        cancelText="Bekor qilish"
        confirmLoading={rateBooking.isPending}
        onOk={handleRateSubmit}
        onCancel={() => setRatingTarget(null)}
      >
        <p className="mb-3 text-sm text-[#6d7a73]">
          {ratingTarget?.companyName || "Kompaniya"} xizmatini 1 dan 5 gacha
          baholang. Baho kompaniya reytingiga qo‘shiladi.
        </p>

        <Rate value={stars} onChange={setStars} />
      </Modal>
    </div>
  );
}
