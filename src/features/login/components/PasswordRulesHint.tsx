"use client";

import { Check, Circle } from "lucide-react";
import { passwordChecks } from "@/src/lib/password-rules";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function PasswordRulesHint({
  value,
  active = false,
}: {
  value: string;
  /** Input bosilganda yoki yozilganda holat ranglari chiqadi */
  active?: boolean;
}) {
  const { t } = useLocale();
  const checks = passwordChecks(value ?? "");
  const showColors = active || Boolean(value);

  const rows = [
    {
      id: "letter",
      ok: checks.letter,
      label: t("login.pwLetter", { n: checks.letters }),
    },
    {
      id: "digit",
      ok: checks.digit,
      label: t("login.pwDigit", { n: checks.digits }),
    },
    {
      id: "symbol",
      ok: checks.symbol,
      label: t("login.pwSymbol", { n: checks.symbols }),
    },
  ] as const;

  return (
    <div className="mt-1.5 space-y-1">
      <p className="m-0 text-[12px] font-medium text-[var(--h-muted)]">
        {t("login.passwordHard")}
      </p>
      <ul className="m-0 list-none space-y-1 p-0">
        {rows.map((row) => {
          const tone = !showColors
            ? "text-[var(--h-muted)]"
            : row.ok
              ? "text-[#00863e] bg-[#00863e]/10"
              : "text-[#c45c5c] bg-[#c45c5c]/10";
          return (
            <li
              key={row.id}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium ${tone}`}
            >
              {showColors && row.ok ? (
                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 opacity-70" strokeWidth={2} />
              )}
              {row.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
