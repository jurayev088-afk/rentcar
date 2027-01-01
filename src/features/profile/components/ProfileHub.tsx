"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  AlertTriangle,
  Bell,
  Bookmark,
  CalendarCheck,
  CarFront,
  ChevronRight,
  Headset,
  List,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useUser } from "@/src/constants/UseMeContext";
import { useCompanyBookings, useMyBookings } from "@/src/hooks/use-bookings";
import { useCompanyPending } from "@/src/hooks/use-company-pending";
import { useMyMurojaatlar } from "@/src/hooks/use-murojaatlar";
import { useNotifications } from "@/src/hooks/use-notifications";
import { useMyShikoyatlar } from "@/src/hooks/use-shikoyatlar";
import {
  bookingFingerprint,
  countHubUnseen,
  murojaatFingerprint,
  murojaatIsAttention,
  ownerBookingIsAttention,
  readHubSeen,
  renterBookingIsAttention,
  shikoyatFingerprint,
  shikoyatIsAttention,
} from "@/src/lib/hub-unseen";
import {
  EARNING_BOOKING_STATUSES,
  formatMoney,
  formatMoneyAmount,
  isInCalendarYear,
  monthBucketsFromBookings,
  toMoneyNumber,
} from "@/src/lib/format";
import { companyLogo, resolveMediaUrl } from "@/src/lib/media";
import CompanyPendingBanner from "./CompanyPendingBanner";
import YearSelect from "./YearSelect";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

type Variant = "renter" | "owner";

type MenuRow = {
  href: string;
  title: string;
  icon: typeof Bell;
  badge?: number;
};

function formatPhone(phone?: string) {
  const raw = (phone || "").trim();
  if (!raw) return "";
  if (raw.startsWith("+")) return raw;
  if (raw.startsWith("998")) return `+${raw}`;
  return raw;
}

function shortId(id?: string) {
  if (!id) return "—";
  const compact = id.replace(/[^a-zA-Z0-9]/g, "");
  return compact.slice(-5).toUpperCase();
}

function Row({
  href,
  title,
  icon: Icon,
  badge,
  onClick,
}: MenuRow & { onClick?: (event: MouseEvent) => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-h-[56px] items-center gap-3 px-4 py-3.5 active:bg-[var(--h-green-soft)]"
    >
      <Icon
        className="h-[22px] w-[22px] shrink-0 text-[var(--h-ink)]"
        strokeWidth={1.75}
      />
      <span className="min-w-0 flex-1 text-[16px] font-medium text-[var(--h-ink)]">
        {title}
      </span>
      {badge && badge > 0 ? (
        <span className="mr-1 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#00863e] px-1.5 py-0.5 text-[11px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
      <ChevronRight
        className="h-5 w-5 shrink-0 text-[#9aa59e]"
        strokeWidth={2}
      />
    </Link>
  );
}

export default function ProfileHub({
  variant,
  listingsCount = 0,
  savedCount = 0,
}: {
  variant: Variant;
  listingsCount?: number;
  savedCount?: number;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const { user, logOut } = useUser();
  const { pending: companyPending, onLockedNav } = useCompanyPending();
  const { data: notifications } = useNotifications(Boolean(user));
  const unreadCount = notifications?.unreadCount ?? 0;
  const [hubSeenReady, setHubSeenReady] = useState(false);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(() =>
    new Date().getMonth(),
  );
  useEffect(() => setHubSeenReady(true), []);
  const companyBookingsQuery = useCompanyBookings({
    enabled: variant === "owner",
  });
  const companyStatsQuery = useCompanyBookings({
    enabled: variant === "owner",
    includeHidden: true,
  });
  const myBookingsQuery = useMyBookings({ enabled: variant === "renter" });
  const myStatsQuery = useMyBookings({
    enabled: variant === "renter",
    includeHidden: true,
  });
  const shikoyatlarQuery = useMyShikoyatlar();
  const murojaatlarQuery = useMyMurojaatlar();

  const bookingsBadge = useMemo(() => {
    if (!hubSeenReady || !user?.id) return 0;
    if (variant === "owner") {
      const items = (companyBookingsQuery.data?.items ?? []).map((item) => ({
        id: item.id,
        fingerprint: bookingFingerprint(item.status),
      }));
      return countHubUnseen(
        items,
        readHubSeen(user.id, "company-bookings"),
        ownerBookingIsAttention,
      );
    }
    const items = (myBookingsQuery.data?.items ?? []).map((item) => ({
      id: item.id,
      fingerprint: bookingFingerprint(item.status),
    }));
    return countHubUnseen(
      items,
      readHubSeen(user.id, "my-bookings"),
      renterBookingIsAttention,
    );
  }, [
    variant,
    user?.id,
    hubSeenReady,
    companyBookingsQuery.data?.items,
    myBookingsQuery.data?.items,
  ]);

  const shikoyatBadge = useMemo(() => {
    if (!hubSeenReady || !user?.id) return 0;
    const items = (shikoyatlarQuery.data?.items ?? []).map((item) => ({
      id: item.id,
      fingerprint: shikoyatFingerprint(item),
    }));
    return countHubUnseen(
      items,
      readHubSeen(user.id, "shikoyatlar"),
      shikoyatIsAttention,
    );
  }, [hubSeenReady, user?.id, shikoyatlarQuery.data?.items]);

  const bookingItems =
    variant === "owner"
      ? (companyStatsQuery.data?.items ?? [])
      : (myStatsQuery.data?.items ?? []);

  const finance = useMemo(() => {
    const now = Date.now();
    const earnedItems = bookingItems.filter(
      (b) =>
        (EARNING_BOOKING_STATUSES as readonly string[]).includes(b.status) &&
        isInCalendarYear(b.startAt, year),
    );
    const earned = earnedItems.reduce(
      (sum, b) => sum + toMoneyNumber(b.totalAmount),
      0,
    );
    const active = bookingItems.filter(
      (b) =>
        ["CONFIRMED", "ACTIVE"].includes(b.status) &&
        new Date(b.endAt).getTime() >= now &&
        isInCalendarYear(b.startAt, year),
    ).length;
    const pendingCount = bookingItems.filter(
      (b) =>
        b.status === "PENDING_COMPANY" &&
        isInCalendarYear(b.createdAt || b.startAt, year),
    ).length;
    const chart = monthBucketsFromBookings(bookingItems, {
      calendarYear: year,
    });
    return {
      earned,
      active,
      pendingCount,
      bookingCount: earnedItems.length + pendingCount,
      chart,
      year,
    };
  }, [bookingItems, year]);

  const yordamBadge = useMemo(() => {
    if (!hubSeenReady || !user?.id) return 0;
    const items = (murojaatlarQuery.data?.items ?? []).map((item) => ({
      id: item.id,
      fingerprint: murojaatFingerprint(item),
    }));
    return countHubUnseen(
      items,
      readHubSeen(user.id, "murojaatlar"),
      murojaatIsAttention,
    );
  }, [hubSeenReady, user?.id, murojaatlarQuery.data?.items]);

  const base = variant === "owner" ? "/profile/owner" : "/profile/renter";
  const fullName = user?.fullName?.trim() || "Foydalanuvchi";
  const initial =
    Array.from(
      (variant === "owner" ? user?.companyName : fullName)?.trim() || fullName,
    )[0]?.toLocaleUpperCase() || "U";
  const avatar =
    (variant === "owner" ? companyLogo(user?.companyLogoUrl) : "") ||
    resolveMediaUrl(user?.avatarUrl);
  const roleLabel =
    variant === "owner" ? t("sidebar.owner") : t("sidebar.renter");
  const phone = formatPhone(user?.phone);
  const idLabel = shortId(user?.id);

  const stats =
    variant === "owner"
      ? [
          {
            href: `${base}/moshinalarim`,
            title: t("hub.cars"),
            value: listingsCount,
            icon: List,
          },
          {
            href: `${base}/bronlar`,
            title: t("hub.bookings"),
            value: savedCount,
            icon: Bookmark,
          },
          {
            href: `${base}/yordam-markazi`,
            title: t("hub.help"),
            value: null as number | null,
            icon: Phone,
          },
        ]
      : [
          {
            href: `${base}/bronlarim`,
            title: t("hub.myBookings"),
            value: listingsCount,
            icon: List,
          },
          {
            href: "/sevimlilar",
            title: t("hub.saved"),
            value: savedCount,
            icon: Bookmark,
          },
          {
            href: `${base}/yordam-markazi`,
            title: t("hub.help"),
            value: null as number | null,
            icon: Phone,
          },
        ];

  const group1: MenuRow[] = [
    {
      href: `${base}/xabarlar`,
      title: t("sidebar.messages"),
      icon: Bell,
      badge: unreadCount,
    },
    {
      href: `${base}/shikoyatlar`,
      title: t("sidebar.complaints"),
      icon: AlertTriangle,
      badge: shikoyatBadge,
    },
    {
      href: `${base}/yordam-markazi`,
      title: t("sidebar.help"),
      icon: Headset,
      badge: yordamBadge,
    },
  ];

  const group2: MenuRow[] = [
    {
      href: `${base}/malumotlar`,
      title: t("sidebar.personal"),
      icon: UserRound,
    },
  ];

  const group3: MenuRow[] =
    variant === "owner"
      ? [
          {
            href: `${base}/moshinalarim`,
            title: t("hub.cars"),
            icon: CarFront,
          },
          {
            href: `${base}/bronlar`,
            title: t("hub.bookings"),
            icon: CalendarCheck,
            badge: bookingsBadge,
          },
        ]
      : [
          {
            href: `${base}/bronlarim`,
            title: t("sidebar.myBookings"),
            icon: CalendarCheck,
            badge: bookingsBadge,
          },
        ];

  const onLogout = () => {
    logOut();
    router.push("/");
  };

  return (
    <div key="profile-hub-v2" className="mx-auto w-full max-w-[430px] pb-8">
      <h1 className="px-1 pb-4 text-[28px] font-bold tracking-tight text-[#1f2d25]">
        {t("page.profile")}
      </h1>

      {variant === "owner" && companyPending ? (
        <div className="mb-3">
          <CompanyPendingBanner />
        </div>
      ) : null}

      <section className="rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] px-4 py-4 shadow-[0_8px_24px_rgba(16,37,26,0.04)]">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt=""
                className="h-[62px] w-[62px] rounded-full object-cover ring-1 ring-[#d7e8dd]"
              />
            ) : (
              <span className="flex h-[62px] w-[62px] items-center justify-center rounded-full bg-[#eaf6ef] text-[26px] font-bold text-[#00863e]">
                {initial}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[20px] font-bold leading-tight text-[#1f2d25]">
                {fullName.split(" ")[0]}
              </p>
              <ShieldCheck className="h-4 w-4 shrink-0 fill-[#00863e] text-white" />
            </div>
            <p className="mt-1 text-[13px] font-medium text-[#6d7a73]">
              {roleLabel} · ID {idLabel}
            </p>
            {phone ? (
              <p className="mt-0.5 text-[13px] font-medium text-[#6d7a73]">
                {phone}
              </p>
            ) : null}
          </div>
          <Link
            href={`${base}/malumotlar`}
            aria-label="Ma’lumotlarni tahrirlash"
            className="mt-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6d7a73] hover:bg-[var(--h-green-soft)] hover:text-[#00863e]"
          >
            <Pencil className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              href={item.href}
              onClick={onLockedNav(item.href)}
              className="flex flex-col items-center rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] px-2 py-3.5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] active:bg-[var(--h-green-soft)]"
            >
              <span className="relative inline-flex h-9 w-9 items-center justify-center text-[#00863e]">
                <Icon className="h-[22px] w-[22px]" strokeWidth={1.7} />
              </span>
              {item.value !== null ? (
                <span className="mt-1 text-[18px] font-bold leading-none text-[#1f2d25]">
                  {item.value}
                </span>
              ) : (
                <span className="mt-1 h-[18px]" />
              )}
              <span className="mt-1.5 text-center text-[12px] font-medium leading-tight text-[#6d7a73]">
                {item.title}
              </span>
            </Link>
          );
        })}
      </div>

      {variant === "owner" ? (
        <Link
          href={`${base}/moshinalarim/qoshish`}
          onClick={onLockedNav(`${base}/moshinalarim/qoshish`)}
          className="mt-3 flex h-[54px] w-full items-center justify-center gap-2 rounded-[22px] bg-[#00863e] text-[16px] font-semibold text-white shadow-[0_10px_22px_rgba(0,134,62,0.28)] no-underline active:opacity-90"
        >
          <Plus className="h-5 w-5" strokeWidth={2.4} />
          {t("hub.addCar")}
        </Link>
      ) : null}

      <section className="mt-3 rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] px-4 py-4 shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-bold text-[#1f2d25]">
              {t("stats.title")}
            </h2>
            <p className="mt-0.5 text-[12px] font-medium text-[#6d7a73]">
              {t("stats.yearHint", { year: finance.year })}
            </p>
          </div>
          <YearSelect
            value={year}
            onChange={(next) => {
              setYear(next);
              setSelectedMonth(
                next === new Date().getFullYear() ? new Date().getMonth() : 0,
              );
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6d7a73]">
              {variant === "owner"
                ? t("stats.totalEarn")
                : t("stats.totalSpend")}
            </p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-[#1f2d25]">
              {`${formatMoneyAmount(finance.earned)} ${t("car.som")}`}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6d7a73]">
              {variant === "owner"
                ? t("stats.activeBookings")
                : t("stats.activeRentals")}
            </p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-[#1f2d25]">
              {finance.active}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6d7a73]">
              {t("stats.pending")}
            </p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-[#1f2d25]">
              {finance.pendingCount}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] px-3 py-3">
            <p className="text-[11px] font-medium text-[#6d7a73]">
              {variant === "owner" ? t("hub.cars") : t("hub.bookings")}
            </p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-[#1f2d25]">
              {variant === "owner" ? listingsCount : finance.bookingCount}
            </p>
          </div>
        </div>

        {(() => {
          const selected =
            finance.chart[selectedMonth] ??
            finance.chart[finance.chart.length - 1];
          return (
            <>
              <div className="mt-3 rounded-2xl border border-[#b9dfc6] bg-[#eaf6ef] px-3 py-2.5">
                <p className="m-0 text-[11px] font-bold uppercase tracking-wide text-[#00863e]">
                  {selected
                    ? t(`month.${selected.month}` as MessageKey)
                    : t("stats.tapMonth")}{" "}
                  {finance.year}
                </p>
                <div className="mt-1.5">
                  <p className="m-0 text-[10px] font-medium text-[#6d7a73]">
                    {variant === "owner"
                      ? t("stats.monthEarn")
                      : t("stats.yourSpend")}
                  </p>
                  <p className="m-0 text-[15px] font-extrabold text-[#1f2d25]">
                    {formatMoney(selected?.raw ?? 0)}
                  </p>
                </div>
                <p className="mt-1 mb-0 text-[11px] font-semibold text-[#6d7a73]">
                  {t("stats.monthBookings")}: {selected?.count ?? 0}
                </p>
              </div>

              <div className="mt-3 flex h-[100px] items-end justify-between gap-0.5">
                {finance.chart.map((item, index) => {
                  const active = index === selectedMonth;
                  return (
                    <button
                      key={`${item.month}-${index}`}
                      type="button"
                      onClick={() => setSelectedMonth(index)}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-md px-0"
                    >
                      <span
                        className={`w-full max-w-[14px] rounded-t-md ${
                          active ? "bg-[#006f35]" : "bg-[#00863e]/55"
                        }`}
                        style={{
                          height: `${item.amountPct || (active ? 10 : 6)}%`,
                        }}
                      />
                      <span
                        className={`text-[8px] font-semibold leading-none ${
                          active ? "text-[#00863e]" : "text-[#6d7a73]"
                        }`}
                      >
                        {t(`month.${item.month}` as MessageKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          );
        })()}
      </section>

      <section className="mt-3 overflow-hidden rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        {group3.map((row, i) => (
          <div key={`${row.title}-${row.href}`}>
            {i > 0 ? <div className="ml-12 h-px bg-[#eef2f0]" /> : null}
            <Row {...row} onClick={onLockedNav(row.href)} />
          </div>
        ))}
      </section>

      <section className="mt-3 overflow-hidden rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        {group1.map((row, i) => (
          <div key={row.href}>
            {i > 0 ? <div className="ml-12 h-px bg-[#eef2f0]" /> : null}
            <Row {...row} onClick={onLockedNav(row.href)} />
          </div>
        ))}
      </section>

      <section className="mt-3 overflow-hidden rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        {group2.map((row, i) => (
          <div key={row.href}>
            {i > 0 ? <div className="ml-12 h-px bg-[#eef2f0]" /> : null}
            <Row {...row} onClick={onLockedNav(row.href)} />
          </div>
        ))}
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="mt-3 flex h-[54px] w-full items-center justify-center rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] text-[16px] font-semibold text-red-600 shadow-[0_8px_24px_rgba(16,37,26,0.03)] active:bg-red-50"
      >
        {t("sidebar.logout")}
      </button>
    </div>
  );
}
