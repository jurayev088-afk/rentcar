"use client";

import { bookingAuthHref } from "@/src/features/login/authDestination";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { Modal } from "antd";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function BookingAuthDialog({
  carId,
  open,
  onCancel,
}: {
  carId?: string;
  open: boolean;
  onCancel: () => void;
}) {
  const router = useRouter();
  const { t } = useLocale();

  return (
    <Modal
      open={open}
      centered
      width={440}
      title={t("details.authTitle")}
      okText={t("details.authOk")}
      cancelText={t("details.authCancel")}
      onOk={() => router.push(bookingAuthHref("register", carId))}
      onCancel={onCancel}
    >
      <div className="mt-4 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
          <LockKeyhole size={19} aria-hidden="true" />
        </span>
        <div className="text-sm leading-6 text-slate-600">
          <p className="m-0">{t("details.authBody")}</p>
          <Link
            href={bookingAuthHref("login", carId)}
            className="mt-2 inline-block font-semibold text-emerald-700 underline"
          >
            {t("details.authLogin")}
          </Link>
        </div>
      </div>
    </Modal>
  );
}
