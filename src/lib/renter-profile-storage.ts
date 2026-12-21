import dayjs from "dayjs";

export type RenterBookingProfile = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  passportNumber?: string;
  passportImg?: string;
  birthDate?: string; // ISO
  pravaImg?: string;
};

function key(userId: string) {
  return `rento.renterBookingProfile.${userId}`;
}

export function loadRenterBookingProfile(
  userId: string,
): RenterBookingProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key(userId));
    if (!raw) return null;
    return JSON.parse(raw) as RenterBookingProfile;
  } catch {
    return null;
  }
}

export function saveRenterBookingProfile(
  userId: string,
  data: RenterBookingProfile,
) {
  if (typeof window === "undefined") return;
  const prev = loadRenterBookingProfile(userId) || {};
  const next = { ...prev, ...data };
  if (data.passportImg === "") delete next.passportImg;
  if (data.pravaImg === "") delete next.pravaImg;
  localStorage.setItem(key(userId), JSON.stringify(next));
}

export function birthDateToDayjs(iso?: string) {
  if (!iso) return undefined;
  const d = dayjs(iso);
  return d.isValid() ? d : undefined;
}
