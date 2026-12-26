
"use client";

import { useMemo } from "react";
import { Table, Empty } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useMyCars } from "@/src/hooks/use-my-cars";
import { useCompanyBookings, type ApiBooking } from "@/src/hooks/use-bookings";
import { formatMoney, formatRentalPeriod } from "@/src/lib/format";
import { mapApiCarToUi } from "@/src/lib/map-car";
import { carPrimaryImage } from "@/src/lib/media";
import { Car } from "@/src/types";
import SafeImage from "@/src/components/SafeImage";
import CarActions from "./CarActions";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

const statusStyles: Record<string, string> = {
  MAVJUD: "bg-[#eaf6ef] text-[#00863e] ring-[#b9dfc6]",
  PENDING: "bg-[#fff8e8] text-[#b8860b] ring-[#f0d9a0]",
  IJARADA: "bg-[#e7f3ff] text-[#1d6fb8] ring-[#b7d7f0]",
  BRON_QILINGAN: "bg-[#fff8e8] text-[#b8860b] ring-[#f0d9a0]",
  INACTIVE: "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]",
  REJECTED: "bg-red-50 text-red-600 ring-red-200",
};

function statusKey(status: string): MessageKey {
  if (status === "IJARADA") return "car.rented";
  if (status === "MAVJUD") return "own.available";
  if (status === "INACTIVE") return "own.inactive";
  if (status === "REJECTED") return "st.rejected";
  if (status === "PENDING" || status === "BRON_QILINGAN") return "own.review";
  return "own.review";
}

function occupancyFromBookings(carId: string, bookings: ApiBooking[]) {
  const now = Date.now();
  const mine = bookings.filter(
    (b) => b.car?.id === carId && new Date(b.endAt).getTime() >= now,
  );
  if (mine.some((b) => b.status === "CONFIRMED" || b.status === "ACTIVE")) {
    return "IJARADA" as const;
  }
  if (mine.some((b) => b.status === "PENDING_COMPANY")) {
    return "BRON_QILINGAN" as const;
  }
  return null;
}

function StatusBadge({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ring-inset ${
        statusStyles[status] ||
        "bg-[#eef2f0] text-[#5a675f] ring-[#d7ddd9]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export default function CarsTable() {
  const { t, locale } = useLocale();
  const { data, isLoading, isError } = useMyCars({ limit: 50 });
  const { data: bookingsData } = useCompanyBookings({ includeHidden: true });

  const cars = useMemo((): Car[] => {
    const bookings = bookingsData?.items ?? [];
    return (data?.items ?? []).map((item) => {
      const mapped = mapApiCarToUi(item);
      if (
        mapped.status === "REJECTED" ||
        mapped.status === "INACTIVE"
      ) {
        return mapped;
      }
      const occ = occupancyFromBookings(item.id, bookings);
      if (item.isRented || occ === "IJARADA") {
        return { ...mapped, status: "IJARADA" as const };
      }
      if (
        item.status === "PENDING" ||
        occ === "BRON_QILINGAN" ||
        mapped.status === "PENDING" ||
        mapped.status === "BRON_QILINGAN"
      ) {
        return { ...mapped, status: "BRON_QILINGAN" as const };
      }
      return mapped;
    });
  }, [data?.items, bookingsData?.items]);

  const columns: ColumnsType<Car> = [
    {
      title: t("own.photo"),
      dataIndex: "images",
      key: "images",
      width: 100,
      render: (images) => {
        const src = carPrimaryImage(images);

        return (
          <div className="relative h-[55px] w-[75px] overflow-hidden rounded-xl bg-[#eef2f0]">
            <SafeImage
              src={src}
              alt="Car"
              width={75}
              height={55}
              className="!h-[55px] !w-[75px] !rounded-xl !object-cover"
            />
          </div>
        );
      },
    },
    {
      title: t("own.car"),
      dataIndex: "model",
      key: "carName",
      render: (name, record) => (
        <div>
          <p className="font-semibold text-[#1f2d25]">{name}</p>
          <p className="mt-0.5 text-xs text-[#8d9892]">
            {record.number || "—"}
          </p>
        </div>
      ),
    },
    {
      title: t("filter.brand"),
      dataIndex: "brand",
      key: "brand",
      render: (brand) => (
        <span className="inline-flex rounded-full bg-[#eaf6ef] px-3 py-1 text-xs font-semibold text-[#00863e]">
          {brand}
        </span>
      ),
    },
    {
      title: t("details.category"),
      dataIndex: "category",
      key: "category",
      render: (category) => (
        <span className="inline-flex rounded-full bg-[#f3f6f4] px-3 py-1 text-xs font-semibold text-[#3f4b44]">
          {category || "—"}
        </span>
      ),
    },
    {
      title: t("details.year"),
      dataIndex: "year",
      key: "year",
      render: (year) => (
        <span className="text-sm font-medium text-[#3f4b44]">
          {year}
        </span>
      ),
    },
    {
      title: t("own.price"),
      dataIndex: "price",
      key: "price",
      render: (price) => (
        <span className="font-semibold text-[#00863e]">
          {formatMoney(price)}
        </span>
      ),
    },
    {
      title: t("own.status"),
      dataIndex: "status",
      key: "status",
      render: (status: string, record) => (
        <div>
          <StatusBadge status={status} label={t(statusKey(status))} />
          {status === "IJARADA" && record.rentedFrom && record.rentedUntil ? (
            <p className="mt-1 text-[11px] font-medium leading-4 text-[#1d6fb8]">
              {formatRentalPeriod(record.rentedFrom, record.rentedUntil, locale)}
            </p>
          ) : status === "PENDING" || status === "BRON_QILINGAN" ? (
            <p className="mt-1 text-[11px] font-medium leading-4 text-[#b8860b]">
              {t("car.waitConfirm")}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      title: t("own.actions"),
      key: "actions",
      fixed: "right",
      width: 130,
      render: (_, record) => <CarActions record={record} />,
    },
  ];

  if (isError) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-600 sm:rounded-3xl sm:p-5">
        {t("own.carsError")}
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      {/* Desktop jadval */}
      <div className="hidden overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white shadow-[0_8px_24px_rgba(16,37,26,0.03)] md:block">
        <Table<Car>
          columns={columns}
          dataSource={cars}
          loading={isLoading}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: false,
            showTotal: (total) => t("own.carsTotal", { n: total }),
          }}
          scroll={{ x: 1100 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={t("own.carsEmpty")}
              />
            ),
          }}
          className="[&_.ant-table-thead>tr>th]:!bg-[#f6faf7] [&_.ant-table-thead>tr>th]:!text-[#6d7a73] [&_.ant-table-thead>tr>th]:!font-semibold [&_.ant-pagination]:!px-4 [&_.ant-pagination]:!py-3"
          rowClassName="hover:!bg-[#f8fbf9]"
        />
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="rounded-2xl border border-[#e5e9e7] bg-white py-12 text-center text-sm text-[#00863e]">
            {t("own.carsLoading")}
          </div>
        ) : cars.length === 0 ? (
          <div className="rounded-2xl border border-[#e5e9e7] bg-white py-10">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={t("own.carsEmpty")}
            />
          </div>
        ) : (
          cars.map((record) => {
            const src = carPrimaryImage(record.images);

            return (
              <div
                key={record.id}
                className="w-full min-w-0 overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_5px_18px_rgba(16,37,26,0.04)] sm:rounded-3xl sm:p-4"
              >
                {/* Rasm, nom va amallar */}
                <div className="flex min-w-0 items-start gap-3">
                  <div className="h-[82px] w-[108px] shrink-0 overflow-hidden rounded-xl bg-[#eef2f0]">
                    <SafeImage
                      src={src}
                      alt={`${record.brand} ${record.model}`}
                      width={108}
                      height={82}
                      className="!h-[82px] !w-[108px] !rounded-xl !object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1 pt-1">
                    <p className="break-words text-sm font-bold text-[#1f2d25]">
                      {record.brand} {record.model}
                    </p>

                   

                    <div className="mt-2">
                      <StatusBadge
                        status={record.status}
                        label={t(statusKey(record.status))}
                      />
                      {record.status === "IJARADA" &&
                      record.rentedFrom &&
                      record.rentedUntil ? (
                        <p className="mt-1 text-[11px] font-medium leading-4 text-[#1d6fb8]">
                          {formatRentalPeriod(
                            record.rentedFrom,
                            record.rentedUntil,
                            locale,
                          )}
                        </p>
                      ) : record.status === "PENDING" ||
                        record.status === "BRON_QILINGAN" ? (
                        <p className="mt-1 text-[11px] font-medium leading-4 text-[#b8860b]">
                          {t("car.waitConfirm")}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <CarActions record={record} />
                  </div>
                </div>

                {/* Avtomobil ma'lumotlari */}
                <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-[#eef1ef] pt-4">
                  <div className="min-w-0">
                    <p className="text-[10px] text-[#8d9892]">
                      {t("filter.brand")}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold text-[#3f4b44]">
                      {record.brand || "—"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] text-[#8d9892]">
                      {t("details.category")}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold text-[#3f4b44]">
                      {record.category || "—"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] text-[#8d9892]">
                      {t("own.yearMade")}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#3f4b44]">
                      {record.year || "—"}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] text-[#8d9892]">
                      {t("details.plate")}
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold text-[#3f4b44]">
                      {record.number || "—"}
                    </p>
                  </div>
                </div>

                {/* Narx */}
                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[#f6faf7] p-3">
                  <p className="text-xs font-medium text-[#6d7a73]">
                    {t("own.dayPrice")}
                  </p>

                  <p className="text-sm font-extrabold text-[#00863e]">
                    {formatMoney(record.price)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
