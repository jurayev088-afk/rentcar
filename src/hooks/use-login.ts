"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import api from "../services/api";
import { setTokens } from "../lib/auth-storage";
import { normalizePhoneInput } from "../lib/media";
import { getErrorMessage } from "../lib/get-error-message";
import type { AuthResponse } from "../types/api";
import { telegramInitData } from "../lib/telegram-webapp";
import { meQueryKey } from "./use-me";
import { useLocale } from "../i18n/LocaleProvider";

type LoginPayload = {
  phone: string;
  password: string;
  role?: "USER" | "COMPANY";
};

export function useLogin() {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { t } = useLocale();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await api.post<AuthResponse>("/auth/kirish", {
        phone: normalizePhoneInput(payload.phone),
        password: payload.password,
        role: payload.role,
        initData: telegramInitData() || undefined,
      });
      if (payload.role && data.user?.role && data.user.role !== payload.role) {
        throw new Error(t("login.badCreds"));
      }
      return data;
    },
    onSuccess: async (data) => {
      setTokens(data.accessToken, data.refreshToken);
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
      message.success(t("login.ok"));
    },
    onError: (error) => {
      message.error(getErrorMessage(error, t("login.badCreds")));
    },
  });
}
