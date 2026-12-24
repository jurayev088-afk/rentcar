"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import {
  MapPin,
  CalendarDays,
  Users,
  Fuel,
  Settings2,
  Gauge,
  Palette,
  Wind,
  ShieldCheck,
  Clock,
  Wallet,
  CarFront,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import SafeImage from "@/src/components/SafeImage";
import { useCar } from "@/src/hooks/use-cars";
import { formatDailyKmLimit, formatDeposit, formatMoneyAmount } from "@/src/lib/format";
import { mapApiCarToUi } from "@/src/lib/map-car";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { categoryLabel } from "@/src/i18n/category-label";

export default function MoshinaDetails() {
  const { t, locale } = useLocale();
  const { id } = useParams<{ id: string }>();
  const { data: apiCar, isLoading } = useCar(id);
  const car = apiCar ? mapApiCarToUi(apiCar) : undefined;
  const [activeImage, setActiveImage] = useState(0);
  const currentImage = car?.images?.[activeImage];

  const imageUrl =
    currentImage?.url ||
    currentImage?.thumbUrl ||
    currentImage?.originalUrl;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center rounded-3xl border border-[#e5e9e7] bg-white text-[#00863e]">
        {t("details.loadingCar")}
      </div>
    );
  }

  if (!car) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 rounded-3xl border border-[#e5e9e7] bg-white">
        <CarFront size={55} className="text-[#c5cec9]" />
        <h2 className="text-xl font-bold text-[#1f2d25]">{t("details.notFound")}</h2>
        <Link
          href="/profile/owner/moshinalarim"
          className="font-semibold text-[#00863e] hover:underline"
        >
          {t("details.goBack")}
        </Link>
      </div>
    );
  }

  const formatPrice = (price: number | string) => formatMoneyAmount(price);

  const fuelLabels: Record<string, string> = {
    hybrid: t("add.fuel.gibrid"),
    petrol: t("add.fuel.benzin"),
    diesel: t("add.fuel.dizel"),
    electric: t("add.fuel.elektro"),
    gas: t("add.fuel.metan"),
  };

  const transmissionLabels: Record<string, string> = {
    automatic: t("add.auto"),
    manual: t("add.manual"),
  };

  const conditionLabels: Record<string, string> = {
    excellent: t("md.cond.excellent"),
    good: t("md.cond.good"),
    normal: t("md.cond.avg"),
  };

  const features = [
    {
      icon: <CalendarDays />,
      label: t("md.yearMade"),
      value: car.year,
    },
    {
      icon: <Fuel />,
      label: t("md.fuelType"),
      value: fuelLabels[car.fuel] || car.fuel,
    },
    {
      icon: <Settings2 />,
      label: t("add.gear"),
      value: transmissionLabels[car.transmission] || car.transmission,
    },
    {
      icon: <Gauge />,
      label: t("md.engine"),
      value: `${car.engine} L`,
    },
    {
      icon: <Users />,
      label: t("md.seats"),
      value: t("details.seats", { n: car.seats }),
    },
    {
      icon: <Palette />,
      label: t("md.color"),
      value: car.color,
    },
    {
      icon: <Wind />,
      label: t("details.ac"),
      value: car.airCondition ? t("details.available") : t("details.no"),
    },
    {
      icon: <ShieldCheck />,
      label: t("md.condition"),
      value: conditionLabels[car.condition] || car.condition,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#6d7a73]">
        <Link
          href="/profile/owner/moshinalarim"
          className="inline-flex items-center gap-2 font-semibold text-[#00863e] hover:text-[#006f35]"
        >
          <ArrowLeft size={17} />
          {t("details.back")}
        </Link>
        <span>/</span>
        <span>{t("md.cars")}</span>
        <span>/</span>
        <span className="font-medium text-[#1f2d25]">{car.model}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl border border-[#e5e9e7] bg-white p-4 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
          <div className="relative overflow-hidden rounded-2xl bg-[#eef2f0]">
            {car?.images?.length > 0 ? (
              <SafeImage
                width={900}
                height={500}
                src={imageUrl || ""}
                alt={car?.model}
                className="!h-[300px] !w-full !object-cover md:!h-[430px]"
              />
            ) : (
              <div className="flex h-[300px] items-center justify-center md:h-[430px]">
                <CarFront size={80} className="text-[#c5cec9]" />
              </div>
            )}

            <span className="absolute left-4 top-4 rounded-full bg-[#00863e] px-3 py-2 text-xs font-semibold text-white shadow-[0_6px_14px_rgba(0,134,62,0.25)]">
              {categoryLabel({ name: car?.category }, locale, t)}
            </span>
          </div>

          {car?.images?.length > 0 && (
            <div className="mt-4 flex gap-3 overflow-x-auto">
              {car.images.map((image, index: number) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImage === index
                      ? "border-[#00863e]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <SafeImage
                    width={120}
                    height={80}
                    src={image.thumbUrl}
                    alt={`${car.model} ${index + 1}`}
                    className="!h-20 !w-28 !object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#eaf6ef] px-3 py-1 text-xs font-semibold text-[#00863e]">
              {car.brand}
            </span>
            <span className="rounded-full bg-[#f3f6f4] px-3 py-1 text-xs font-semibold text-[#3f4b44]">
              {conditionLabels[car.condition] || car.condition}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-[#1f2d25] md:text-3xl">
            {car.model}
          </h1>

          <div className="mt-3 flex items-center gap-2 text-[#6d7a73]">
            <MapPin size={17} className="text-[#00863e]" />
            {car.region}, {car.district}
          </div>

          <div className="my-6 border-t border-[#eef2f0]" />

          <p className="text-sm text-[#6d7a73]">{t("details.dailyRent")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-bold text-[#00863e]">
              {formatPrice(car.price)} so&apos;m
            </h2>
            {car.oldPrice > car.price && (
              <span className="text-lg text-[#8d9892] line-through">
                {formatPrice(car.oldPrice)} so&apos;m
              </span>
            )}
          </div>

          <div className="my-6 border-t border-[#eef2f0]" />

          <div className="grid grid-cols-2 gap-3">
            {[
              {
                icon: CalendarDays,
                label: t("details.year"),
                value: car.year,
              },
              {
                icon: Fuel,
                label: t("details.fuel"),
                value: fuelLabels[car.fuel] || car.fuel,
              },
              {
                icon: Users,
                label: t("add.seats"),
                value: t("details.seats", { n: car.seats }),
              },
              {
                icon: Settings2,
                label: t("details.transmission"),
                value: transmissionLabels[car.transmission] || car.transmission,
              },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-[#f6faf7] p-4">
                <Icon className="mb-2 text-[#00863e]" size={18} />
                <p className="text-xs text-[#6d7a73]">{label}</p>
                <p className="mt-1 font-bold text-[#1f2d25]">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-auto pt-6">
            <div className="flex items-center justify-between rounded-2xl bg-[#eaf6ef] p-4">
              <div>
                <p className="text-sm text-[#2f6b49]">{t("car.deposit").replace(":", "")}</p>
                <p className="mt-1 font-bold text-[#00863e]">
                  {formatDeposit(car.deposit)}
                </p>
              </div>
              <Wallet size={25} className="text-[#00863e]" />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        <h2 className="text-xl font-bold text-[#1f2d25]">{t("details.specsTitle")}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-2xl border border-[#eef2f0] p-4 transition hover:border-[#b9dfc6] hover:bg-[#f8fbf9]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-[#00863e]">
                {item.icon}
              </div>
              <div>
                <p className="text-xs text-[#6d7a73]">{item.label}</p>
                <p className="mt-1 font-semibold text-[#1f2d25]">{item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        <h2 className="text-xl font-bold text-[#1f2d25]">{t("details.aboutTitle")}</h2>
        <p className="mt-4 leading-7 text-[#6d7a73]">
          {car.description || t("md.noDesc")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
          <div className="flex items-center gap-2">
            <Clock className="text-[#00863e]" />
            <h2 className="text-lg font-bold text-[#1f2d25]">{t("md.terms")}</h2>
          </div>
          <div className="mt-5 space-y-4">
            {[
              [t("details.minDays"), t("details.days", { n: car.minDays })],
              [
                t("details.regionRent"),
                car.regionPrice > 0
                  ? `${formatMoneyAmount(car.regionPrice)} ${t("car.somDay")}`
                  : "—",
              ],
              [
                t("car.hourly"),
                car.hourlyPrice > 0
                  ? `${formatMoneyAmount(car.hourlyPrice)} ${t("car.somHour")}`
                  : t("details.noHourly"),
              ],
              [
                t("details.license"),
                car.licenseRequired
                  ? t("details.licenseYes")
                  : t("details.licenseNo"),
              ],
              ["Km", formatDailyKmLimit(car.dailyKmLimit)],
              [t("car.deposit").replace(":", ""), formatDeposit(car.deposit)],
              [t("details.plate"), car.number],
              [t("details.address"), car.address || "—"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <span className="text-[#6d7a73]">{label}</span>
                <b className="text-right text-[#1f2d25]">{value}</b>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-[#00863e]" />
            <h2 className="text-lg font-bold text-[#1f2d25]">
              {t("md.rules")}
            </h2>
          </div>
          <p className="mt-5 leading-7 text-[#6d7a73]">
            {car.rules || t("details.noRules")}
          </p>
          <div className="mt-5 flex items-center gap-2 text-sm text-[#00863e]">
            <CheckCircle2 size={18} />
            <span>
              {t("md.agreement")}:{" "}
              {car.agreement ? t("details.available") : t("details.no")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
