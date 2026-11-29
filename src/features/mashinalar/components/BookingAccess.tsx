"use client";

import { useUser } from "@/src/constants/UseMeContext";
import { bookingAuthHref } from "@/src/features/login/authDestination";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "antd";

function AccessSkeleton() {
  return (
    <div className="rent-bron-page">
      <div className="rent-bron-shell">
        <div className="rent-bron-head">
          <div className="h-2.5 w-20 animate-pulse rounded bg-[#d8ebe0]" />
          <div className="mt-2 h-6 w-48 max-w-[70%] animate-pulse rounded-lg bg-[#eef2f0]" />
        </div>
        <div className="rent-bron-scroll">
          <div className="h-40 animate-pulse rounded-[20px] bg-[#f3f5f4]" />
          <div className="h-32 animate-pulse rounded-[20px] bg-[#f3f5f4]" />
        </div>
        <div className="rent-bron-footer">
          <div className="h-12 w-full animate-pulse rounded-2xl bg-[#d8f0e2]" />
        </div>
      </div>
    </div>
  );
}

export default function BookingAccess({
  carId,
  children,
}: {
  carId: string;
  children: ReactNode;
}) {
  const { user, loading } = useUser();
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!loading) {
      setTimedOut(false);
      return;
    }
    const t = window.setTimeout(() => setTimedOut(true), 2500);
    return () => window.clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    if (loading && !timedOut) return;
    if (user) return;
    router.replace(bookingAuthHref("register", carId));
  }, [loading, timedOut, user, carId, router]);

  if (user && user.role !== "OWNER") {
    return children;
  }

  if (loading && !timedOut) {
    return <AccessSkeleton />;
  }

  if (!user) {
    return <AccessSkeleton />;
  }

  if (user.role === "OWNER") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5 py-16">
        <div className="w-full max-w-md rounded-[28px] border border-[#e5e9e7] bg-white p-8 text-center shadow-[0_18px_50px_rgba(16,37,26,0.08)]">
          <h1 className="text-2xl font-bold text-[#1f2d25]">
            Kompaniya hisobi bilan bron qilib bo‘lmaydi
          </h1>
          <p className="mt-3 text-sm text-[#6d7a73]">
            Bron qilish uchun ijarachi (foydalanuvchi) hisobidan kiring.
          </p>
          <Button
            type="primary"
            className="!mt-6 !h-11 !rounded-2xl !bg-[#00863e]"
            onClick={() => router.replace(`/cars/${encodeURIComponent(carId)}`)}
          >
            Orqaga
          </Button>
        </div>
      </div>
    );
  }

  return children;
}
