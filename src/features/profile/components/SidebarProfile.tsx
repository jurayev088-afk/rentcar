"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { renterSidebar } from "../config/renterSidebar";
import { ownerSidebar } from "../config/ownerSidebar";
import { useUser } from "@/src/constants/UseMeContext";
import { useCompanyPending } from "@/src/hooks/use-company-pending";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function SidebarProfile() {
  const pathname = usePathname();
  const { t } = useLocale();
  const { user, logOut } = useUser();
  const { onLockedNav } = useCompanyPending();
  const menu = user?.role === "RENTER" ? renterSidebar : ownerSidebar;

  const fullName = user?.fullName?.trim() || t("sidebar.profile");
  const initial = Array.from(fullName)[0]?.toLocaleUpperCase() || "U";
  const roleLabel =
    user?.role === "OWNER"
      ? t("sidebar.owner")
      : user?.role === "RENTER"
        ? t("sidebar.renter")
        : t("sidebar.profile");

  const isActive = (href: string) =>
    href === "/sevimlilar"
      ? pathname === href || pathname.startsWith(`${href}/`)
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="fixed top-[80px] bottom-0 left-0 z-20 hidden w-72 shrink-0 overflow-y-auto border-r border-[var(--h-line)] bg-[var(--h-nav)] p-4 backdrop-blur-xl lg:block">
      <div className="mb-5 rounded-2xl border border-[#dce8e0] bg-[linear-gradient(145deg,#0f2a1c,#165a36_55%,#00863e)] p-4 text-white shadow-[0_10px_24px_rgba(0,134,62,0.18)]">
        <div className="flex items-center gap-3">
          <span className="home-keep-white flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-lg font-bold text-[#00863e]">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-white">
              {fullName}
            </p>
            <p className="mt-1 text-[12px] font-semibold leading-none text-white">
              {roleLabel}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-1.5">
        {menu.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          const isLogout = item.titleKey === "sidebar.logout";
          const title = t(item.titleKey);

          if (isLogout) {
            return (
              <Link
                key={`${item.titleKey}-${item.href}`}
                href={item.href}
                onClick={() => logOut()}
                className="mt-2 flex items-center gap-3 rounded-2xl border border-transparent px-2! py-1.5! text-[15px] font-medium text-[#8b4b4b] transition hover:border-red-100 hover:bg-red-50 hover:text-red-600"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-500">
                  <Icon size={18} />
                </span>
                {title}
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onLockedNav(item.href)}
              className={`flex items-center gap-3 rounded-2xl px-2 py-1.5 text-[15px] font-medium transition ${
                active
                  ? "bg-[#eaf6ef] text-[#00863e] shadow-[inset_0_0_0_1px_rgba(0,134,62,0.12)]"
                  : "text-[var(--h-ink)] hover:bg-[var(--h-green-soft)] hover:text-[var(--h-green-text)]"
              }`}
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
                  active
                    ? "bg-[#00863e] text-white shadow-[0_6px_14px_rgba(0,134,62,0.25)]"
                    : "bg-[var(--h-green-soft)] text-[var(--h-ink)]"
                }`}
              >
                <Icon size={18} />
              </span>
              {title}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
