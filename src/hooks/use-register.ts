"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App } from "antd";
import api from "../services/api";
import { setTokens } from "../lib/auth-storage";
import { getErrorMessage } from "../lib/get-error-message";
import { normalizePhoneInput } from "../lib/media";
import type { ApiRole, AuthResponse } from "../types/api";
import { telegramInitData } from "../lib/telegram-webapp";
import { meQueryKey } from "./use-me";
import { useLocale } from "../i18n/LocaleProvider";

type RegisterPayload = {
  fullName: string;
  phone: string;
  password: string;
  role: Extract<ApiRole, "USER" | "COMPANY">;
  companyName?: string;
};

export function useRegister() {
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const { t } = useLocale();

  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const body = {
        fullName: payload.fullName.trim(),
        phone: normalizePhoneInput(payload.phone),
        password: payload.password,
        role: payload.role,
        companyName: payload.companyName?.trim(),
        initData: telegramInitData() || undefined,
      };
      const { data } = await api.post<AuthResponse>(
        "/auth/royxatdan-otish",
        body,
      );
      return data;
    },
    onSuccess: async (data) => {
      setTokens(data.accessToken, data.refreshToken);
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
      message.success(t("login.created"));
    },
    onError: (error) => {
      message.error(getErrorMessage(error, t("login.regFail")));
    },
  });
}
