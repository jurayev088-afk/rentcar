"use client";

import { Check, X } from "lucide-react";
import { passwordChecks } from "@/src/lib/password-rules";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function PasswordRulesHint({ value }: { value: string }) {
  const { t } = useLocale();
  const checks = passwordChecks(value ?? "");

  const rows = [
    { ok: checks.letter, label: t("login.pwLetter", { n: checks.letters }) },
    { ok: checks.digit, label: t("login.pwDigit", { n: checks.digits }) },
    { ok: checks.symbol, label: t("login.pwSymbol", { n: checks.symbols }) },
  ] as const;

  return (
    <div className="mt-1.5 space-y-1">
      <p className="m-0 text-[12px] font-semibold text-[var(--h-muted)]">
        {t("login.passwordHard")}
      </p>
      <ul className="m-0 list-none space-y-0.5 p-0">
        {rows.map((row) => (
          <li
            key={row.label}
            className={`flex items-center gap-1.5 text-[12px] font-semibold ${
              row.ok ? "text-[#00863e]" : "text-[#e11d48]"
            }`}
          >
            {row.ok ? (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
            ) : (
              <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
            )}
            {row.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
