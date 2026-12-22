"use client";

import { Button, Form, Input } from "antd";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/src/i18n/LocaleProvider";
import {
  formatUzPhoneDisplay,
  uzPhoneComplete,
} from "@/src/lib/input-masks";
import { passwordIsStrong } from "@/src/lib/password-rules";
import { touchSubmitButtonProps } from "@/src/lib/touch-submit";
import PasswordRulesHint from "./PasswordRulesHint";
import {
  useForgotPassword,
  useResetPassword,
} from "@/src/hooks/use-forgot-password";

type Step = "phone" | "code" | "password";

export default function ForgotPasswordPanel({
  onBack,
}: {
  onBack: () => void;
}) {
  const { t } = useLocale();
  const [form] = Form.useForm();
  const [step, setStep] = useState<Step>("phone");
  const forgot = useForgotPassword();
  const reset = useResetPassword();
  const passwordValue = Form.useWatch("newPassword", form) ?? "";
  const [passwordFocused, setPasswordFocused] = useState(false);
  const busy = forgot.isPending || reset.isPending;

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

  async function sendCode() {
    try {
      const { phone } = await form.validateFields(["phone"]);
      const result = await forgot.mutateAsync(phone);
      if (result?.message) {
        // toast via mutate; still continue so they can type the Telegram code
      }
      setStep("code");
    } catch {
      /* form yoki API */
    }
  }

  async function goPassword() {
    try {
      await form.validateFields(["code"]);
      setStep("password");
    } catch {
      /* form */
    }
  }

  async function submitReset() {
    try {
      const values = await form.validateFields([
        "phone",
        "code",
        "newPassword",
      ]);
      await reset.mutateAsync({
        phone: values.phone,
        code: values.code,
        newPassword: values.newPassword,
      });
      onBack();
    } catch {
      /* form yoki API */
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (step === "phone") onBack();
          else if (step === "code") setStep("phone");
          else setStep("code");
        }}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--h-muted)] hover:text-[#00863e]"
      >
        <ArrowLeft size={16} />
        {t("login.forgotBack")}
      </button>

      <h2 className="text-2xl font-bold text-[var(--h-ink)]">
        {t("login.forgotTitle")}
      </h2>
      <p className="mt-2 text-sm text-[var(--h-muted)]">
        {step === "phone"
          ? t("login.forgotHint")
          : step === "code"
            ? t("login.codeSent")
            : t("login.newPasswordHint")}
      </p>

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        className="mt-5 rent-auth-form"
      >
        <Form.Item
          name="phone"
          label={t("login.phone")}
          hidden={step !== "phone"}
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

        {step === "code" && (
          <Form.Item
            name="code"
            label={t("login.code")}
            validateTrigger={["onSubmit"]}
            rules={[{ required: true, message: t("login.codeReq") }]}
          >
            <Input
              size="large"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder={t("login.codePh")}
            />
          </Form.Item>
        )}

        {step === "password" && (
          <Form.Item
            name="newPassword"
            label={t("login.newPassword")}
            extra={
              <PasswordRulesHint
                value={passwordValue}
                active={passwordFocused || Boolean(passwordValue)}
              />
            }
            rules={[
              { required: true, message: t("login.passwordReq") },
              {
                validator: async (_: unknown, value: string) => {
                  if (!value) return;
                  if (!passwordIsStrong(value)) {
                    throw new Error(t("login.passwordWeak"));
                  }
                },
              },
            ]}
          >
            <Input.Password
              size="large"
              autoComplete="new-password"
              placeholder={t("login.passwordCreate")}
              onFocus={() => setPasswordFocused(true)}
            />
          </Form.Item>
        )}

        <Button
          type="primary"
          htmlType="button"
          disabled={busy}
          loading={busy}
          block
          size="large"
          className="!mt-1 !h-12 !cursor-pointer !rounded-xl !border-0 !bg-[#00863e] !font-bold hover:!bg-[#006f35]"
          {...touchSubmitButtonProps({
            disabled: busy,
            onSubmit: () => {
              if (step === "phone") void sendCode();
              else if (step === "code") void goPassword();
              else void submitReset();
            },
          })}
          onClick={() => {
            if (step === "phone") void sendCode();
            else if (step === "code") void goPassword();
            else void submitReset();
          }}
        >
          {busy
            ? step === "password"
              ? t("login.resetting")
              : t("login.sending")
            : step === "phone"
              ? t("login.sendCode")
              : step === "code"
                ? t("login.continue")
                : t("login.savePassword")}{" "}
          {!busy && <ArrowRight size={17} aria-hidden />}
        </Button>
      </Form>
    </div>
  );
}
