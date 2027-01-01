"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarCheck,
  CarFront,
  CheckCircle2,
  ChevronRight,
  Clock,
  Star,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { useUser } from "@/src/constants/UseMeContext";
import CompanyPendingBanner from "@/src/features/profile/components/CompanyPendingBanner";
import ProfileHub from "@/src/features/profile/components/ProfileHub";
import YearSelect from "@/src/features/profile/components/YearSelect";
import { useCompanyBookings } from "@/src/hooks/use-bookings";
import { useCompanyPending } from "@/src/hooks/use-company-pending";
import { useMyCars } from "@/src/hooks/use-my-cars";
import { useMyCompany } from "@/src/hooks/use-my-company";
import {
  bookingStatusLabel,
  EARNING_BOOKING_STATUSES,
  formatDateShort,
  formatMoney,
  isInCalendarYear,
  monthBucketsFromBookings,
  toMoneyNumber,
} from "@/src/lib/format";
import { carPrimaryImage } from "@/src/lib/media";

export default function ProfileOwner() {
  const { user } = useUser();
  const { pending, onLockedNav } = useCompanyPending();
  const firstName = user?.fullName?.trim()?.split(" ")[0] || "egasi";
  const [year, setYear] = useState(() => new Date().getFullYear());
  const carsQuery = useMyCars({ limit: 50 });
  const statsQuery = useCompanyBookings({ includeHidden: true });
  const listQuery = useCompanyBookings();
  const companyQuery = useMyCompany();

  const cars = carsQuery.data?.items ?? [];
  const statsBookings = statsQuery.data?.items ?? [];
  const listBookings = listQuery.data?.items ?? [];
  const company = companyQuery.data;

  const stats = useMemo(() => {
    const listedCars = cars.filter(
      (c) => c.status === "APPROVED" || c.status === "MAVJUD",
    ).length;
    const now = Date.now();
    const active = statsBookings.filter(
      (b) =>
        ["CONFIRMED", "ACTIVE"].includes(b.status) &&
        new Date(b.endAt).getTime() >= now &&
        isInCalendarYear(b.startAt, year),
    ).length;
    const pendingCount = statsBookings.filter(
      (b) =>
        b.status === "PENDING_COMPANY" &&
        isInCalendarYear(b.createdAt || b.startAt, year),
    ).length;
    const income = statsBookings
      .filter(
        (b) =>
          (EARNING_BOOKING_STATUSES as readonly string[]).includes(b.status) &&
          isInCalendarYear(b.startAt, year),
      )
      .reduce((sum, b) => sum + toMoneyNumber(b.totalAmount), 0);

    return [
      {
        title: "Jami mashinalar",
        value: String(listedCars || cars.length),
        description: `${cars.length} ta e’lon`,
        icon: CarFront,
        tone: "bg-[#eaf6ef] text-[#00863e]",
      },
      {
        title: "Faol bronlar",
        value: String(active),
        description: `${year} yil — tasdiqlangan / faol`,
        icon: CalendarCheck,
        tone: "bg-[#e7f3ff] text-[#1d6fb8]",
      },
      {
        title: `Jami daromad (${year})`,
        value: formatMoney(income),
        description: `${year} yil — tasdiqlangan bronlar`,
        icon: Wallet,
        tone: "bg-[#f1eefc] text-[#6b4fd3]",
      },
      {
        title: "Kutilayotgan bronlar",
        value: String(pendingCount),
        description: `${year} yil — tasdiq kutayotganlar`,
        icon: Clock,
        tone: "bg-[#fff4e5] text-[#c47a10]",
      },
    ];
  }, [cars, statsBookings, year]);

  const chartData = useMemo(
    () =>
      monthBucketsFromBookings(statsBookings, {
        calendarYear: year,
      }),
    [statsBookings, year],
  );
  const yearIncome = chartData.reduce((s, m) => s + m.raw, 0);

  const recentBookings = listBookings.slice(0, 5);
  const popularCars = [...cars]
    .sort((a, b) => Number(b.bookingsCount ?? 0) - Number(a.bookingsCount ?? 0))
    .slice(0, 3);

  const ratingAvg = toMoneyNumber(company?.ratingAvg, 0);
  const ratingCount = toMoneyNumber(company?.ratingCount, 0);
  const loading =
    carsQuery.isLoading || statsQuery.isLoading || companyQuery.isLoading;

  return (
    <>
      <div className="lg:hidden">
        <ProfileHub
          variant="owner"
          listingsCount={carsQuery.data?.items?.length ?? 0}
          savedCount={statsBookings.length}
        />
      </div>

      <div className="hidden space-y-6 lg:block">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
              Egasi kabineti
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--h-ink)] md:text-3xl">
              Xush kelibsiz, {firstName}!
            </h1>
            <p className="mt-2 text-sm text-[var(--h-muted)]">
              {company?.name
                ? `${company.name} — real ko‘rsatkichlar`
                : "Kompaniyangiz faoliyatining umumiy ko‘rsatkichlari."}
            </p>
            {company ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00863e]">
                <Star className="h-4 w-4 fill-[#f5b301] text-[#f5b301]" />
                {ratingAvg.toFixed(1)} · {ratingCount} baho
              </p>
            ) : null}
          </div>

          <Link
            href="/profile/owner/moshinalarim/qoshish"
            onClick={onLockedNav("/profile/owner/moshinalarim/qoshish")}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#00863e] px-5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(0,134,62,0.22)] transition hover:bg-[#006f35]"
          >
            <CarFront size={17} />
            Mashina qo&apos;shish
          </Link>
        </div>

        {pending ? <CompanyPendingBanner /> : null}

        {loading ? (
          <p className="text-sm text-[var(--h-muted)]">Dashboard yuklanmoqda...</p>
        ) : null}

        <div className="flex justify-end">
          <YearSelect value={year} onChange={setYear} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-3.5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:rounded-3xl sm:p-5"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${item.tone}`}
                >
                  <Icon size={20} />
                </div>
                <p className="mt-3 text-xs font-medium text-[var(--h-muted)] sm:mt-5 sm:text-sm">
                  {item.title}
                </p>
                <h2 className="mt-1 text-lg font-bold leading-tight text-[var(--h-ink)] sm:mt-2 sm:text-2xl">
                  {item.value}
                </h2>
                <p className="mt-1.5 text-[11px] text-[var(--h-muted)] sm:mt-2 sm:text-xs">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] xl:col-span-2 md:p-6">
            <div>
              <h2 className="text-lg font-bold text-[var(--h-ink)]">
                Daromadlar statistikasi
              </h2>
              <p className="mt-1 text-sm text-[var(--h-muted)]">
                {year} yil — 12 oy, tasdiqlangan bronlar
              </p>
            </div>

            <div className="mt-5 flex items-end gap-2">
              <h2 className="text-3xl font-bold text-[var(--h-ink)]">
                {formatMoney(yearIncome)}
              </h2>
              <span className="mb-1 flex items-center gap-1 text-sm font-medium text-[#00863e]">
                <TrendingUp size={15} />
                {year}
              </span>
            </div>

            <div className="mt-5 h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#00863e" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#00863e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke="#E8EEEA"
                    vertical={false}
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#8d9892", fontSize: 12 }}
                    dy={10}
                  />
                  <Tooltip
                    formatter={(_value, _name, item) => {
                      const payload = item?.payload as
                        | { raw?: number; count?: number }
                        | undefined;
                      const raw = payload?.raw ?? 0;
                      return [
                        `${formatMoney(raw)} · ${payload?.count ?? 0} bron`,
                        "Daromad",
                      ];
                    }}
                    contentStyle={{
                      borderRadius: 14,
                      border: "1px solid #E5E9E7",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="raw"
                    stroke="#00863e"
                    strokeWidth={3}
                    fill="url(#incomeGradient)"
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
            <h2 className="text-lg font-bold text-[var(--h-ink)]">Tezkor amallar</h2>
            <p className="mt-1 text-sm text-[var(--h-muted)]">
              Kerakli bo&apos;limga tez o&apos;ting
            </p>

            <div className="mt-5 space-y-3">
              {[
                {
                  title: "Mashina qo'shish",
                  desc: "Yangi avtomobil joylashtirish",
                  icon: CarFront,
                  href: "/profile/owner/moshinalarim/qoshish",
                },
                {
                  title: "Bronlarni ko'rish",
                  desc: "Mijozlar bronlarini boshqarish",
                  icon: CalendarCheck,
                  href: "/profile/owner/bronlar",
                },
                {
                  title: "Mashinalarim",
                  desc: "Avtomobil parkini boshqarish",
                  icon: Wallet,
                  href: "/profile/owner/moshinalarim",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    onClick={onLockedNav(item.href)}
                    className="group flex items-center gap-3 rounded-2xl border border-[var(--h-line)] p-3 transition hover:border-[#b9dfc6] hover:bg-[var(--h-green-soft)]"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-[#00863e]">
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--h-ink)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--h-muted)]">{item.desc}</p>
                    </div>
                    <ChevronRight
                      size={18}
                      className="text-[#9aa59e] transition group-hover:translate-x-0.5 group-hover:text-[#00863e]"
                    />
                  </Link>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl bg-[linear-gradient(145deg,#0f2a1c,#165a36_55%,#00863e)] p-4 text-white">
              <div className="flex items-center gap-2">
                <Users size={18} />
                <span className="text-sm font-semibold">
                  {ratingCount > 0
                    ? `${ratingCount} ta mijoz bahosi`
                    : "Hali baho yo‘q"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-white/75">
                Reyting: {ratingAvg.toFixed(1)} / 5. Yakunlangan bronlardan keyin
                oshadi.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="overflow-hidden rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_8px_24px_rgba(16,37,26,0.03)] xl:col-span-2">
            <div className="flex items-center justify-between gap-3 p-5 md:p-6">
              <div>
                <h2 className="text-lg font-bold text-[var(--h-ink)]">
                  So&apos;nggi bronlar
                </h2>
                <p className="mt-1 text-sm text-[var(--h-muted)]">
                  Mijozlarning oxirgi buyurtmalari
                </p>
              </div>
              <Link
                href="/profile/owner/bronlar"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#00863e] hover:text-[#006f35]"
              >
                Barchasi
                <ArrowUpRight size={16} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[var(--h-green-soft)] text-xs text-[var(--h-muted)]">
                  <tr>
                    <th className="px-5 py-4 font-medium">Buyurtma</th>
                    <th className="px-5 py-4 font-medium">Mijoz</th>
                    <th className="px-5 py-4 font-medium">Avtomobil</th>
                    <th className="px-5 py-4 font-medium">Sana</th>
                    <th className="px-5 py-4 font-medium">Narx</th>
                    <th className="px-5 py-4 font-medium">Holat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--h-line)]">
                  {recentBookings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-sm text-[var(--h-muted)]"
                      >
                        Hozircha bronlar yo‘q
                      </td>
                    </tr>
                  ) : (
                    recentBookings.map((booking) => (
                      <tr
                        key={booking.id}
                        className="text-sm transition hover:bg-[var(--h-green-soft)]"
                      >
                        <td className="px-5 py-4 font-semibold text-[var(--h-ink)]">
                          {booking.code || booking.id.slice(0, 8)}
                        </td>
                        <td className="px-5 py-4 font-medium text-[var(--h-ink)]">
                          {booking.firstName} {booking.lastName}
                        </td>
                        <td className="px-5 py-4 text-[var(--h-muted)]">
                          {booking.car
                            ? `${booking.car.brand} ${booking.car.model}`
                            : "-"}
                        </td>
                        <td className="px-5 py-4 text-[var(--h-muted)]">
                          {formatDateShort(booking.startAt)}
                        </td>
                        <td className="px-5 py-4 font-semibold text-[var(--h-ink)]">
                          {formatMoney(booking.totalAmount)}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold ${
                              booking.status === "CONFIRMED" ||
                              booking.status === "ACTIVE"
                                ? "bg-[#eaf6ef] text-[#00863e]"
                                : booking.status === "PENDING_COMPANY"
                                  ? "bg-[#fff4e5] text-[#c47a10]"
                                  : "bg-[#eef2f0] text-[#5a675f]"
                            }`}
                          >
                            {bookingStatusLabel(booking.status)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <Link
              href="/profile/owner/bronlar"
              className="flex items-center justify-center gap-2 border-t border-[var(--h-line)] p-4 text-sm font-semibold text-[#00863e] hover:bg-[var(--h-green-soft)]"
            >
              Barcha bronlarni ko&apos;rish
              <ChevronRight size={16} />
            </Link>
          </div>

          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[var(--h-ink)]">
                  Mashhur avtomobillar
                </h2>
                <p className="mt-1 text-sm text-[var(--h-muted)]">
                  Eng ko&apos;p bron qilinganlar
                </p>
              </div>
              <CarFront className="text-[#9aa59e]" size={21} />
            </div>

            <div className="mt-5 space-y-4">
              {popularCars.length === 0 ? (
                <p className="text-sm text-[var(--h-muted)]">Hali mashina yo‘q</p>
              ) : (
                popularCars.map((car) => (
                  <div key={car.id} className="flex gap-3">
                    <div className="relative h-[65px] w-[85px] shrink-0 overflow-hidden rounded-xl bg-[var(--h-green-soft)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={carPrimaryImage(car.images)}
                        alt={`${car.brand} ${car.model}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--h-ink)]">
                        {car.brand} {car.model}
                      </p>
                      <p className="mt-1 text-xs text-[var(--h-muted)]">
                        {car.year} · {car.status}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-[var(--h-muted)]">
                          {car.bookingsCount ?? 0} ta bron
                        </span>
                        <span className="whitespace-nowrap text-xs font-bold text-[#00863e]">
                          {formatMoney(car.dailyPrice)}/kun
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/profile/owner/moshinalarim"
              className="mt-5 flex items-center justify-center gap-2 rounded-full border border-[var(--h-line)] bg-[var(--h-green-soft)] py-3 text-sm font-semibold text-[#00863e] transition hover:opacity-90"
            >
              Mashinalarni ko&apos;rish
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--h-line)] pt-5 text-xs text-[var(--h-muted)]">
          <p>© 2026 RENTO. Barcha huquqlar himoyalangan.</p>
          <p className="flex items-center gap-1">
            <CheckCircle2 size={14} className="text-[#00863e]" />
            Ma’lumotlar API dan
          </p>
        </div>
      </div>
    </>
  );
}
