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

type Credentials = { phone: string; password: string };
type Registration = {
  fullName: string;
  phone: string;
  password: string;
  companyName?: string;
};

const phoneRules = [
  { required: true, message: "Telefon raqamingizni kiriting." },
  {
    validator: async (_: unknown, value: string) => {
      if (!value) return;
      if (!uzPhoneComplete(value)) {
        throw new Error("Telefon raqami 9 ta raqamdan iborat bo‘lishi kerak.");
      }
    },
  },
];

const copy = {
  USER: {
    eyebrow: "Mijoz kabineti",
    title: "Avtomobil ijara\nqidiruvingiz shu yerda",
    description:
      "Minglab mashinalar orasidan o‘zingizga mosini tanlang, bron qiling va ijarani profilingizdan kuzating.",
    welcome: "Xush kelibsiz, Mijoz!",
    welcomeSub: "Bron va sevimlilar uchun hisobingizga kiring",
    registerHint: "Ijaraga moshina olish uchun tezkor ro‘yxatdan o‘ting",
    shield: "Mijoz uchun himoyalangan kirish",
  },
  COMPANY: {
    eyebrow: "Kompaniya kabineti",
    title: "Avtoparkingiz\nboshqaruvi shu yerda",
    description:
      "Mashinalarni joylashtiring, bronlarni tasdiqlang va kompaniya statistikasini yagona paneldan nazorat qiling.",
    welcome: "Xush kelibsiz, kompaniya!",
    welcomeSub: "Kompaniya kabinetiga kirish uchun ma’lumotlaringizni kiriting",
    registerHint: "Kompaniyani RENTO’da ochish uchun ro‘yxatdan o‘ting",
    shield: "Kompaniya uchun himoyalangan kirish",
  },
} as const;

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
  const dark = theme === "dark";
  const { user, loading } = useUser();
  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const [form] = Form.useForm();
  const [role, setRole] = useState<AuthRole>(initialRole);
  const [isRegister, setIsRegister] = useState(initialRegister);
  const text = copy[role];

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

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[var(--h-bg)]">
        <div className="flex flex-col items-center gap-3">
          <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-[var(--h-line)] border-t-[#00863e]" />
          <p className="text-sm font-medium text-[var(--h-muted)]">Yuklanmoqda...</p>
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
            {role === "COMPANY" ? (
              <Building2 size={14} />
            ) : (
              <CarFront size={14} />
            )}
            {text.eyebrow}
          </div>

          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-white backdrop-blur-sm">
            {role === "COMPANY" ? (
              <Building2 size={27} />
            ) : (
              <CarFront size={27} />
            )}
          </div>

          <h1 className="whitespace-pre-line text-4xl font-bold leading-tight tracking-tight text-white lg:text-5xl">
            {text.title}
          </h1>

          <p className="mt-6 max-w-[470px] text-base leading-7 text-[#9aa59e]">
            {text.description}
          </p>
        </div>

        <div className="relative z-10 text-sm text-[#8d9892]">Rento · 2026</div>
      </div>

      <div className="relative flex min-h-screen flex-1 items-center justify-center bg-[var(--h-bg)] px-4 py-8 sm:px-8 sm:py-10">
        <button
          type="button"
          onClick={toggle}
          aria-label={dark ? "Yorug‘ rejim" : "Qorong‘u rejim"}
          className={`absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border sm:right-8 sm:top-8 ${
            dark
              ? "border-[#2a3a32] bg-[#151e19] text-[#3dcf7a]"
              : "border-[#e5e9e7] bg-white text-[#00863e]"
          }`}
        >
          {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        <div className="w-full max-w-[440px]">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--h-muted)] no-underline hover:text-[#00863e] lg:hidden"
          >
            <ArrowLeft size={16} /> Bosh sahifa
          </Link>

          <div className="rounded-[28px] border border-[var(--h-line)] bg-[var(--h-card)] p-6 shadow-[0_20px_50px_rgba(16,37,26,0.08)] sm:p-8">
            <h2 className="text-2xl font-bold text-[var(--h-ink)]">{text.welcome}</h2>
            <p className="mt-2 text-sm text-[var(--h-muted)]">
              {isRegister ? text.registerHint : text.welcomeSub}
            </p>

            <div
              className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--h-bg)] p-1.5"
              role="group"
              aria-label="Hisob turi"
            >
              {(
                [
                  ["USER", "Mijoz", CarFront],
                  ["COMPANY", "Kompaniya", Building2],
                ] as const
              ).map(([value, label, Icon]) => {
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
                    {label}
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
                  label="Kompaniya nomi"
                  rules={[
                    {
                      required: true,
                      message: "Kompaniya nomini kiriting.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    autoComplete="organization"
                    placeholder="Kompaniya nomi"
                  />
                </Form.Item>
              )}

              {isRegister && (
                <Form.Item
                  name="fullName"
                  label="Ism va familiya"
                  rules={[
                    {
                      required: true,
                      whitespace: true,
                      message: "Ism va familiyangizni kiriting.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    autoComplete="name"
                    placeholder="Ism va familiyangiz"
                  />
                </Form.Item>
              )}

              <Form.Item
                name="phone"
                label="Telefon raqami"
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
                  autoComplete={isRegister ? "tel-national" : "username"}
                  maxLength={12}
                  placeholder="90 123 45 67"
                />
              </Form.Item>

              <Form.Item
                name="password"
                label="Parol"
                validateTrigger={["onBlur", "onSubmit"]}
                rules={[
                  { required: true, message: "Parolni kiriting." },
                  {
                    min: 6,
                    message: "Parol kamida 6 ta belgidan iborat bo‘lsin.",
                  },
                ]}
              >
                <Input.Password
                  size="large"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  placeholder={
                    isRegister ? "Parol yarating" : "Parolingizni kiriting"
                  }
                />
              </Form.Item>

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
                    ? "Yaratilmoqda..."
                    : "Kirilmoqda..."
                  : isRegister
                    ? "Hisob yaratish"
                    : "Tizimga kirish"}{" "}
                {!busy && <ArrowRight size={17} aria-hidden />}
              </Button>
            </Form>

            <p className="mt-5 text-center text-sm text-[var(--h-muted)]">
              {isRegister ? "Hisobingiz bormi?" : "Hisobingiz yo‘qmi?"}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => setIsRegister((v) => !v)}
                className="cursor-pointer font-bold text-[#00863e] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isRegister ? "Kirish" : "Ro‘yxatdan o‘tish"}
              </button>
            </p>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-[#00863e]">
              <ShieldCheck size={15} />
              {text.shield}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-[var(--h-muted)]">
            Rento. Barcha huquqlar himoyalangan.
          </p>
        </div>
      </div>
    </div>
  );
}
