/** Nest / axios xato matnini o‘qiladigan qilib olish */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Xatolik yuz berdi",
): string {
  const err = error as {
    response?: { data?: { message?: string | string[]; error?: string } };
    message?: string;
  };
  const raw = err?.response?.data?.message ?? err?.message;
  if (Array.isArray(raw)) {
    return raw.filter(Boolean).join(", ") || fallback;
  }
  if (typeof raw === "string" && raw.trim()) {
    if (
      /Transaction (API error|not found|already closed)|expired transaction|Prisma|Invalid `.*` invocation/i.test(
        raw,
      )
    ) {
      return fallback || "Hozircha amalni bajarib bo‘lmadi. Qayta urinib ko‘ring.";
    }
    return raw;
  }
  return fallback;
}
