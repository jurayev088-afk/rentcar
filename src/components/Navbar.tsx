"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";

import NavbarSearch from "./NavbarSearch";
import RentoLogo from "./RentoLogo";

import {
  CarOutlined,
  CloseOutlined,
  HeartFilled,
  HomeOutlined,
  InfoCircleOutlined,
  MenuOutlined,
  PlusOutlined,
  RightOutlined,
  UserOutlined,
} from "@ant-design/icons";

import { ArrowRight, Bell, Heart, HeartIcon, Moon, Sun } from "lucide-react";
import { useHomeTheme } from "../features/home/HomeTheme";
import { App } from "antd";

import { useUser } from "../constants/UseMeContext";
import { useCompanyPending } from "../hooks/use-company-pending";
import { UseWishlist } from "../constants/UseWishlist";
import { useNotifications } from "../hooks/use-notifications";
import BookingAuthDialog from "../features/mashinalar/components/BookingAuthDialog";
import MobileBottomNav from "./MobileBottomNav";
import LanguageSwitcher from "./LanguageSwitcher";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/dictionaries";

const navLinks: { href: string; labelKey: MessageKey; icon: typeof HomeOutlined }[] = [
  { href: "/", labelKey: "nav.home", icon: HomeOutlined },
  { href: "/cars", labelKey: "nav.cars", icon: CarOutlined },
  { href: "/about", labelKey: "nav.about", icon: InfoCircleOutlined },
];

export default function Navbar({ home = false }: { home?: boolean }) {
  const { message } = App.useApp();
  const { theme, toggle: toggleTheme } = useHomeTheme();
  const dark = theme === "dark";
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bookingPrompt, setBookingPrompt] = useState(false);

  const { t } = useLocale();
  const { user, loading } = useUser();
  const { pending: companyPending, warnPending } = useCompanyPending();
  const { data: notifications } = useNotifications(Boolean(user));
  const { wishlist } = UseWishlist();
  const unreadCount = notifications?.unreadCount ?? 0;
  const hasUnread = Boolean(user) && unreadCount > 0;
  const likesCount = wishlist.length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const el = menuRef.current;
    if (!el || mobileOpen) return;
    const apply = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0 && h < 200) {
        document.documentElement.style.setProperty("--rento-nav-h", `${h}px`);
      }
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mobileOpen, scrolled, dark]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (page: string) =>
    page === "/"
      ? pathname === "/"
      : pathname === page || pathname.startsWith(`${page}/`);

  const profilePath =
    user?.role === "OWNER" || user?.role === "ADMIN"
      ? "/profile/owner/profile"
      : "/profile/renter/profile";

  const xabarlarPath =
    user?.role === "OWNER" || user?.role === "ADMIN"
      ? "/profile/owner/xabarlar"
      : "/profile/renter/xabarlar";

  const closeMobile = () => setMobileOpen(false);

  const fullName = user?.fullName?.trim();
  const initial = fullName ? Array.from(fullName)[0].toLocaleUpperCase() : null;
  const accountLabel = loading
    ? t("nav.loading")
    : user
      ? fullName || t("nav.cabinet")
      : t("nav.register");
  const accountSubLabel = loading
    ? t("nav.wait")
    : user
      ? t("nav.cabinet")
      : t("nav.account");

  const onBookingClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (user) return;
    event.preventDefault();
    if (!loading) setBookingPrompt(true);
  };

  return (
    <>
      <nav
        ref={menuRef}
        className={`sticky top-0 z-[80] w-full transition-all duration-300 ${
          mobileOpen
            ? dark
              ? "h-[100dvh] overflow-y-auto bg-[var(--h-bg)]"
              : "h-[100dvh] overflow-y-auto bg-white"
            : dark
              ? scrolled
                ? "border-b border-[var(--h-line)] bg-[var(--h-bg)]/95 shadow-[0_8px_28px_rgba(0,0,0,0.28)] backdrop-blur-xl"
                : "border-b border-transparent bg-[var(--h-bg)]/80 backdrop-blur-md"
              : scrolled || !home
                ? "border-b border-[#e6ebe8] bg-white/95 shadow-[0_8px_28px_rgba(16,37,26,0.07)] backdrop-blur-xl"
                : "border-b border-transparent bg-white/70 backdrop-blur-md"
        }`}
        aria-label={t("nav.main")}
      >
        <div className="mx-auto flex min-h-[56px] w-full max-w-[1440px] items-center gap-3 px-4 sm:min-h-[68px] sm:px-5 lg:min-h-[80px] lg:gap-5 lg:px-8">
          <Link
            href="/"
            onClick={closeMobile}
            className="flex shrink-0 items-center transition-opacity hover:opacity-90"
          >
            <RentoLogo
              background={dark ? "dark" : "light"}
              className="w-[112px] sm:w-[128px] lg:w-[148px]"
            />
          </Link>

          <div className="hidden items-center gap-1 xl:flex">
            {navLinks.map(({ href, labelKey }) => {
              const active = isActive(href);

              return (
                <Link
                  href={href}
                  key={href}
                  className={`relative rounded-full px-4 py-2 text-[13px] font-semibold transition-all ${
                    active
                      ? dark
                        ? "bg-[#163226] text-[#3dcf7a]"
                        : "bg-[#eaf6ef] text-[#00863e]"
                      : dark
                        ? "text-[#c5d4cc] hover:bg-[#163226]/70 hover:text-[#3dcf7a]"
                        : "text-[#3a463f] hover:bg-[#f3f6f4] hover:text-[#00863e]"
                  }`}
                >
                  {t(labelKey)}
                  {active && (
                    <span className="absolute inset-x-4 -bottom-[1px] hidden h-0.5 rounded-full bg-[#00863e] xl:block" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="mx-auto hidden min-w-0 max-w-[280px] flex-1 lg:block">
            <NavbarSearch />
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
            {/* Desktop-only actions — mobileda pastki tab bar ishlatiladi */}
            <Link
              href="/sevimlilar"
              aria-label={
                likesCount > 0
                  ? t("nav.favoritesCount", { n: likesCount })
                  : t("nav.favorites")
              }
              title={t("nav.favorites")}
              className={`relative hidden h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 lg:inline-flex ${
                isActive("/sevimlilar")
                  ? dark
                    ? "border-[#00863e]/40 bg-[#163226] text-[#3dcf7a] shadow-[0_4px_12px_rgba(0,134,62,0.2)]"
                    : "border-[#00863e]/20 bg-[#eaf6ef] text-[#00863e] shadow-[0_4px_12px_rgba(0,134,62,0.12)]"
                  : dark
                    ? "border-[#2a3a32] bg-[#151e19] text-[#c5d4cc] hover:border-[#00863e]/40 hover:bg-[#163226] hover:text-[#3dcf7a]"
                    : "border-[#e5e9e7] bg-white text-[#4a5650] hover:border-[#00863e]/30 hover:bg-[#eaf6ef] hover:text-[#00863e]"
              }`}
            >
              <HeartIcon className="h-5 w-5" />

              {likesCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#00863e] px-1 text-[10px] font-bold leading-none text-white shadow-sm">
                  {likesCount > 99 ? "99+" : likesCount}
                </span>
              )}
            </Link>

            <Link
              href={user ? xabarlarPath : "/register?role=USER"}
              aria-label={
                hasUnread
                  ? t("nav.unread", { n: unreadCount })
                  : t("nav.notifications")
              }
              title={t("nav.notifications")}
              className={`relative hidden h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 lg:inline-flex ${
                isActive("/profile/renter/xabarlar") ||
                isActive("/profile/owner/xabarlar")
                  ? dark
                    ? "border-[#00863e]/40 bg-[#163226] text-[#3dcf7a]"
                    : "border-[#b9dfc6] bg-[#eaf6ef] text-[#00863e]"
                  : dark
                    ? "border-[#2a3a32] bg-[#151e19] text-[#c5d4cc] hover:border-[#00863e]/40 hover:bg-[#163226] hover:text-[#3dcf7a]"
                    : "border-[#e5e9e7] bg-white text-[#4a5650] hover:border-[#b9dfc6] hover:bg-[#f6faf7] hover:text-[#00863e]"
              }`}
            >
              <Bell className="h-[18px] w-[18px]" />
              {hasUnread && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#e11d48]" />
              )}
            </Link>

            <Link
              href={
                user
                  ? profilePath
                  : "/register?role=USER&next=%2Fprofile%2Frenter%2Fprofile"
              }
              aria-label={
                fullName
                  ? t("nav.cabinetNamed", { name: fullName })
                  : t("nav.signUp")
              }
              className={`group hidden h-11 max-w-[180px] items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 transition-all lg:flex ${
                dark
                  ? "border-[#2a3a32] bg-[#151e19] hover:border-[#00863e]/40 hover:bg-[#163226]"
                  : "border-[#e5e9e7] bg-white hover:border-[#b9dfc6] hover:bg-[#f6faf7]"
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00863e] text-[13px] font-bold text-white shadow-[0_3px_8px_rgba(0,134,62,0.25)]">
                {initial ?? <UserOutlined />}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span
                  className={`block truncate text-[12px] font-bold leading-tight ${dark ? "text-[#e8eeea]" : "text-[#1f2d25]"}`}
                >
                  {accountLabel}
                </span>
                <span className="block text-[10px] font-semibold leading-tight text-[#00863e]">
                  {accountSubLabel}
                </span>
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? t("nav.themeLight") : t("nav.themeDark")}
              title={dark ? t("nav.themeLight") : t("nav.themeDark")}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all sm:h-11 sm:w-11 ${
                dark
                  ? "border-[#2a3a32] bg-[#151e19] text-[#3dcf7a] hover:border-[#00863e]/40 hover:bg-[#163226]"
                  : "border-[#e5e9e7] bg-white text-[#00863e] hover:border-[#b9dfc6] hover:bg-[#eaf6ef]"
              }`}
            >
              {dark ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={2.1} />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              )}
            </button>

            <LanguageSwitcher dark={dark} />

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-all xl:hidden ${
                mobileOpen
                  ? dark
                    ? "bg-[#163226] text-[#3dcf7a]"
                    : "bg-[#eaf6ef] text-[#00863e]"
                  : dark
                    ? "bg-transparent text-[#e8eeea] hover:bg-[#163226]"
                    : "bg-transparent text-[#1a1a1a] hover:bg-[#f3f6f4]"
              }`}
              aria-label={mobileOpen ? t("nav.closeMenu") : t("nav.openMenu")}
              aria-expanded={mobileOpen}
              aria-controls="rent-mobile-menu"
            >
              {mobileOpen ? (
                <CloseOutlined className="text-[18px]" />
              ) : (
                <MenuOutlined className="text-[18px]" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="rent-mobile-menu"
            className={`absolute inset-x-0 top-[56px] z-50 min-h-[calc(100dvh-56px)] border-t px-3 py-4 sm:top-[68px] sm:min-h-[calc(100dvh-68px)] sm:px-5 sm:py-4 xl:hidden ${
              dark
                ? "border-[var(--h-line)] bg-[var(--h-bg)] shadow-[0_14px_32px_rgba(0,0,0,0.4)]"
                : "border-[#e9eeeb] bg-white shadow-[0_14px_32px_rgba(16,37,26,0.12)]"
            }`}
          >
            <div className="mb-2 lg:hidden">
              <NavbarSearch className="!gap-2 !px-3 !py-1.5" />
            </div>
            <div className="mb-3 flex items-center justify-between rounded-xl border border-[var(--h-line)] bg-[var(--h-card)] px-3 py-2">
              <span
                className={`text-[13px] font-semibold ${
                  dark ? "text-[#d5e0da]" : "text-[#29362f]"
                }`}
              >
                {t("nav.language")}
              </span>
              <LanguageSwitcher dark={dark} />
            </div>

            <div className="grid gap-0.5">
              {navLinks.map(({ href, labelKey, icon: Icon }) => {
                const active = isActive(href);

                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMobile}
                    className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition ${
                      active
                        ? dark
                          ? "bg-[#163226] text-[#3dcf7a]"
                          : "bg-[#eaf6ef] text-[#00863e]"
                        : dark
                          ? "text-[#d5e0da] hover:bg-[#163226] hover:text-[#3dcf7a]"
                          : "text-[#29362f] hover:bg-[#f3f6f4] hover:text-[#00863e]"
                    }`}
                  >
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                        active
                          ? "bg-[#00863e] text-white"
                          : dark
                            ? "bg-[#163226] text-[#9aa89f]"
                            : "bg-[#f0f3f1] text-[#4f5c55]"
                      }`}
                    >
                      <Icon className="text-[14px]" />
                    </span>
                    {t(labelKey)}
                  </Link>
                );
              })}

              <Link
                href="/sevimlilar"
                onClick={closeMobile}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition ${
                  isActive("/sevimlilar")
                    ? dark
                      ? "bg-[#163226] text-[#3dcf7a]"
                      : "bg-[#eaf6ef] text-[#00863e]"
                    : dark
                      ? "text-[#d5e0da] hover:bg-[#163226] hover:text-[#3dcf7a]"
                      : "text-[#29362f] hover:bg-[#f3f6f4] hover:text-[#00863e]"
                }`}
              >
                <span
                  className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    isActive("/sevimlilar")
                      ? "bg-[#00863e] text-white"
                      : dark
                        ? "bg-[#163226] text-[#9aa89f]"
                        : "bg-[#f0f3f1] text-[#4f5c55]"
                  }`}
                >
                  <HeartIcon className={`h-3.5 w-3.5 `} />
                  {likesCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#00863e] px-1 text-[9px] font-bold leading-none text-white shadow-sm">
                      {likesCount > 99 ? "99+" : likesCount}
                    </span>
                  )}
                </span>
                <span className="flex-1">{t("nav.favorites")}</span>
              </Link>

              <Link
                href={user ? xabarlarPath : "/register?role=USER"}
                onClick={closeMobile}
                className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition ${
                  isActive("/profile/renter/xabarlar") ||
                  isActive("/profile/owner/xabarlar")
                    ? dark
                      ? "bg-[#163226] text-[#3dcf7a]"
                      : "bg-[#eaf6ef] text-[#00863e]"
                    : dark
                      ? "text-[#d5e0da] hover:bg-[#163226] hover:text-[#3dcf7a]"
                      : "text-[#29362f] hover:bg-[#f3f6f4] hover:text-[#00863e]"
                }`}
              >
                <span
                  className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    isActive("/profile/renter/xabarlar") ||
                    isActive("/profile/owner/xabarlar")
                      ? "bg-[#00863e] text-white"
                      : dark
                        ? "bg-[#163226] text-[#9aa89f]"
                        : "bg-[#f0f3f1] text-[#4f5c55]"
                  }`}
                >
                  <Bell className="h-3.5 w-3.5" />
                  {hasUnread && (
                    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full border border-white bg-[#e11d48]" />
                  )}
                </span>
                <span className="flex-1">{t("nav.notifications")}</span>
                {hasUnread && (
                  <span className="text-[11px] font-bold text-[#e11d48]">
                    {unreadCount}
                  </span>
                )}
              </Link>
            </div>

            <div className="my-2 h-px bg-[#edf0ee]" />

            <p className="mb-1 px-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#87938b]">
              {t("nav.rental")}
            </p>

            <div className="flex flex-col gap-2">
              <Link
                href="/cars"
                onClick={closeMobile}
                className={`group flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-all ${
                  dark
                    ? "border-[#2a3a32] bg-[#151e19] hover:border-[#00863e]/50 hover:bg-[#163226]"
                    : "border-[#c6e5d1] bg-[#eff8f2] hover:border-[#00863e] hover:bg-[#e4f4e9]"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#00863e] text-white">
                  <CarOutlined className="text-[14px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold leading-tight text-[#173c27]">
                    {t("nav.findCar")}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-[#668071]">
                    {t("nav.findCarHint")}
                  </span>
                </span>
                <RightOutlined className="text-[10px] text-[#00863e] transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href={
                  user?.role === "OWNER"
                    ? "/profile/owner/moshinalarim/qoshish"
                    : "/register?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish"
                }
                onClick={(event) => {
                  if (user?.role === "OWNER") {
                    if (companyPending) {
                      event.preventDefault();
                      warnPending();
                    }
                    closeMobile();
                    return;
                  }
                  event.preventDefault();
                  closeMobile();
                  if (user?.role === "RENTER") {
                    message.warning(t("nav.needCompany"));
                    return;
                  }
                  router.push(
                    "/register?role=COMPANY&next=%2Fprofile%2Fowner%2Fmoshinalarim%2Fqoshish",
                  );
                }}
                className={`group flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-all ${
                  dark
                    ? "border-[#2a3a32] bg-[#151e19] hover:border-[#00863e]/50 hover:bg-[#163226]"
                    : "border-[#c6e5d1] bg-white hover:border-[#00863e] hover:bg-[#e4f4e9]"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10251a] text-white">
                  <PlusOutlined className="text-[14px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold leading-tight text-[#173c27]">
                    {t("nav.listCar")}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-snug text-[#668071]">
                    {t("nav.listCarHint")}
                  </span>
                </span>
                <RightOutlined className="text-[10px] text-[#00863e] transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="my-2 h-px bg-[#edf0ee]" />

            <p className="mb-1 px-1 text-[9px] font-bold uppercase tracking-[1.2px] text-[#87938b]">
              {t("nav.personalCabinet")}
            </p>

            <Link
              href={
                user
                  ? profilePath
                  : "/register?role=USER&next=%2Fprofile%2Frenter%2Fprofile"
              }
              onClick={closeMobile}
              className={`group flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-all ${
                dark
                  ? "border-[#2a3a32] bg-[#151e19] hover:border-[#00863e]/40 hover:bg-[#163226]"
                  : "border-[#e5e9e7] bg-white hover:border-[#b9dfc6] hover:bg-[#f6faf7]"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10251a] text-[12px] font-bold text-white">
                {initial ?? <UserOutlined />}
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold leading-tight text-[#26352d]">
                  {user ? accountLabel : t("nav.signUp")}
                </span>
                <span className="mt-0.5 block text-[10px] text-[#00863e]">
                  {user?.role === "OWNER" || user?.role === "ADMIN"
                    ? t("nav.companyCabinet")
                    : user
                      ? t("nav.personalCabinet")
                      : t("nav.signIn")}
                </span>
              </span>

              <RightOutlined className="text-[10px] text-[#8a9690] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </nav>

      {mobileOpen && (
        <button
          type="button"
          aria-label={t("nav.closeMenu")}
          className="fixed inset-0 z-40 bg-[#10251a]/25 backdrop-blur-[2px] xl:hidden"
          onClick={closeMobile}
        />
      )}

      <BookingAuthDialog
        open={bookingPrompt}
        onCancel={() => setBookingPrompt(false)}
      />

      {!mobileOpen && !pathname.includes("/moshinalarim/qoshish") ? (
        <MobileBottomNav />
      ) : null}
    </>
  );
}
