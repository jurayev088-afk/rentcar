"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../services/api";
import { hasAccessToken } from "../lib/auth-storage";
import { bookingPassportSrc, resolveMediaUrl } from "../lib/media";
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
  birthDate?: string | null;
  licenseImageUrl?: string | null;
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
  const passport =
    bookingPassportSrc(item) ||
    resolveMediaUrl(item.passportImageUrl) ||
    item.passportImageUrl ||
    null;
  return {
    ...item,
    passportImageUrl: passport,
    licenseImageUrl:
      resolveMediaUrl(item.licenseImageUrl) || item.licenseImageUrl || null,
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
      passportImageUrl: string;
      birthDate?: string;
      licenseImageUrl?: string;
      comment?: string;
    }) => {
      const { data } = await api.post<ApiBooking>("/bronlar", {
        carId: payload.carId,
        startAt: payload.startAt,
        endAt: payload.endAt,
        firstName: payload.firstName,
        lastName: payload.lastName,
        phone: payload.phone,
        passportNumber: payload.passportNumber,
        passportImageUrl: payload.passportImageUrl,
        birthDate: payload.birthDate,
        licenseImageUrl: payload.licenseImageUrl,
        comment: payload.comment,
      });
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

export function useHideMyBookings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ hidden: number }>(
        "/bronlar/mening/tozalash",
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
  });
}

export function useHideCompanyBookings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ hidden: number }>(
        "/bronlar/kompaniya/tozalash",
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["company-bookings"] });
      qc.invalidateQueries({ queryKey: ["my-cars"] });
      qc.invalidateQueries({ queryKey: ["cars"] });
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
