const MONTHS_UZ = [
  "Yan",
  "Fev",
  "Mar",
  "Apr",
  "May",
  "Iyun",
  "Iyul",
  "Avg",
  "Sen",
  "Okt",
  "Noy",
  "Dek",
];

/** Prisma Decimal / string / number → finite number (narx, reyting, …) */
export function toMoneyNumber(value: unknown, fallback = 0): number {
  if (value == null || value === "") return fallback;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === "string") {
    const n = Number(value.replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : fallback;
  }
  if (typeof value === "object") {
    const v = value as {
      toNumber?: () => number;
      toString?: () => string;
      s?: number;
      d?: number[];
    };
    if (typeof v.toNumber === "function") {
      const n = v.toNumber();
      return Number.isFinite(n) ? n : fallback;
    }
    if (typeof v.toString === "function") {
      const raw = v.toString();
      if (raw && raw !== "[object Object]") {
        const n = Number(raw);
        if (Number.isFinite(n)) return n;
      }
    }
    // JSON’ga aylanib qolgan Decimal.js: { s, e, d }
    if (Array.isArray(v.d) && v.d.length > 0) {
      const digits = v.d.map(String).join("");
      const exp =
        typeof (v as { e?: unknown }).e === "number"
          ? ((v as { e: number }).e - digits.length + 1)
          : 0;
      const n = Number(`${v.s === -1 ? "-" : ""}${digits}e${exp}`);
      return Number.isFinite(n) ? n : fallback;
    }
  }
  return fallback;
}

/**
 * To‘liq summa (tiyin bilan), so‘msiz — 8321000.5 → 8 321 000,50
 * SSR/client bir xil (Intl locale hydration mismatch yo‘q).
 */
export function formatMoneyAmount(value?: number | string | null) {
  const n = toMoneyNumber(value, 0);
  const neg = n < 0;
  const abs = Math.abs(n);
  const hasTiyin = Math.abs(abs % 1) >= 0.005;
  const fixed = hasTiyin ? abs.toFixed(2) : String(Math.round(abs));
  const [intPart, frac] = fixed.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const body = frac != null ? `${grouped},${frac}` : grouped;
  return neg ? `-${body}` : body;
}

/** To‘liq summa + so‘m (mln qisqartmasiz) */
export function formatMoney(value?: number | string | null) {
  return `${formatMoneyAmount(value)} so‘m`;
}

export function formatDateShort(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

export function formatDateRange(start?: string | null, end?: string | null) {
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

export function formatDateTimeShort(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  const date = `${String(d.getDate()).padStart(2, "0")}.${String(
    d.getMonth() + 1,
  ).padStart(2, "0")}.${d.getFullYear()}`;
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
  return `${date} ${time}`;
}

const MONTHS_FULL: Record<string, string[]> = {
  uz: [
    "yanvar",
    "fevral",
    "mart",
    "aprel",
    "may",
    "iyun",
    "iyul",
    "avgust",
    "sentabr",
    "oktabr",
    "noyabr",
    "dekabr",
  ],
  "uz-cyrl": [
    "январ",
    "феврал",
    "март",
    "апрел",
    "май",
    "июн",
    "июл",
    "август",
    "сентябр",
    "октябр",
    "ноябр",
    "декабр",
  ],
  ru: [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ],
};

function formatRentalStamp(value: string, locale?: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const months = MONTHS_FULL[locale || "uz"] || MONTHS_FULL.uz;
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes(),
  ).padStart(2, "0")}`;
  return `${d.getDate()}-${months[d.getMonth()]} ${time}`;
}

/** 25-dekabr 22:00 dan 26-dekabr 22:00 gacha (yilsiz) */
export function formatRentalPeriod(
  start?: string | null,
  end?: string | null,
  locale?: string,
) {
  if (!start || !end) return "";
  const from = formatRentalStamp(start, locale);
  const to = formatRentalStamp(end, locale);
  if (!from || !to) return "";
  if (locale === "ru") return `с ${from} до ${to}`;
  if (locale === "uz-cyrl") return `${from} дан ${to} гача`;
  return `${from} dan ${to} gacha`;
}

/** PENDING_COMPANY bron — ijaradagi muddat o‘rniga */
export const COMPANY_CONFIRM_WAIT_LABEL =
  "Bu mashinani bron qilgan kompaniya tasdiqlashni kutyapti.";

export function bookingStatusLabel(status?: string) {
  switch (status) {
    case "PENDING_COMPANY":
      return "Kutilmoqda";
    case "CONFIRMED":
      return "Tasdiqlangan";
    case "ACTIVE":
      return "Faol";
    case "COMPLETED":
      return "Yakunlangan";
    case "CANCELLED":
      return "Bekor qilingan";
    case "REJECTED":
      return "Rad etilgan";
    default:
      return status || "-";
  }
}

export function yearOptions(from = 2026): number[] {
  const now = new Date().getFullYear();
  const years: number[] = [];
  for (let y = from; y <= Math.max(from, now); y += 1) years.push(y);
  return years;
}

export function isInCalendarYear(
  dateRaw: string | undefined,
  year: number,
): boolean {
  if (!dateRaw) return false;
  const d = new Date(dateRaw);
  return !Number.isNaN(d.getTime()) && d.getFullYear() === year;
}

export function bookingTouchesYear(
  item: { startAt?: string; createdAt?: string; endAt?: string },
  year: number,
): boolean {
  return (
    isInCalendarYear(item.startAt, year) ||
    isInCalendarYear(item.endAt, year) ||
    isInCalendarYear(item.createdAt, year)
  );
}

/** Daromad / xarajat — faqat tasdiqlangan bronlar */
export const EARNING_BOOKING_STATUSES = [
  "CONFIRMED",
  "ACTIVE",
  "COMPLETED",
] as const;

export function monthBucketsFromBookings(
  items: {
    startAt?: string;
    endAt?: string;
    createdAt?: string;
    totalAmount?: number | string;
    status?: string;
  }[],
  options?: {
    /** Oxirgi N oy (yil chegarasidan o‘tadi). Default: 6 */
    months?: number;
    /** Berilsa Yan–Dek shu yil (12 oy). `months` e’tiborsiz. */
    calendarYear?: number;
    /** Default: CONFIRMED / ACTIVE / COMPLETED */
    statuses?: readonly string[];
  },
) {
  const statuses = new Set(
    options?.statuses ?? EARNING_BOOKING_STATUSES,
  );
  const now = new Date();
  const year = options?.calendarYear;

  const buckets = year
    ? Array.from({ length: 12 }, (_, monthIndex) => ({
        key: `${year}-${monthIndex}`,
        month: MONTHS_UZ[monthIndex],
        monthIndex,
        year,
        raw: 0,
        count: 0,
      }))
    : (() => {
        const monthsCount = Math.max(1, options?.months ?? 6);
        return Array.from({ length: monthsCount }, (_, i) => {
          const offset = monthsCount - 1 - i;
          const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
          return {
            key: `${d.getFullYear()}-${d.getMonth()}`,
            month: MONTHS_UZ[d.getMonth()],
            monthIndex: d.getMonth(),
            year: d.getFullYear(),
            raw: 0,
            count: 0,
          };
        });
      })();
  const byKey = new Map(buckets.map((b) => [b.key, b]));

  for (const item of items) {
    if (!item.status || !statuses.has(item.status)) continue;
    const dateRaw = item.startAt || item.createdAt;
    if (!dateRaw) continue;
    const dStart = new Date(dateRaw);
    if (Number.isNaN(dStart.getTime())) continue;
    let d = dStart;
    if (year != null && dStart.getFullYear() !== year && item.endAt) {
      const dEnd = new Date(item.endAt);
      if (!Number.isNaN(dEnd.getTime()) && dEnd.getFullYear() === year) {
        d = dEnd;
      }
    }
    const bucket = byKey.get(`${d.getFullYear()}-${d.getMonth()}`);
    if (!bucket) continue;
    bucket.raw += toMoneyNumber(item.totalAmount);
    bucket.count += 1;
  }

  const max = Math.max(...buckets.map((b) => b.raw), 1);
  return buckets.map((b) => ({
    month: b.month,
    monthIndex: b.monthIndex,
    year: b.year,
    income: Number((b.raw / 1_000_000).toFixed(2)),
    amountPct:
      b.raw <= 0 ? 0 : Math.max(16, Math.round((b.raw / max) * 100)),
    raw: b.raw,
    count: b.count,
  }));
}

export function chartFromYearOylar(
  oylar?: Array<{ nomi: string; daromad: number; soni?: number }>,
  year?: number,
) {
  const byIndex = MONTHS_UZ.map((nomi, i) => {
    const row = oylar?.[i];
    const byName = oylar?.find((m) => m.nomi === nomi);
    const src = row?.nomi === nomi ? row : byName;
    return {
      nomi,
      daromad: Number(src?.daromad ?? 0),
      soni: Number(src?.soni ?? 0),
    };
  });
  const max = Math.max(...byIndex.map((m) => m.daromad), 1);
  return byIndex.map((m, i) => {
    const raw = m.daromad;
    return {
      month: m.nomi,
      monthIndex: i,
      year: year ?? 0,
      income: Number((raw / 1_000_000).toFixed(2)),
      amountPct: raw <= 0 ? 0 : Math.max(16, Math.round((raw / max) * 100)),
      raw,
      count: m.soni,
    };
  });
}

/** Kunlik km limiti. Bo‘sh/0 = limitsiz */
export function formatDailyKmLimit(
  limit?: number | null,
  emptyLabel = "Limitsiz",
) {
  const n = Number(limit);
  if (!Number.isFinite(n) || n <= 0) return emptyLabel;
  return `${Math.round(n)} km`;
}

/** Garov. Bo‘sh/0 = garovsiz */
export function formatDeposit(
  value?: number | string | null,
  emptyLabel = "Garovsiz",
  somLabel = "so‘m",
) {
  const n = toMoneyNumber(value, 0);
  if (!Number.isFinite(n) || n <= 0) return emptyLabel;
  return `${formatMoneyAmount(n)} ${somLabel}`;
}
