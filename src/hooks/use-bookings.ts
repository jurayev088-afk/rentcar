"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { hasAccessToken } from "../lib/auth-storage";
import { resolveMediaUrl } from "../lib/media";
import type { Paginated } from "../types/api";

export type ApiBooking = {
  id: string;
  code?: string;
  status: string;
  createdAt?: string;
  startAt: string;
  endAt: string;
  totalAmount?: number | string;
  days?: number;
  firstName?: string;
  lastName?: string;
  phone?: string;
  passportNumber?: string | null;
  passportImageUrl?: string | null;
  hasPassportImage?: boolean;
  birthDate?: string | null;
  licenseImageUrl?: string | null;
  hasLicenseImage?: boolean;
  comment?: string | null;
  rejectReason?: string | null;
  ratingScore?: number | null;
  ratingComment?: string | null;
  ratedAt?: string | null;
  car?: {
    id: string;
    brand: string;
    model: string;
    images?: { url: string }[];
  };
  company?: { id: string; name: string; phone?: string | null };
  user?: { id: string; fullName?: string; phone?: string };
};

function withPassportPhoto(item: ApiBooking): ApiBooking {
  return {
    ...item,
    passportImageUrl: null,
    licenseImageUrl: null,
    hasPassportImage: Boolean(item.hasPassportImage),
    hasLicenseImage: Boolean(item.hasLicenseImage),
    car: item.car
      ? {
          ...item.car,
          images: item.car.images?.map((img) => ({
            ...img,
            url: resolveMediaUrl(img.url) || img.url,
          })),
        }
      : item.car,
  };
}

export function useMyBookings(opts?: {
  enabled?: boolean;
  includeHidden?: boolean;
}) {
  const includeHidden = Boolean(opts?.includeHidden);
  return useQuery({
    queryKey: ["my-bookings", { includeHidden }],
    enabled: (opts?.enabled ?? true) && hasAccessToken(),
    queryFn: async () => {
      const { data } = await api.get<Paginated<ApiBooking>>("/bronlar/mening", {
        params: {
          page: 1,
          limit: 100,
          ...(includeHidden ? { includeHidden: true } : {}),
        },
      });
      const items = Array.isArray(data?.items) ? data.items : [];
      return {
        items: items.map(withPassportPhoto),
        meta: data?.meta ?? { page: 1, limit: 50, total: 0, totalPages: 0 },
      };
    },
    staleTime: 15_000,
  });
}

export function useCompanyBookings(opts?: {
  enabled?: boolean;
  includeHidden?: boolean;
}) {
  const includeHidden = Boolean(opts?.includeHidden);
  return useQuery({
    queryKey: ["company-bookings", { includeHidden }],
    enabled: (opts?.enabled ?? true) && hasAccessToken(),
    queryFn: async () => {
      const { data } = await api.get<Paginated<ApiBooking>>(
        "/bronlar/kompaniya",
        {
          params: {
            page: 1,
            limit: 100,
            ...(includeHidden ? { includeHidden: true } : {}),
          },
        },
      );
      const items = Array.isArray(data?.items) ? data.items : [];
      return {
        items: items.map(withPassportPhoto),
        meta: data?.meta ?? { page: 1, limit: 50, total: 0, totalPages: 0 },
      };
    },
    staleTime: 15_000,
    refetchInterval: 20_000,
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      carId: string;
      startAt: string;
      endAt: string;
      firstName: string;
      lastName: string;
      phone: string;
      passportNumber?: string;
      passportFile: File;
      birthDate?: string;
      licenseFile?: File;
      comment?: string;
    }) => {
      const form = new FormData();
      form.append("carId", payload.carId);
      form.append("startAt", payload.startAt);
      form.append("endAt", payload.endAt);
      form.append("firstName", payload.firstName);
      form.append("lastName", payload.lastName);
      form.append("phone", payload.phone);
      if (payload.passportNumber) {
        form.append("passportNumber", payload.passportNumber);
      }
      form.append("passport", payload.passportFile, payload.passportFile.name);
      if (payload.birthDate) form.append("birthDate", payload.birthDate);
      if (payload.licenseFile) {
        form.append("license", payload.licenseFile, payload.licenseFile.name);
      }
      if (payload.comment) form.append("comment", payload.comment);
      const { data } = await api.post<ApiBooking>("/bronlar", form);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
    },
  });
}

export function useAttachBookingPassport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const form = new FormData();
      form.append("file", file, file.name || "passport.jpg");
      const { data } = await api.post<ApiBooking>(`/bronlar/${id}/pasport`, form);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useConfirmBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/bronlar/${id}/tasdiqlash`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useRejectBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      rejectReason,
    }: {
      id: string;
      rejectReason?: string;
    }) => {
      const { data } = await api.post(`/bronlar/${id}/rad-etish`, {
        rejectReason,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/bronlar/${id}/bekor-qilish`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
    },
  });
}

export function useCompleteBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/bronlar/${id}/yakunlash`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useRateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      score,
      comment,
    }: {
      id: string;
      score: number;
      comment?: string;
    }) => {
      const { data } = await api.post(`/bronlar/${id}/baholash`, {
        score,
        comment,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      qc.invalidateQueries({ queryKey: ["home"] });
      qc.invalidateQueries({ queryKey: ["companies"] });
    },
  });
}
