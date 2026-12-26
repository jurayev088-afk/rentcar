"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Table, Button, Input, Select, App, Modal, Rate, Dropdown } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  Search,
  CalendarDays,
  XCircle,
  Star,
  MoreVertical,
  Trash2,
  Building2,
  IdCard,
  FileImage,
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
import { useMarkHubSeen } from "@/src/hooks/use-mark-hub-seen";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { bookingFingerprint } from "@/src/lib/hub-unseen";
import { formatMoney } from "@/src/lib/format";
import { bookingPassportSrc, resolveMediaUrl } from "@/src/lib/media";
import { CarRenterStatus } from "@/src/types";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

function renterStatusKey(status: string): MessageKey {
  switch (status) {
    case CarRenterStatus.Kutilmoqda:
      return "st.pending";
    case CarRenterStatus.Tasdiqlangan:
      return "st.confirmed";
    case CarRenterStatus.Faol:
      return "st.active";
    case CarRenterStatus.Yakunlangan:
      return "st.completed";
    case CarRenterStatus.BekorQilingan:
      return "st.cancelled";
    case CarRenterStatus.RadEtilgan:
      return "st.rejected";
    default:
      return "st.pending";
  }
}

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
  companyId?: string;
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
    companyId: item.company?.id,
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
  const { message, modal } = App.useApp();
  const { t } = useLocale();
  const { data, isLoading } = useMyBookings();
  const { data: statsData } = useMyBookings({ includeHidden: true });

  const cancelBooking = useCancelBooking();
  const rateBooking = useRateBooking();
  const hideBookings = useHideMyBookings();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("BARCHASI");
  const [ratingTarget, setRatingTarget] = useState<Row | null>(null);
  const [stars, setStars] = useState(5);

  const bronlar = useMemo(() => {
    const list = [...(data?.items ?? [])];
    list.sort((a, b) => {
      const ta = Date.parse(a.createdAt || "") || 0;
      const tb = Date.parse(b.createdAt || "") || 0;
      if (tb !== ta) return tb - ta;
      return b.id.localeCompare(a.id);
    });
    return list.map(mapBooking);
  }, [data?.items]);
  const seenItems = useMemo(
    () =>
      (data?.items ?? []).map((item) => ({
        id: item.id,
        fingerprint: bookingFingerprint(item.status),
      })),
    [data?.items],
  );
  useMarkHubSeen("my-bookings", seenItems, !isLoading && Boolean(data));

  const handleCancel = async (id: string) => {
    try {
      await cancelBooking.mutateAsync(id);
      message.success(t("rb.cancelOk"));
    } catch (error: unknown) {
      message.error(getApiErrorMessage(error, t("rb.cancelFail")));
    }
  };

  const pendingVisible = bronlar.filter(
    (item) => item.status === CarRenterStatus.Kutilmoqda,
  ).length;
  const statsRows = useMemo(
    () => (statsData?.items ?? []).map(mapBooking),
    [statsData?.items],
  );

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
      message.error(getApiErrorMessage(error, t("rb.rateFail")));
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

  const total = statsRows.length;

  const pending = statsRows.filter(
    (item) => item.status === CarRenterStatus.Kutilmoqda,
  ).length;

  const confirmed = statsRows.filter(
    (item) =>
      item.status === CarRenterStatus.Tasdiqlangan ||
      item.status === CarRenterStatus.Faol ||
      item.status === CarRenterStatus.Yakunlangan,
  ).length;

  const cancelled = statsRows.filter(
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
    const canCancel = record.rawStatus === "PENDING_COMPANY";

    const items: any[] = [];

    if (canCancel) {
      items.push({
        key: "cancel",
        label: t("rb.cancelBron"),
        icon: <XCircle size={15} className="text-red-500" />,
        danger: true,
        onClick: () => {
          modal.confirm({
            title: t("rb.cancelAsk"),
            content: t("rb.cancelBody"),
            okText: t("rb.cancelYes"),
            cancelText: t("own.no"),
            okButtonProps: { danger: true },
            onOk: () => handleCancel(record.id),
          });
        },
      });
    }

    if (record.rawStatus === "COMPLETED" && !record.ratingScore) {
      items.push({
        key: "rate",
        label: t("rb.rate"),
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

    if (items.length === 0) return null;

    return (
      <Dropdown trigger={["click"]} placement="bottomRight" menu={{ items }}>
        <Button
          type="text"
          size="small"
          shape="circle"
          icon={<MoreVertical size={16} />}
          className="!flex !h-8 !w-8 !items-center !justify-center !bg-[#f3f6f4] !text-[#536159]"
        />
      </Dropdown>
    );
  };

  // Desktop jadval ustunlari
  const columns: ColumnsType<Row> = [
    {
      title: t("own.car"),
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
              {record.companyId ? (
                <Link
                  href={`/kompaniyalar/${record.companyId}`}
                  className="font-semibold text-[#00863e] no-underline hover:underline"
                >
                  {record.companyName || t("details.company")}
                </Link>
              ) : (
                record.companyName || record.id
              )}
            </p>
          </div>
        </div>
      ),
    },
    {
      title: t("rb.period"),
      key: "date",
      width: 190,
      render: (_, record) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm font-medium text-[#3f4b44]">
            <CalendarDays size={15} className="text-[#00863e]" />
            {record.startDate}
          </div>

          <div className="pl-[23px] text-xs text-[#8d9892]">
            {record.endDate}
          </div>
        </div>
      ),
    },
    {
      title: t("own.price"),
      dataIndex: "price",
      key: "price",
      width: 160,
      render: (price: string) => (
        <span className="font-semibold text-[#00863e]">{price}</span>
      ),
    },
    {
      title: t("book.phone"),
      dataIndex: "phone",
      key: "phone",
      width: 150,
      render: (phone: string) => (
        <span className="text-sm text-[#3f4b44]">{phone}</span>
      ),
    },
    {
      title: t("bk.passport"),
      key: "passport",
      width: 110,
      render: (_, record) =>
        record.passportImageUrl ? (
          <DocImage
            src={record.passportImageUrl}
            alt={t("bk.passport")}
            width={48}
            height={42}
          />
        ) : (
          <span className="text-xs text-[#8d9892]">{t("rb.noPhoto")}</span>
        ),
    },
    {
      title: t("bk.license"),
      key: "license",
      width: 120,
      render: (_, record) =>
        record.licenseImageUrl ? (
          <DocImage
            src={record.licenseImageUrl}
            alt={t("bk.license")}
            width={48}
            height={42}
          />
        ) : (
          <span className="text-xs text-[#8d9892]">{t("rb.noPhoto")}</span>
        ),
    },
    {
      title: t("rb.status"),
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
          {t(renterStatusKey(status))}
        </span>
      ),
    },
    {
      title: t("own.actions"),
      key: "action",
      width: 90,
      align: "center",
      render: (_, record) => renderActions(record),
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          {t("rb.kicker")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          {t("sidebar.myBookings")}
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">
          {t("rb.hint")}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <div className="min-w-0 rounded-2xl border border-[#e5e9e7] bg-[#f3f6f4] px-1.5 py-2.5 text-center">
          <p className="text-[9px] font-medium leading-tight text-[#6d7a73]">
            {t("bookings.total")}
          </p>
          <p className="mt-0.5 text-base font-bold text-[#1f2d25]">{total}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#f0d4a8] bg-[#fff6e8] px-1.5 py-2.5 text-center">
          <p className="text-[9px] font-medium leading-tight text-[#c47a10]">
            {t("bookings.pending")}
          </p>
          <p className="mt-0.5 text-base font-bold text-[#c47a10]">{pending}</p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#b7d7f0] bg-[#eef6fc] px-1.5 py-2.5 text-center">
          <p className="text-[9px] font-medium leading-tight text-[#1d6fb8]">
            {t("bookings.confirmed")}
          </p>
          <p className="mt-0.5 text-base font-bold text-[#1d6fb8]">
            {confirmed}
          </p>
        </div>
        <div className="min-w-0 rounded-2xl border border-[#f3c4c4] bg-[#fff1f1] px-1.5 py-2.5 text-center">
          <p className="text-[9px] font-medium leading-tight text-[#c23b3b]">
            {t("bookings.cancelled")}
          </p>
          <p className="mt-0.5 text-base font-bold text-[#c23b3b]">{cancelled}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Input
          allowClear
          prefix={<Search size={15} className="text-[#9aa59e]" />}
          placeholder={t("common.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="!h-10 !rounded-xl !border !border-[var(--h-line)] !bg-[var(--h-card)] !text-[13px] !text-[var(--h-ink)] !shadow-none hover:!border-[#00863e] focus-within:!border-[#00863e] focus-within:!shadow-[0_0_0_3px_rgba(0,134,62,0.12)]"
        />
        <div className="flex gap-2">
          <Select
            value={filterStatus}
            onChange={setFilterStatus}
            className="min-w-0 flex-1 [&_.ant-select-selector]:!h-10 [&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-[var(--h-line)] [&_.ant-select-selector]:!bg-[var(--h-card)] [&_.ant-select-selector]:!shadow-none [&_.ant-select-selector]:!px-3 hover:[&_.ant-select-selector]:!border-[#00863e]"
            options={[
              { label: t("common.all"), value: "BARCHASI" },
              ...Object.values(CarRenterStatus).map((status) => ({
                label: t(renterStatusKey(status)),
                value: status,
              })),
            ]}
          />
          <Button
            danger
            icon={<Trash2 size={14} />}
            loading={hideBookings.isPending}
            disabled={pendingVisible === 0}
            onClick={confirmClearPage}
            className="!h-10 shrink-0 !rounded-xl !border-0 !bg-red-600 !px-3.5 !text-[12px] !font-semibold !text-white hover:!bg-red-700 disabled:!border-0 disabled:!bg-red-600/45 disabled:!text-white"
          >
            {t("common.clear")}
          </Button>
        </div>
      </div>

      <div className="w-full min-w-0 space-y-2.5 md:hidden">
          {isLoading ? (
            <div className="rounded-2xl border border-[#e5e9e7] bg-white py-8 text-center text-sm text-[#8d9892]">
              {t("bookings.loading")}
            </div>
          ) : filteredBronlar.length === 0 ? (
            <div className="rounded-2xl border border-[#e5e9e7] bg-white py-8 text-center text-sm text-[#8d9892]">
              {t("bookings.empty")}
            </div>
          ) : (
            filteredBronlar.map((record) => (
              <div
                key={record.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_4px_14px_rgba(16,37,26,0.04)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-[64px] w-[88px] shrink-0 overflow-hidden rounded-xl bg-[#eef2f0]">
                    <SafeImage
                      className="object-cover"
                      fill
                      sizes="88px"
                      src={record.image}
                      alt={record.car}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold leading-tight text-[#1f2d25]">
                      {record.car}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                          statusStyles[record.status] ||
                          "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
                        }`}
                      >
                        {t(renterStatusKey(record.status))}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">{renderActions(record)}</div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#f6faf7] px-2.5 py-2.5">
                  {record.companyId ? (
                    <Link
                      href={`/kompaniyalar/${record.companyId}`}
                      className="flex min-w-0 items-center gap-2 no-underline"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#00863e]">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[9px] font-medium text-[#8d9892]">
                          {t("details.company")}
                        </p>
                        <p className="truncate text-[13px] font-bold text-[#00863e] underline-offset-2 hover:underline">
                          {record.companyName || t("details.company")}
                        </p>
                      </div>
                    </Link>
                  ) : (
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#00863e]">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[9px] font-medium text-[#8d9892]">
                          {t("details.company")}
                        </p>
                        <p className="truncate text-[13px] font-bold text-[#1f2d25]">
                          {record.companyName || t("details.company")}
                        </p>
                      </div>
                    </div>
                  )}
                  {record.phone && record.phone !== "-" ? (
                    <a
                      href={`tel:+${record.phone.replace(/\D/g, "").replace(/^998/, "998")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="relative z-10 shrink-0 py-1 pl-2 text-[12px] font-semibold text-[#00863e] no-underline hover:underline"
                    >
                      {record.phone}
                    </a>
                  ) : null}
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-2">
                    <p className="text-[9px] text-[#8d9892]">{t("bk.start")}</p>
                    <p className="mt-0.5 text-[12px] font-bold text-[#00863e]">
                      {record.startDate}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-lg border border-[#e5e9e7] px-2 py-2">
                    <p className="text-[9px] text-[#8d9892]">{t("bk.end")}</p>
                    <p className="mt-0.5 text-[12px] font-bold text-red-500">
                      {record.endDate}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-[#8d9892]">
                      <IdCard className="h-3.5 w-3.5 text-[#00863e]" />
                      {t("bk.passport")}
                    </p>
                    {record.passportImageUrl ? (
                      <DocImage
                        src={record.passportImageUrl}
                        alt={t("bk.passport")}
                        width={200}
                        height={128}
                        className="h-[110px] w-full rounded-xl object-cover"
                      />
                    ) : (
                      <p className="flex h-[110px] items-center justify-center rounded-xl bg-[#eef2f0] text-[11px] text-[#8d9892]">
                        {t("rb.noPhoto")}
                      </p>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1.5 flex items-center gap-1 text-[10px] font-medium text-[#8d9892]">
                      <FileImage className="h-3.5 w-3.5 text-[#00863e]" />
                      {t("bk.license")}
                    </p>
                    {record.licenseImageUrl ? (
                      <DocImage
                        src={record.licenseImageUrl}
                        alt={t("bk.license")}
                        width={200}
                        height={128}
                        className="h-[110px] w-full rounded-xl object-cover"
                      />
                    ) : (
                      <p className="flex h-[110px] items-center justify-center rounded-xl bg-[#eef2f0] text-[11px] text-[#8d9892]">
                        {t("rb.noPhoto")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#eef2f0] pt-2.5">
                  <p className="text-[15px] font-extrabold text-[#00863e]">
                    {record.price}
                  </p>
                </div>
              </div>
            ))
          )}
      </div>

      <div className="hidden overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white md:block">
        <Table
          columns={columns}
          dataSource={filteredBronlar}
          loading={isLoading}
          rowKey="id"
          pagination={{
            pageSize: 8,
            showSizeChanger: false,
            showTotal: (count) => t("bk.totalN", { n: count }),
          }}
          locale={{
            emptyText: t("bookings.empty"),
          }}
          className="[&_.ant-table-thead>tr>th]:!bg-[#f6faf7] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-table-thead>tr>th]:!text-[#6d7a73] [&_.ant-pagination]:!px-4 [&_.ant-pagination]:!py-3"
          rowClassName="hover:!bg-[#f8fbf9]"
        />
      </div>

      {/* Baholash modal */}
      <Modal
        open={Boolean(ratingTarget)}
        title={t("rb.rate")}
        okText={t("rb.rate")}
        cancelText={t("details.authCancel")}
        confirmLoading={rateBooking.isPending}
        onOk={handleRateSubmit}
        onCancel={() => setRatingTarget(null)}
      >
        <p className="mb-3 text-sm text-[#6d7a73]">
          {ratingTarget?.companyName || t("details.company")}
        </p>

        <Rate value={stars} onChange={setStars} />
      </Modal>
    </div>
  );
}
