"use client";

export default function CompanyPendingBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#f0d4a8] bg-[#fff8e8] ${
        compact ? "px-3 py-3" : "px-4 py-4"
      }`}
    >
      <p className="text-[13px] font-bold text-[#9a6b12]">
        Kompaniya hozir tekshiruvda
      </p>
      <p
        className={`mt-1 leading-5 text-[#8a6d2b] ${
          compact ? "text-[12px]" : "text-[13px]"
        }`}
      >
        Administrator tasdiqlagach mashina qo‘shasiz va kabinetdan bemalol
        foydalanasiz. Hozircha kuting.
      </p>
    </div>
  );
}
