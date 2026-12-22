"use client";

import { useMutation } from "@tanstack/react-query";
import { App } from "antd";
import api from "../services/api";
import { normalizePhoneInput } from "../lib/media";
import { telegramInitData } from "../lib/telegram-webapp";
import { getErrorMessage } from "../lib/get-error-message";
import { useLocale } from "../i18n/LocaleProvider";

export function useForgotPassword() {
  const { message } = App.useApp();
  const { t } = useLocale();

  return useMutation({
    mutationFn: async (phone: string) => {
      const { data } = await api.post<{
        message?: string;
        sent?: boolean;
      }>("/auth/parolni-unutish", {
        phone: normalizePhoneInput(phone),
        initData: telegramInitData() || undefined,
      });
      return data;
    },
    onSuccess: (data) => {
      if (data?.sent === false) {
        message.warning(data.message || t("login.codeNeedBot"));
        return;
      }
      message.success(data?.message || t("login.codeSent"));
    },
    onError: (error) => {
      message.error(getErrorMessage(error, t("login.resetFail")));
    },
  });
}

export function useResetPassword() {
  const { message } = App.useApp();
  const { t } = useLocale();

  return useMutation({
    mutationFn: async (payload: {
      phone: string;
      code: string;
      newPassword: string;
    }) => {
      const { data } = await api.post<{ message?: string }>(
        "/auth/parolni-tiklash",
        {
          phone: normalizePhoneInput(payload.phone),
          code: payload.code.trim(),
          newPassword: payload.newPassword,
        },
      );
      return data;
    },
    onSuccess: () => {
      message.success(t("login.resetOk"));
    },
    onError: (error) => {
      message.error(getErrorMessage(error, t("login.resetFail")));
    },
  });
}
