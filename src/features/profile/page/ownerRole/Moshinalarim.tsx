
"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import CarsTable from "./components/CarsTable";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function Moshinalarim() {
  const router = useRouter();
  const { t } = useLocale();

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#e5e9e7] bg-white p-4 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:flex-row sm:items-center sm:justify-between sm:rounded-3xl sm:p-6">
        <div className="hidden min-w-0 lg:block">
          <p className="text-[10px] font-bold uppercase tracking-[1.4px] text-[#00863e] sm:text-[11px]">
            {t("own.kicker")}
          </p>

          <h1 className="mt-1 text-xl font-bold text-[#1f2d25] sm:text-2xl">
            {t("sidebar.myCars")}
          </h1>

          <p className="mt-1 text-xs leading-5 text-[#6d7a73] sm:text-sm">
            {t("own.carsHint")}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            router.push("/profile/owner/moshinalarim/qoshish")
          }
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#00863e] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_18px_rgba(0,134,62,0.18)] transition hover:bg-[#006f35] active:scale-[0.98] sm:w-auto sm:rounded-full"
        >
          <Plus size={18} />
          {t("page.addCar")}
        </button>
      </div>

      {/* Cars */}
      <div className="w-full min-w-0">
        <CarsTable />
      </div>
    </div>
  );
}
