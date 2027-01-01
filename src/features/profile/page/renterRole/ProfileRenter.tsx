"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarDays,
  CarFront,
  ChevronRight,
  Clock3,
  Heart,
  Search,
  TrendingUp,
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
import { UseWishlist } from "@/src/constants/UseWishlist";
import ProfileHub from "@/src/features/profile/components/ProfileHub";
import YearSelect from "@/src/features/profile/components/YearSelect";
import { useMyBookings } from "@/src/hooks/use-bookings";
import {
  bookingStatusLabel,
  EARNING_BOOKING_STATUSES,
  formatDateRange,
  formatDateShort,
  formatMoney,
  isInCalendarYear,
  monthBucketsFromBookings,
  toMoneyNumber,
} from "@/src/lib/format";
import { carPrimaryImage } from "@/src/lib/media";

export default function ProfileRenter() {
  const { user } = useUser();
  const firstName = user?.fullName?.trim()?.split(" ")[0] || "foydalanuvchi";
  const [year, setYear] = useState(() => new Date().getFullYear());
  const statsQuery = useMyBookings({ includeHidden: true });
  const listQuery = useMyBookings();
  const { wishlist } = UseWishlist();

  const statsBookings = statsQuery.data?.items ?? [];
  const listBookings = listQuery.data?.items ?? [];
  const favoritesCount = wishlist.length;

  const stats = useMemo(() => {
    const now = Date.now();
    const active = statsBookings.filter(
      (b) =>
        ["CONFIRMED", "ACTIVE"].includes(b.status) &&
        new Date(b.endAt).getTime() >= now &&
        isInCalendarYear(b.startAt, year),
    ).length;
    const pending = statsBookings.filter(
      (b) =>
        b.status === "PENDING_COMPANY" &&
        isInCalendarYear(b.createdAt || b.startAt, year),
    ).length;
    const confirmedInYear = statsBookings.filter(
      (b) =>
        (EARNING_BOOKING_STATUSES as readonly string[]).includes(b.status) &&
        isInCalendarYear(b.startAt, year),
    );
    const spent = confirmedInYear.reduce(
      (sum, b) => sum + toMoneyNumber(b.totalAmount),
      0,
    );

    return [
      {
        title: `Jami bronlar (${year})`,
        value: String(confirmedInYear.length + pending),
        description: `${year} yil — bronlaringiz`,
        icon: CalendarCheck,
        tone: "bg-[#eaf6ef] text-[#00863e]",
      },
      {
        title: "Faol ijaralar",
        value: String(active).padStart(2, "0"),
        description: `${year} yil — tasdiqlangan / faol`,
        icon: CarFront,
        tone: "bg-[#e7f3ff] text-[#1d6fb8]",
      },
      {
        title: "Kutilayotgan",
        value: String(pending).padStart(2, "0"),
        description: `${year} yil — tasdiq kutilmoqda`,
        icon: Clock3,
        tone: "bg-[#fff4e5] text-[#c47a10]",
      },
      {
        title: `Jami xarajat (${year})`,
        value: formatMoney(spent),
        description: `${year} yil — tasdiqlangan`,
        icon: Wallet,
        tone: "bg-[#f1eefc] text-[#6b4fd3]",
      },
    ];
  }, [statsBookings, year]);

  const activeBooking = useMemo(() => {
    const now = Date.now();
    const stillOpen = (endAt?: string) =>
      endAt ? new Date(endAt).getTime() >= now : false;
    return (
      statsBookings.find((b) => b.status === "ACTIVE" && stillOpen(b.endAt)) ||
      statsBookings.find((b) => b.status === "CONFIRMED" && stillOpen(b.endAt)) ||
      null
    );
  }, [statsBookings]);

  const recentBookings = listBookings.slice(0, 5);
  const expenses = useMemo(
    () =>
      monthBucketsFromBookings(statsBookings, {
        calendarYear: year,
      }),
    [statsBookings, year],
  );
  const yearSpend = expenses.reduce((s, m) => s + m.raw, 0);
  const loading = statsQuery.isLoading;

  return (
    <>
      <div className="lg:hidden">
        <ProfileHub
          variant="renter"
          listingsCount={statsBookings.length}
          savedCount={wishlist.length}
        />
      </div>

      <div className="hidden space-y-6 lg:block">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
              Ijarachi kabineti
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--h-ink)] sm:text-3xl">
              Xush kelibsiz, {firstName}!
            </h1>
            <p className="mt-2 text-sm text-[var(--h-muted)]">
              Ijaralaringiz va bronlaringiz — real ma’lumotlar.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/profile/renter/xabarlar"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--h-line)] bg-[var(--h-green-soft)] text-[var(--h-ink)] transition hover:border-[#b9dfc6] hover:text-[#00863e]"
              aria-label="Xabarlar"
            >
              <Bell size={18} />
            </Link>
            <Link
              href="/cars"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#00863e] px-5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(0,134,62,0.22)] transition hover:bg-[#006f35]"
            >
              <Search size={16} />
              Mashina qidirish
            </Link>
          </div>
        </div>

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
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl sm:h-12 sm:w-12 sm:rounded-2xl ${item.tone}`}
                  >
                    <Icon size={20} />
                  </div>
                </div>
                <h2 className="mt-3 text-xs font-semibold text-[var(--h-ink)] sm:mt-5 sm:text-sm">
                  {item.title}
                </h2>
                <p className="mt-1 text-lg font-bold leading-tight text-[var(--h-ink)] sm:text-2xl">
                  {item.value}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[var(--h-muted)] sm:mt-2 sm:text-xs">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="overflow-hidden rounded-3xl bg-[linear-gradient(145deg,#0f2a1c,#165a36_52%,#00863e)] p-5 text-white shadow-[0_14px_32px_rgba(0,134,62,0.2)] sm:p-6 xl:col-span-2">
            {activeBooking ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">
                      Hozirgi faol ijara
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-white">
                      {activeBooking.car
                        ? `${activeBooking.car.brand} ${activeBooking.car.model}`
                        : "Avtomobil"}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white px-3.5 py-2 text-xs font-extrabold text-[#006f35] shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-[#00863e]" />
                    {bookingStatusLabel(activeBooking.status)}
                  </span>
                </div>

                <div className="mt-5 overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={carPrimaryImage(activeBooking.car?.images)}
                    alt="Faol ijara"
                    className="h-52 w-full object-cover sm:h-64"
                  />
                </div>

                <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {activeBooking.car
                        ? `${activeBooking.car.brand} ${activeBooking.car.model}`
                        : "Avtomobil"}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-white">
                      {activeBooking.code || activeBooking.id.slice(0, 8)}
                      {activeBooking.company?.name
                        ? ` · ${activeBooking.company.name}`
                        : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">
                      {formatMoney(activeBooking.totalAmount)}
                    </p>
                    <p className="text-xs font-medium text-white">Jami summa</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
                  <div>
                    <p className="text-xs font-medium text-white">Olish sanasi</p>
                    <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-white">
                      <CalendarDays size={16} />
                      {formatDateShort(activeBooking.startAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-white">
                      Qaytarish sanasi
                    </p>
                    <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-white">
                      <CalendarDays size={16} />
                      {formatDateShort(activeBooking.endAt)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex min-h-[280px] flex-col items-start justify-center">
                <p className="text-sm font-medium text-white">Hozirgi faol ijara</p>
                <h2 className="mt-2 text-2xl font-bold text-white">
                  Hali faol bron yo‘q
                </h2>
                <p className="mt-2 max-w-md text-sm font-medium text-white">
                  Mashina bron qilib, kompaniya tasdiqlagach bu yerda ko‘rinadi.
                </p>
                <Link
                  href="/cars"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#00863e]"
                >
                  Mashina qidirish <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:p-6">
            <h2 className="text-lg font-bold text-[var(--h-ink)]">Tezkor amallar</h2>
            <p className="mt-1 text-sm text-[var(--h-muted)]">
              Kerakli bo‘limga tez o‘ting
            </p>

            <div className="mt-6 space-y-3">
              {[
                {
                  href: "/cars",
                  title: "Mashina qidirish",
                  desc: "Yangi avtomobil toping",
                  icon: Search,
                  tone: "bg-[#eaf6ef] text-[#00863e]",
                },
                {
                  href: "/profile/renter/bronlarim",
                  title: "Mening bronlarim",
                  desc: `${statsBookings.length} ta bron`,
                  icon: CalendarCheck,
                  tone: "bg-[#e7f3ff] text-[#1d6fb8]",
                },
                {
                  href: "/sevimlilar",
                  title: "Sevimlilar",
                  desc: `${favoritesCount} ta saqlangan`,
                  icon: Heart,
                  tone: "bg-red-50 text-red-500",
                },
              ].map(({ href, title, desc, icon: Icon, tone }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-4 rounded-2xl border border-[var(--h-line)] p-4 transition hover:border-[#b9dfc6] hover:bg-[var(--h-green-soft)]"
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon size={19} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[var(--h-ink)]">{title}</p>
                    <p className="mt-1 text-xs font-medium text-[var(--h-muted)]">
                      {desc}
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-[var(--h-muted)]" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:p-6 xl:col-span-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--h-ink)]">Oxirgi bronlar</h2>
                <p className="mt-1 text-sm text-[var(--h-muted)]">
                  Sizning so‘nggi bronlaringiz
                </p>
              </div>
              <Link
                href="/profile/renter/bronlarim"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#00863e] hover:text-[#006f35]"
              >
                Barchasi <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-6 space-y-3">
              {recentBookings.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[var(--h-line)] px-4 py-8 text-center text-sm text-[var(--h-muted)]">
                  Hozircha bronlar yo‘q
                </p>
              ) : (
                recentBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--h-line)] p-3 transition hover:border-[#d7e8dd] hover:bg-[var(--h-green-soft)] sm:flex-row sm:items-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={carPrimaryImage(booking.car?.images)}
                      alt={
                        booking.car
                          ? `${booking.car.brand} ${booking.car.model}`
                          : "Car"
                      }
                      className="h-20 w-full rounded-xl object-cover sm:w-28"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[var(--h-muted)]">
                        {booking.code || booking.id.slice(0, 8)}
                      </p>
                      <h3 className="mt-1 font-semibold text-[var(--h-ink)]">
                        {booking.car
                          ? `${booking.car.brand} ${booking.car.model}`
                          : "Avtomobil"}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[var(--h-muted)]">
                        <CalendarDays size={13} />
                        {formatDateRange(booking.startAt, booking.endAt)}
                      </p>
                    </div>
                    <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          booking.status === "CONFIRMED" ||
                          booking.status === "ACTIVE"
                            ? "bg-[#eaf6ef] text-[#00863e]"
                            : booking.status === "PENDING_COMPANY"
                              ? "bg-[#fff4e5] text-[#c47a10]"
                              : "bg-[#eef2f0] text-[#2f3a34]"
                        }`}
                      >
                        {bookingStatusLabel(booking.status)}
                      </span>
                      <p className="text-sm font-bold text-[var(--h-ink)]">
                        {formatMoney(booking.totalAmount)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--h-line)] bg-[var(--h-card)] p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[var(--h-ink)]">Xarajatlar</h2>
                <p className="mt-1 text-sm text-[var(--h-muted)]">
                  {year} yil — 12 oy
                </p>
              </div>
              <div className="rounded-xl bg-[#eaf6ef] p-2 text-[#00863e]">
                <TrendingUp size={20} />
              </div>
            </div>

            <div className="mt-7">
              <p className="text-sm text-[var(--h-muted)]">
                {year} yil xarajatlari
              </p>
              <h3 className="mt-1 text-2xl font-bold text-[var(--h-ink)]">
                {formatMoney(yearSpend)}
              </h3>
            </div>

            <div className="mt-4 h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={expenses}>
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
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
                  />
                  <Tooltip
                    formatter={(_value, _name, item) => {
                      const raw = (item?.payload as { raw?: number } | undefined)
                        ?.raw;
                      return [formatMoney(raw ?? 0), "Xarajat"];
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
                    fill="url(#spendGradient)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
