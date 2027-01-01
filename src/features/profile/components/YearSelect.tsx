"use client";

import { yearOptions } from "@/src/lib/format";

export default function YearSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (year: number) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label="Yil"
      className="h-9 shrink-0 rounded-xl border border-[var(--h-line)] bg-[var(--h-card)] px-2 text-sm font-semibold text-[var(--h-ink)] outline-none"
    >
      {yearOptions().map((y) => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </select>
  );
}
