"use client";

import RentoLogo from "@/src/components/RentoLogo";
import { useUser } from "@/src/constants/UseMeContext";
import { useLogin } from "@/src/hooks/use-login";
import { useRegister } from "@/src/hooks/use-register";
import { Button, Form, Input } from "antd";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CarFront,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { useAppTheme } from "@/src/provider/ThemeProvider";
import { useLocale } from "@/src/i18n/LocaleProvider";
import LanguageSwitcher from "@/src/components/LanguageSwitcher";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  formatUzPhoneDisplay,
  uzPhoneComplete,
  uzPhoneDigits,
} from "@/src/lib/input-masks";
import type { AuthRole } from "@/src/features/login/authDestination";
import { touchSubmitButtonProps } from "@/src/lib/touch-submit";
import PasswordRulesHint from "@/src/features/login/components/PasswordRulesHint";
import ForgotPasswordPanel from "@/src/features/login/components/ForgotPasswordPanel";
import { passwordIsStrong } from "@/src/lib/password-rules";

type Credentials = { phone: string; password: string };
type Registration = {
  fullName: string;
  phone: string;
  password: string;
  companyName?: string;
};

export default function Login({
  destination,
  initialRegister = false,
  initialRole = "USER",
}: {
  destination: string;
  initialRegister?: boolean;
  initialRole?: AuthRole;
}) {
  const router = useRouter();
  const { theme, toggle } = useAppTheme();
  const { t } = useLocale();
  const dark = theme === "dark";
  const { user, loading } = useUser();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const [form] = Form.useForm();
  const [role, setRole] = useState<AuthRole>(initialRole);
  const [isRegister, setIsRegister] = useState(initialRegister);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const company = role === "COMPANY";
  const phoneRules = [
    { required: true, message: t("login.phoneReq") },
    {
      validator: async (_: unknown, value: string) => {
        if (!value) return;
        if (!uzPhoneComplete(value)) {
          throw new Error(t("login.phoneLen"));
        }
      },
    },
  ];

  const afterAuthPath = useMemo(() => {
    if (destination && destination !== "/") return destination;
    if (role === "COMPANY") return "/profile/owner/profile";
    return "/";
  }, [destination, role]);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    setIsRegister(initialRegister);
  }, [initialRegister]);

  useEffect(() => {
    if (!user) return;
    router.replace(afterAuthPath);
  }, [user, router, afterAuthPath]);

  async function signIn(values: Credentials) {
    try {
      await loginMutation.mutateAsync({
        ...values,
        phone: uzPhoneDigits(values.phone),
        role,
      });
      router.replace(afterAuthPath);
    } catch {
      // Toast useLogin onError da
    }
  }

  async function signUp(values: Registration) {
    try {
      await registerMutation.mutateAsync({
        ...values,
        phone: uzPhoneDigits(values.phone),
        role,
        companyName: role === "COMPANY" ? values.companyName : undefined,
      });
      router.replace(afterAuthPath);
    } catch {
      // Toast useRegister onError da
    }
  }

  const busy =
    loading || loginMutation.isPending || registerMutation.isPending;
  const passwordValue = Form.useWatch("password", form) ?? "";

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[var(--h-bg)]">
        <div className="flex flex-col items-center gap-3">
          <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-[var(--h-line)] border-t-[#00863e]" />
          <p className="text-sm font-medium text-[var(--h-muted)]">{t("auth.loading")}</p>
        </div>
      </div>
    );
  }

  if (user) return null;

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Desktop-only branding panel — mobileda faqat forma */}
      <div className="relative hidden min-h-screen flex-1 flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,#0f2a1c_0%,#10251a_48%,#165a36_100%)] px-12 py-12 lg:flex lg:px-16">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[450px] w-[450px] rounded-full bg-[#00863e]/25 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-40 -right-20 h-[400px] w-[400px] rounded-full bg-[#00863e]/15 blur-[100px]" />

        <div className="relative z-10">
          <Link href="/">
            <RentoLogo className="w-36 brightness-0 invert" />
          </Link>
        </div>

        <div className="relative z-10 my-12 max-w-[550px]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[1.2px] text-white/90 backdrop-blur-sm">
            {company ? (
              <Building2 size={14} />
            ) : (
              <CarFront size={14} />
            )}
            {t(company ? "login.companyEyebrow" : "login.clientEyebrow")}
          </div>

          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-white backdrop-blur-sm">
            {company ? (
              <Building2 size={27} />
            ) : (
              <CarFront size={27} />
            )}
          </div>

          <h1 className="whitespace-pre-line text-4xl font-bold leading-tight tracking-tight text-white lg:text-5xl">
            {t(company ? "login.companyTitle" : "login.clientTitle")}
          </h1>

          <p className="mt-6 max-w-[470px] text-base leading-7 text-[#9aa59e]">
            {t(company ? "login.companyDesc" : "login.clientDesc")}
          </p>
        </div>

        <div className="relative z-10 text-sm text-[#8d9892]">Rento · 2026</div>
      </div>

      <div className="relative flex min-h-screen flex-1 items-center justify-center bg-[var(--h-bg)] px-4 py-8 sm:px-8 sm:py-10">
        <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-8 sm:top-8">
          <LanguageSwitcher dark={dark} />
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? t("nav.themeLight") : t("nav.themeDark")}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border ${
              dark
                ? "border-[#2a3a32] bg-[#151e19] text-[#3dcf7a]"
                : "border-[#e5e9e7] bg-white text-[#00863e]"
            }`}
          >
            {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </div>
        <div className="w-full max-w-[440px]">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--h-muted)] no-underline hover:text-[#00863e] lg:hidden"
          >
            <ArrowLeft size={16} /> {t("auth.home")}
          </Link>

          <div className="rounded-[28px] border border-[var(--h-line)] bg-[var(--h-card)] p-6 shadow-[0_20px_50px_rgba(16,37,26,0.08)] sm:p-8">
            {forgotOpen ? (
              <ForgotPasswordPanel onBack={() => setForgotOpen(false)} />
            ) : (
              <>
            <h2 className="text-2xl font-bold text-[var(--h-ink)]">
              {t(company ? "login.companyWelcome" : "login.clientWelcome")}
            </h2>
            <p className="mt-2 text-sm text-[var(--h-muted)]">
              {isRegister
                ? t(company ? "login.companyRegisterHint" : "login.clientRegisterHint")
                : t(company ? "login.companySub" : "login.clientSub")}
            </p>

            <div
              className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--h-bg)] p-1.5"
              role="group"
              aria-label={t("login.roleType")}
            >
              {(
                [
                  ["USER", "login.client", CarFront],
                  ["COMPANY", "login.company", Building2],
                ] as const
              ).map(([value, labelKey, Icon]) => {
                const active = role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    disabled={busy}
                    onClick={() => setRole(value)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      active
                        ? "bg-[var(--h-card)] text-[#00863e] shadow-sm"
                        : "text-[var(--h-muted)] hover:text-[var(--h-ink)]"
                    }`}
                  >
                    <Icon size={16} aria-hidden />
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>

            <Form
              key={`${role}-${isRegister ? "reg" : "login"}`}
              form={form}
              layout="vertical"
              requiredMark={false}
              validateTrigger={["onBlur", "onSubmit"]}
              onFinish={isRegister ? signUp : signIn}
              className="mt-5 rent-auth-form"
            >
              {isRegister && role === "COMPANY" && (
                <Form.Item
                  name="companyName"
                  label={t("pd.companyName")}
                  rules={[
                    {
                      required: true,
                      message: t("pd.companyNameReq"),
                    },
                  ]}
                >
                  <Input
                    size="large"
                    autoComplete="organization"
                    placeholder={t("pd.companyName")}
                  />
                </Form.Item>
              )}

              {isRegister && (
                <Form.Item
                  name="fullName"
                  label={t("login.fullName")}
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: t("login.fullNameReq"),
                    },
                  ]}
                >
                  <Input
                    size="large"
                    autoComplete="name"
                    placeholder={t("login.fullNamePh")}
                  />
                </Form.Item>
              )}

              <Form.Item
                name="phone"
                label={t("login.phone")}
                rules={phoneRules}
                getValueFromEvent={(e) =>
                  formatUzPhoneDisplay(e?.target?.value ?? "")
                }
                normalize={(v) => formatUzPhoneDisplay(String(v ?? ""))}
              >
                <Input
                  size="large"
                  prefix="+998"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={12}
                  placeholder="90 123 45 67"
                />
              </Form.Item>

              <Form.Item
                name="password"
                label={t("login.password")}
                validateTrigger={["onBlur", "onSubmit"]}
                extra={
                  isRegister ? (
                    <PasswordRulesHint
                      value={passwordValue}
                      active={passwordFocused || Boolean(passwordValue)}
                    />
                  ) : undefined
                }
                rules={[
                  { required: true, message: t("login.passwordReq") },
                  ...(isRegister
                    ? [
                        {
                          validator: async (_: unknown, value: string) => {
                            if (!value) return;
                            if (!passwordIsStrong(value)) {
                              throw new Error(t("login.passwordWeak"));
                            }
                          },
                        },
                      ]
                    : [
                        {
                          min: 6,
                          message: t("login.passwordMin"),
                        },
                      ]),
                ]}
              >
                <Input.Password
                  size="large"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  placeholder={
                    isRegister
                      ? t("login.passwordCreate")
                      : t("login.passwordEnter")
                  }
                  onFocus={() => {
                    if (isRegister) setPasswordFocused(true);
                  }}
                />
              </Form.Item>

              {!isRegister && (
                <div className="-mt-2 mb-3 flex justify-end">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setForgotOpen(true)}
                    className="cursor-pointer text-sm font-semibold text-[#00863e] hover:underline disabled:opacity-50"
                  >
                    {t("login.forgot")}
                  </button>
                </div>
              )}

              <Button
                type="primary"
                htmlType="submit"
                disabled={busy}
                loading={busy}
                block
                size="large"
                className="!mt-1 !h-12 !cursor-pointer !rounded-xl !border-0 !bg-[#00863e] !font-bold hover:!bg-[#006f35]"
                {...touchSubmitButtonProps({
                  disabled: busy,
                  onSubmit: () => form.submit(),
                })}
              >
                {busy
                  ? isRegister
                    ? t("login.creating")
                    : t("login.signingIn")
                  : isRegister
                    ? t("login.createAccount")
                    : t("login.signIn")}{" "}
                {!busy && <ArrowRight size={17} aria-hidden />}
              </Button>
            </Form>

            <p className="mt-5 text-center text-sm text-[var(--h-muted)]">
              {isRegister ? t("login.haveAccount") : t("login.noAccount")}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => setIsRegister((v) => !v)}
                className="cursor-pointer font-bold text-[#00863e] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRegister ? t("login.signIn") : t("nav.signUp")}
              </button>
            </p>
              </>
            )}

            <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-[#00863e]">
              <ShieldCheck size={15} />
              {t(company ? "login.companyShield" : "login.clientShield")}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-[var(--h-muted)]">
            Rento. {t("footer.rights")}
          </p>
        </div>
      </div>
    </div>
  );
}
