const STORAGE_KEY = "rento.hubSeen.v1";

export type HubSeenKind =
  | "company-bookings"
  | "my-bookings"
  | "shikoyatlar"
  | "murojaatlar";

type SeenStore = Record<string, Record<string, string>>;

function storageKey(userId: string, kind: HubSeenKind) {
  return `${userId}:${kind}`;
}

function readStore(): SeenStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SeenStore;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readHubSeen(
  userId: string,
  kind: HubSeenKind,
): Record<string, string> | null {
  const store = readStore();
  const key = storageKey(userId, kind);
  if (!(key in store)) return null;
  return store[key] ?? {};
}

export function writeHubSeen(
  userId: string,
  kind: HubSeenKind,
  items: { id: string; fingerprint: string }[],
) {
  if (typeof window === "undefined" || !userId) return;
  const store = readStore();
  store[storageKey(userId, kind)] = Object.fromEntries(
    items.map((item) => [item.id, item.fingerprint]),
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* ignore quota */
  }
}

export function countHubUnseen(
  items: { id: string; fingerprint: string }[],
  seen: Record<string, string> | null,
  isAttention: (fingerprint: string) => boolean,
) {
  if (items.length === 0) return 0;
  if (!seen) {
    return items.filter((item) => isAttention(item.fingerprint)).length;
  }
  return items.filter((item) => seen[item.id] !== item.fingerprint).length;
}

export function bookingFingerprint(status?: string | null) {
  return (status || "").trim() || "UNKNOWN";
}

export function ownerBookingIsAttention(fingerprint: string) {
  return fingerprint === "PENDING_COMPANY";
}

export function renterBookingIsAttention(fingerprint: string) {
  return (
    fingerprint === "CONFIRMED" ||
    fingerprint === "REJECTED" ||
    fingerprint === "ACTIVE" ||
    fingerprint === "COMPLETED"
  );
}

export function shikoyatFingerprint(item: {
  status?: string | null;
  adminReply?: string | null;
}) {
  return `${item.status || "NEW"}:${item.adminReply?.trim() || ""}`;
}

export function murojaatFingerprint(item: {
  status?: string | null;
  messages?: { id?: string }[] | null;
}) {
  return `${item.status || "NEW"}:${item.messages?.length ?? 0}`;
}

export function shikoyatIsAttention(fingerprint: string) {
  const [status, reply] = fingerprint.split(":");
  return status !== "NEW" || Boolean(reply);
}

export function murojaatIsAttention(fingerprint: string) {
  const [status] = fingerprint.split(":");
  return status !== "NEW";
}
