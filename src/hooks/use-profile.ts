"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import type { ApiUser, Company } from "../types/api";
import { meQueryKey } from "./use-me";

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      fullName?: string;
      email?: string;
      avatarUrl?: string;
    }) => {
      const { data } = await api.patch<ApiUser>("/foydalanuvchilar/profil", payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: meQueryKey });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (payload: {
      currentPassword: string;
      newPassword: string;
    }) => {
      const { data } = await api.post("/auth/parolni-ozgartirish", payload);
      return data;
    },
  });
}

export function useUpdateMyCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name?: string;
      phone?: string;
      email?: string;
      address?: string;
      description?: string;
      stir?: string;
      logoUrl?: string;
    }) => {
      const { data } = await api.patch<Company>("/kompaniyalar/mening", payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["my-company"] });
      void qc.invalidateQueries({ queryKey: meQueryKey });
      void qc.invalidateQueries({ queryKey: ["home"] });
      void qc.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
