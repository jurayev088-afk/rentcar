"use client";

import {
  Button,
  Form,
  Input,
  Upload,
  type UploadFile,
  type UploadProps,
} from "antd";
import {
  CalendarOutlined,
  CloudUploadOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import { useParams, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import dayjs, { type Dayjs } from "dayjs";

import { useCreateBooking, useMyBookings } from "@/src/hooks/use-bookings";
import { touchSubmitButtonProps } from "@/src/lib/touch-submit";
import { useCar } from "@/src/hooks/use-cars";
import {
  isPersistedMediaUrl,
  uploadImageFile,
} from "@/src/lib/upload-media";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { useLocale } from "@/src/i18n/LocaleProvider";
import { useUser } from "@/src/constants/UseMeContext";
import { brandLabel, isSameUpload, resolveMediaUrl } from "@/src/lib/media";

import {
  formatUzPhoneDisplay,
  toE164Uz,
  uzPhoneComplete,
} from "@/src/lib/input-masks";

import {
  loadRenterBookingProfile,
  saveRenterBookingProfile,
} from "@/src/lib/renter-profile-storage";

import {
  AppDatePicker,
  AppDateTimePicker,
  RentTimeBoxes,
} from "@/src/components/AppDatePicker";

type BookingFormValues = {
  phone: string;
  birthDate: Dayjs;
  startAt: Dayjs;
  endAt: Dayjs;
  comment?: string;
  passportImg?: UploadFile[];
  pravaImg?: UploadFile[];
};

const IMAGE_MIME = /^image\/(jpeg|jpg|png|webp|avif|heic|heif)$/i;
const IMAGE_EXT = /\.(jpe?g|png|webp|avif|heic|heif)$/i;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

function bookingDayCount(start: Dayjs, end: Dayjs) {
  return Math.max(1, end.startOf("day").diff(start.startOf("day"), "day"));
}

type BusyRange = { startAt: string; endAt: string };

const EMPTY_BUSY_RANGES: BusyRange[] = [];

function overlapsBusy(start: Dayjs, end: Dayjs, ranges: BusyRange[]) {
  const startMs = start.valueOf();
  const endMs = end.valueOf();

  return ranges.some((range) => {
    const busyStart = dayjs(range.startAt).valueOf();
    const busyEnd = dayjs(range.endAt).valueOf();
    return startMs <= busyEnd && endMs >= busyStart;
  });
}

/** Olish — bugun; qaytarish — bugun + minDays (1 kun → ertaga, 2 kun → +2) */
function defaultRentalWindow(minDays: number) {
  const days = Math.max(1, minDays);
  const start = dayjs().hour(12).minute(0).second(0).millisecond(0);
  return { start, end: start.add(days, "day") };
}

function dayTouchesBusy(date: Dayjs, ranges: BusyRange[]) {
  return overlapsBusy(date.startOf("day"), date.endOf("day"), ranges);
}

function savedUpload(
  url: string | undefined,
  name: string,
  uid: string,
): UploadFile[] {
  const resolved = resolveMediaUrl(url) || url?.trim() || "";
  if (!isPersistedMediaUrl(resolved) && !isPersistedMediaUrl(url)) return [];
  const src = isPersistedMediaUrl(resolved) ? resolved : url!.trim();
  return [{ uid, name, status: "done", url: src, thumbUrl: src }];
}

function fileFromUpload(item?: UploadFile): File | undefined {
  const origin = item?.originFileObj;
  if (origin instanceof File) return origin;
  return undefined;
}

function persistedUrlFromUpload(item?: UploadFile): string | undefined {
  if (!item) return undefined;
  const response = item.response as { url?: string } | undefined;
  const candidates = [response?.url, item.url];
  return candidates.find((value) => isPersistedMediaUrl(value));
}

function withUploadUrl(list: UploadFile[]): UploadFile[] {
  return list.slice(-1).map((item) => {
    const url = persistedUrlFromUpload(item);
    return url ? { ...item, url, status: "done" as const } : item;
  });
}

function validateImageFile(file: File) {
  const namedOk = IMAGE_EXT.test(file.name || "");
  if (file.type && !IMAGE_MIME.test(file.type) && !namedOk) {
    return "Faqat JPEG, PNG, WebP yoki AVIF formatidagi rasm";
  }
  if (!file.type && !namedOk) {
    return "Faqat JPEG, PNG, WebP yoki AVIF formatidagi rasm";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Rasm 8 MB dan oshmasin";
  }
  return null;
}

const BRONLARIM_PATH = "/profile/renter/bronlarim";

function splitName(fullName?: string | null) {
  const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);

  const firstName = parts[0] || "Foydalanuvchi";
  const lastName = parts.slice(1).join(" ") || firstName;

  return { firstName, lastName };
}

function FieldSkeleton() {
  return (
    <div className="space-y-1.5 py-0.5">
      <div className="h-2.5 w-14 animate-pulse rounded bg-[#e8ecea]" />
      <div className="h-9 w-full animate-pulse rounded-lg bg-[#eef2f0]" />
    </div>
  );
}

function BookingDateField({
  value,
  onChange,
  ...rest
}: {
  value?: Dayjs;
  onChange?: (value: Dayjs | undefined) => void;
  placeholder?: string;
  suffixIcon?: ReactNode;
  className?: string;
  disabledDate?: (date: Dayjs) => boolean;
}) {
  return (
    <AppDateTimePicker
      {...rest}
      allowClear={false}
      value={value}
      onChange={(date) => {
        if (!date || !dayjs.isDayjs(date) || !date.isValid()) {
          onChange?.(undefined);
          return;
        }

        onChange?.(
          date
            .hour(value?.hour() ?? 12)
            .minute(value?.minute() ?? 0)
            .second(0)
            .millisecond(0),
        );
      }}
    />
  );
}

function BookingSkeleton() {
  return (
    <div className="rent-bron-page">
      <div className="rent-bron-shell">
        <div className="rent-bron-head">
          <div className="h-2.5 w-20 animate-pulse rounded bg-[#d8ebe0]" />
          <div className="mt-2 h-6 w-48 max-w-[70%] animate-pulse rounded-lg bg-[#eef2f0]" />
        </div>

        <div className="rent-bron-scroll">
          <div className="rent-bron-card space-y-3">
            <div className="h-3 w-28 animate-pulse rounded bg-[#e8ecea]" />
            <FieldSkeleton />
            <FieldSkeleton />
            <div className="h-[88px] w-full animate-pulse rounded-[14px] bg-[#eef2f0]" />
          </div>

          <div className="rent-bron-card space-y-3">
            <div className="h-3 w-24 animate-pulse rounded bg-[#e8ecea]" />
            <div className="grid grid-cols-2 gap-3">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
          </div>
        </div>

        <div className="rent-bron-footer">
          <div className="h-12 w-full animate-pulse rounded-2xl bg-[#d8f0e2]" />
        </div>
      </div>
    </div>
  );
}

export default function BookingCar() {
  const { t } = useLocale();
  const [form] = Form.useForm<BookingFormValues>();

  const [passportList, setPassportList] = useState<UploadFile[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const [notice, setNotice] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitLockRef = useRef(false);
  const profileLoadedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const createBooking = useCreateBooking();
  const router = useRouter();
  const params = useParams();

  const carId = String(params.id || "");
  const { user } = useUser();
  const myBookings = useMyBookings({ enabled: Boolean(user?.id) });

  const {
    data: apiCar,
    isLoading: carLoading,
    isError: carError,
    isFetched: carFetched,
  } = useCar(carId || undefined);

  const isUnderReview = Boolean(
    apiCar?.isUnderReview || apiCar?.isBooked,
  );
  const isRented = Boolean(apiCar?.isRented) || isUnderReview;

  const showCarSkeleton = carLoading && !carFetched && !carError;
  const isLoading = submitting || createBooking.isPending;

  const minDays = Math.max(1, Number(apiCar?.minDays) || 1);
  const busyRanges = apiCar?.busyRanges ?? EMPTY_BUSY_RANGES;

  const carTitle = apiCar
    ? `${brandLabel(String(apiCar.brand))} ${apiCar.model}`
    : t("book.titleFallback");

  const keyboardOpen = keyboardInset > 80;

  const startAt = Form.useWatch("startAt", form) as Dayjs | undefined;
  const endAt = Form.useWatch("endAt", form) as Dayjs | undefined;

  const minimumBirthDate = dayjs().subtract(18, "year").startOf("day");

  const setTimeOnField = (
    field: "startAt" | "endAt",
    prev: Dayjs | undefined,
    hour: number,
    minute: number,
  ) => {
    const base = prev ?? dayjs().startOf("day");

    form.setFieldValue(
      field,
      base.hour(hour).minute(minute).second(0).millisecond(0),
    );
  };

  // Forma xabarlari: klaviatura ochiq bo'lsa ham ekranning pastida ko'rinadi.
  const showNotice = (
    type: "error" | "success" | "info",
    text: string,
    duration = 3500,
  ) => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }

    setNotice({ type, text });

    if (duration > 0) {
      noticeTimerRef.current = setTimeout(() => {
        setNotice(null);
        noticeTimerRef.current = null;
      }, duration);
    }
  };

  const docUploadProps: Pick<
    UploadProps,
    "customRequest" | "beforeUpload" | "accept"
  > = {
    accept: "image/jpeg,image/png,image/webp,image/avif,image/*",
    beforeUpload: (file) => {
      const invalid = validateImageFile(file);
      if (invalid) {
        showNotice("error", invalid);
        return Upload.LIST_IGNORE;
      }
      return true;
    },
    customRequest: async (options) => {
      const { file, onSuccess, onError } = options;
      try {
        const raw = file as File;
        const url = await uploadImageFile(raw);
        onSuccess?.({ url });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Rasm serverga yuklanmadi";
        showNotice("error", message);
        onError?.(err instanceof Error ? err : new Error(message));
      }
    },
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const checkAge = (birthDate: Dayjs, startDate: Dayjs) => {
    const age = startDate.diff(birthDate, "year");

    if (age < 18) {
      showNotice(
        "error",
        "Bron qilish uchun kamida 18 yoshda bo'lishingiz kerak.",
      );
      return false;
    }

    return true;
  };

  const isProfilePhoto = (url?: string | null) =>
    isSameUpload(url, user?.companyLogoUrl) ||
    isSameUpload(url, user?.avatarUrl);

  const usableDocUrl = (url?: string | null) => {
    const v = url?.trim() || "";
    if (!v || isProfilePhoto(v)) return undefined;
    const resolved = resolveMediaUrl(v) || v;
    return isPersistedMediaUrl(resolved) || isPersistedMediaUrl(v)
      ? resolved
      : undefined;
  };

  // Oldin saqlangan foydalanuvchi ma'lumotlarini yuklash.
  useEffect(() => {
    if (!user?.id || profileLoadedRef.current) return;
    if (myBookings.isLoading) return;

    profileLoadedRef.current = true;

    const saved = loadRenterBookingProfile(user.id);
    const lastBooking = myBookings.data?.items?.[0];

    const { start, end } = defaultRentalWindow(minDays);

    const passportUrl =
      usableDocUrl(lastBooking?.passportImageUrl) ||
      usableDocUrl(saved?.passportImg);
    const licenseUrl =
      usableDocUrl(lastBooking?.licenseImageUrl) ||
      usableDocUrl(saved?.pravaImg);

    if (saved && (isProfilePhoto(saved.passportImg) || isProfilePhoto(saved.pravaImg))) {
      saveRenterBookingProfile(user.id, {
        passportImg: isProfilePhoto(saved.passportImg) ? "" : saved.passportImg,
        pravaImg: isProfilePhoto(saved.pravaImg) ? "" : saved.pravaImg,
      });
    }

    const savedPassportFile = savedUpload(
      passportUrl,
      "Pasport",
      "saved-passport-image",
    );
    const savedLicenseFile = savedUpload(
      licenseUrl,
      "Haydovchilik guvohnomasi",
      "saved-license-image",
    );

    setPassportList(savedPassportFile);
    setFileList(savedLicenseFile);

    form.setFieldsValue({
      phone: formatUzPhoneDisplay(
        saved?.phone || lastBooking?.phone || user.phone || "",
      ),
      birthDate: saved?.birthDate
        ? dayjs(saved.birthDate)
        : lastBooking?.birthDate
          ? dayjs(lastBooking.birthDate)
          : undefined,
      startAt: form.getFieldValue("startAt") ?? start,
      endAt: form.getFieldValue("endAt") ?? end,
      passportImg: savedPassportFile,
      pravaImg: savedLicenseFile,
    });
  }, [user, form, minDays, myBookings.isLoading, myBookings.data]);

  useEffect(() => {
    if (!apiCar) return;

    const start = form.getFieldValue("startAt") as Dayjs | undefined;
    const end = form.getFieldValue("endAt") as Dayjs | undefined;
    const { start: todayStart, end: todayEnd } = defaultRentalWindow(minDays);

    if (!start) {
      form.setFieldsValue({ startAt: todayStart, endAt: todayEnd });
      return;
    }

    if (!end || bookingDayCount(start, end) < minDays) {
      form.setFieldValue("endAt", start.add(minDays, "day"));
    }
  }, [apiCar, form, minDays]);

  // Mobil klaviatura holatini aniqlash.
  useEffect(() => {
    const vv = window.visualViewport;

    if (!vv) return;

    const isDatePickerUi = () => {
      const el = document.activeElement;
      if (
        el instanceof Element &&
        el.closest(".ant-picker, .rent-picker-wrap, .rent-nk, .rent-picker-popup")
      ) {
        return true;
      }

      return Boolean(
        document.querySelector(
          ".rent-picker-popup.ant-picker-dropdown:not(.ant-picker-dropdown-hidden), .rent-picker-backdrop, .rent-nk-menu",
        ),
      );
    };

    const sync = () => {
      if (isDatePickerUi()) {
        setKeyboardInset(0);
        document.body.classList.remove("keyboard-open");
        return;
      }

      const inset = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );

      setKeyboardInset(inset);
      document.body.classList.toggle("keyboard-open", inset > 80);
    };

    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);

    window.addEventListener("focusin", sync);
    window.addEventListener("focusout", sync);

    sync();

    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);

      window.removeEventListener("focusin", sync);
      window.removeEventListener("focusout", sync);

      document.body.classList.remove("keyboard-open");
    };
  }, []);

  const scrollFieldIntoView = (
    e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const el = e.target;

    window.setTimeout(() => {
      el.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }, 280);
  };

  const goToBronlarim = () => {
    router.replace(BRONLARIM_PATH);
  };

  const onFinish = async (values: BookingFormValues) => {
    if (submitted || submitLockRef.current) {
      if (submitted) goToBronlarim();
      return;
    }

    if (!carId) {
      showNotice("error", "Mashina topilmadi");
      return;
    }

    if (isRented) {
      showNotice("error", "Bu mashina hozir ijarada");
      return;
    }

    if (!values.startAt || !values.endAt) {
      showNotice("error", "Ijara muddatini tanlang");
      return;
    }

    if (!values.endAt.isAfter(values.startAt)) {
      showNotice(
        "error",
        "Qaytarish vaqti olish vaqtidan keyin bo'lishi kerak",
      );
      return;
    }

    if (bookingDayCount(values.startAt, values.endAt) < minDays) {
      showNotice(
        "error",
        `Bu mashina kamida ${minDays} kunga ijaraga beriladi`,
      );
      return;
    }

    if (overlapsBusy(values.startAt, values.endAt, busyRanges)) {
      showNotice(
        "error",
        "Tanlangan sanalarda mashina band — boshqa sanalarni tanlang",
      );
      return;
    }

    if (!values.birthDate || !values.birthDate.isValid()) {
      showNotice("error", "Tug'ilgan kuningizni kiriting");
      return;
    }

    if (!checkAge(values.birthDate, values.startAt)) {
      return;
    }

    if (values.birthDate.isAfter(minimumBirthDate)) {
      showNotice(
        "error",
        "Bron qilish uchun kamida 18 yoshda bo'lishingiz kerak.",
      );
      return;
    }

    const resolveDocUrl = async (
      list: UploadFile[],
      emptyMessage: string,
      failMessage: string,
    ) => {
      const item = list[0];
      const raw = fileFromUpload(item);
      if (raw) {
        const invalid = validateImageFile(raw);
        if (invalid) throw new Error(invalid);
        const uploaded = await uploadImageFile(raw);
        if (!isPersistedMediaUrl(uploaded)) throw new Error(failMessage);
        return uploaded;
      }

      const existing = persistedUrlFromUpload(item);
      if (existing) return existing;

      const preview = typeof item?.url === "string" ? item.url : "";
      if (preview.startsWith("blob:") || preview.startsWith("data:")) {
        const blob = await fetch(preview).then((res) => res.blob());
        const file = new File(
          [blob],
          item?.name || "document.jpg",
          { type: blob.type || "image/jpeg" },
        );
        const uploaded = await uploadImageFile(file);
        if (!isPersistedMediaUrl(uploaded)) throw new Error(failMessage);
        return uploaded;
      }

      throw new Error(emptyMessage);
    };

    if (passportList.length === 0) {
      showNotice("error", "Pasport rasmini yuklang");
      return;
    }

    if (fileList.length === 0) {
      showNotice("error", "Haydovchilik guvohnomasi rasmini yuklang");
      return;
    }

    const { firstName, lastName } = splitName(user?.fullName);

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const passportImageUrl = await resolveDocUrl(
        passportList,
        "Pasport rasmini yuklang",
        "Pasport rasmi yuklanmadi",
      );
      const licenseImageUrl = await resolveDocUrl(
        fileList,
        "Haydovchilik guvohnomasi rasmini yuklang",
        "Guvohnoma rasmi yuklanmadi",
      );

      const phoneE164 = toE164Uz(values.phone);

      await createBooking.mutateAsync({
        carId,
        firstName,
        lastName,
        birthDate: values.birthDate.format("YYYY-MM-DD"),
        phone: phoneE164,
        passportImageUrl,
        startAt: values.startAt.toDate().toISOString(),
        endAt: values.endAt.toDate().toISOString(),
        comment: values.comment?.trim() || undefined,
        licenseImageUrl,
      });

      if (user?.id) {
        saveRenterBookingProfile(user.id, {
          firstName,
          lastName,
          birthDate: values.birthDate.format("YYYY-MM-DD"),
          phone: phoneE164,
          passportImg: isProfilePhoto(passportImageUrl)
            ? ""
            : passportImageUrl,
          pravaImg: isProfilePhoto(licenseImageUrl) ? "" : licenseImageUrl,
        });
      }

      setSubmitted(true);

      showNotice(
        "success",
        "Bron yuborildi! Kompaniya tasdiqlagach faol bo'ladi.",
        0,
      );

      form.resetFields();
      setPassportList([]);
      setFileList([]);

      // Success xabari ko'rinishi uchun navigatsiyadan oldin kutamiz.
      window.setTimeout(goToBronlarim, 1800);
    } catch (error: unknown) {
      submitLockRef.current = false;
      setSubmitting(false);

      showNotice(
        "error",
        getApiErrorMessage(error, "Bron qilishda xatolik yuz berdi"),
        0,
      );
    }
  };

  if (showCarSkeleton) {
    return <BookingSkeleton />;
  }

  if (isRented) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#f4f6f5] px-4">
        <div
          className={`w-full max-w-md rounded-2xl border p-6 text-center ${
            isUnderReview
              ? "border-[#f0d9a0] bg-[#fff8e8]"
              : "border-[#b7d7f0] bg-[#e7f3ff]"
          }`}
        >
          <h1
            className={`text-xl font-bold ${
              isUnderReview ? "text-[#b8860b]" : "text-[#1d6fb8]"
            }`}
          >
            {isUnderReview ? t("own.review") : t("book.nowRented")}
          </h1>

          <p
            className={`mt-2 text-sm ${
              isUnderReview ? "text-[#8a6a20]" : "text-[#3d6f9a]"
            }`}
          >
            {isUnderReview
              ? t("car.waitConfirm")
              : t("book.cantNow")}
          </p>

          <Button
            type="primary"
            className="!mt-5 !h-11 !rounded-full !border-0 !bg-[#00863e]"
            onClick={() => router.push(carId ? `/cars/${carId}` : "/cars")}
          >
            {t("book.back")}
          </Button>
        </div>
      </div>
    );
  }

  const shellStyle: CSSProperties | undefined = keyboardOpen
    ? { bottom: keyboardInset }
    : undefined;

  return (
    <div className="rent-bron-page">
      <div className="rent-bron-shell" style={shellStyle}>
        <div className="rent-bron-head">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="rent-bron-kicker">{t("book.kicker")}</p>
              <h1 className="rent-bron-title">{carTitle}</h1>
            </div>

            <span className="rent-bron-badge shrink-0">{t("book.instant")}</span>
          </div>

          <p className="rent-bron-sub">
            {t("book.subtitle")}
          </p>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          onValuesChange={(changed, all) => {
            const start = all.startAt as Dayjs | undefined;
            if (!changed.startAt || !start?.isValid()) return;
            const end = all.endAt as Dayjs | undefined;
            if (!end || bookingDayCount(start, end) < minDays) {
              form.setFieldValue("endAt", start.add(minDays, "day"));
            }
          }}
          onFinishFailed={({ errorFields }) => {
            const firstError = errorFields[0];
            const msg =
              firstError?.errors?.[0] || "Majburiy maydonlarni to'ldiring";

            showNotice("error", msg, 5000);

            window.setTimeout(() => {
              const firstInvalid = document.querySelector<HTMLElement>(
                ".rent-bron-form .ant-form-item-has-error",
              );

              firstInvalid?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
            }, 120);
          }}
          requiredMark={false}
          size="middle"
          validateTrigger={["onBlur", "onSubmit"]}
          className="rent-bron-form"
        >
          <div ref={scrollRef} className="rent-bron-scroll">
            {/* SHAXSIY MA'LUMOT */}
            <section className="rent-bron-card">
              <h2 className="rent-bron-card__title">
                {t("book.personal")}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* TELEFON */}
                <Form.Item
                  name="phone"
                  label={t("book.phone")}
                  validateTrigger={["onChange", "onBlur", "onSubmit"]}
                  className="sm:col-span-2"
                  getValueFromEvent={(e) =>
                    formatUzPhoneDisplay(e?.target?.value ?? "")
                  }
                  normalize={(v) =>
                    formatUzPhoneDisplay(String(v ?? ""))
                  }
                  rules={[
                    {
                      required: true,
                      message: t("book.phoneReq"),
                    },
                    {
                      validator: async (_, value: string) => {
                        if (!value) return;

                        if (!uzPhoneComplete(value)) {
                          throw new Error("Masalan: 90 123 45 67");
                        }
                      },
                    },
                  ]}
                >
                  <Input
                    prefix={
                      <span className="text-[#6d7a73]">
                        <PhoneOutlined className="mr-1" />
                        +998
                      </span>
                    }
                    placeholder="90 123 45 67"
                    maxLength={12}
                    inputMode="numeric"
                    className="rent-bron-input"
                    onFocus={scrollFieldIntoView}
                  />
                </Form.Item>

                {/* TUG'ILGAN SANA */}
                <Form.Item
                  name="birthDate"
                  label={t("book.birth")}
                  className="sm:col-span-2"
                  rules={[
                    {
                      required: true,
                      message: "Tug'ilgan kuningizni kiriting",
                    },
                    {
                      validator: async (_, value: Dayjs | undefined) => {
                        if (!value) return;

                        if (!value.isValid()) {
                          throw new Error("Sanani to'g'ri kiriting");
                        }

                        if (value.isAfter(minimumBirthDate)) {
                          throw new Error(
                            "Bron qilish uchun kamida 18 yoshda bo'lishingiz kerak",
                          );
                        }
                      },
                    },
                  ]}
                >
                  <AppDatePicker
                    className="w-full rent-bron-input"
                    placeholder={t("book.birthPh")}
                    allowClear={false}
                    format="DD.MM.YYYY"
                    yearMin={1920}
                    yearMax={minimumBirthDate.year()}
                    disabledDate={(date) =>
                      date.isAfter(minimumBirthDate)
                    }
                  />
                </Form.Item>
              </div>

              <Form.Item
                name="passportImg"
                label={t("book.passport")}
                required
                valuePropName="fileList"
                getValueFromEvent={(e) =>
                  Array.isArray(e) ? e : e?.fileList
                }
                rules={[
                  {
                    validator: async () => {
                      if (passportList.length === 0) {
                        throw new Error("Pasport rasmini yuklang");
                      }
                    },
                  },
                ]}
              >
                <Upload
                  listType="picture-card"
                  maxCount={1}
                  fileList={passportList}
                  className="rent-bron-upload"
                  {...docUploadProps}
                  onChange={({ fileList: next }) => {
                    const one = withUploadUrl(next);
                    setPassportList(one);
                    form.setFieldValue("passportImg", one);
                    form.validateFields(["passportImg"]).catch(() => {});
                  }}
                >
                  {passportList.length < 1 && (
                    <div className="rent-bron-upload__hint">
                      <CloudUploadOutlined className="text-lg text-[#00863e]" />
                      <span className="text-[12px] font-medium text-[#3f4b44]">
                        {t("book.passportUpload")}
                      </span>
                      <span className="text-[10px] text-[#8d9892]">
                        JPEG, PNG, WebP · max 8 MB
                      </span>
                    </div>
                  )}
                </Upload>
              </Form.Item>

              <Form.Item
                name="pravaImg"
                label={t("book.license")}
                required
                className="!mb-0"
                valuePropName="fileList"
                getValueFromEvent={(e) =>
                  Array.isArray(e) ? e : e?.fileList
                }
                rules={[
                  {
                    validator: async () => {
                      if (fileList.length === 0) {
                        throw new Error("Guvohnoma rasmini yuklang");
                      }
                    },
                  },
                ]}
              >
                <Upload
                  listType="picture-card"
                  maxCount={1}
                  fileList={fileList}
                  className="rent-bron-upload"
                  {...docUploadProps}
                  onChange={({ fileList: next }) => {
                    const one = withUploadUrl(next);
                    setFileList(one);
                    form.setFieldValue("pravaImg", one);
                    form.validateFields(["pravaImg"]).catch(() => {});
                  }}
                >
                  {fileList.length < 1 && (
                    <div className="rent-bron-upload__hint">
                      <CloudUploadOutlined className="text-lg text-[#00863e]" />

                      <span className="text-[12px] font-medium text-[#3f4b44]">
                        {t("book.photoUpload")}
                      </span>

                      <span className="text-[10px] text-[#8d9892]">
                        JPEG, PNG, WebP · max 8 MB
                      </span>
                    </div>
                  )}
                </Upload>
              </Form.Item>
            </section>

            {/* IJARA MUDDATI */}
            <section className="rent-bron-card">
              <h2 className="rent-bron-card__title">
                {t("book.period")}
              </h2>
              <p className="mb-2 text-xs text-[#6d7a73]">
                {t("book.minDays", { n: minDays })}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <Form.Item
                  name="startAt"
                  label={t("book.start")}
                  trigger="onChange"
                  validateTrigger={["onChange", "onSubmit"]}
                  rules={[
                    {
                      required: true,
                      message: "Tanlang",
                    },
                  ]}
                >
                  <BookingDateField
                    placeholder={t("book.day")}
                    suffixIcon={<CalendarOutlined />}
                    className="rent-bron-input"
                    disabledDate={(date) =>
                      date.isBefore(dayjs().startOf("day")) ||
                      dayTouchesBusy(date, busyRanges)
                    }
                  />
                </Form.Item>

                <Form.Item
                  name="endAt"
                  label={t("book.end")}
                  trigger="onChange"
                  validateTrigger={["onChange", "onSubmit"]}
                  dependencies={["startAt"]}
                  rules={[
                    {
                      required: true,
                      message: "Tanlang",
                    },
                    ({ getFieldValue }) => ({
                      validator(_, value: Dayjs | undefined) {
                        const start = getFieldValue("startAt") as
                          | Dayjs
                          | undefined;

                        if (!value || !start) {
                          return Promise.resolve();
                        }

                        if (!value.isAfter(start)) {
                          return Promise.reject(
                            new Error(
                              "Qaytarish sanasi keyinroq bo'lishi kerak",
                            ),
                          );
                        }

                        if (bookingDayCount(start, value) < minDays) {
                          return Promise.reject(
                            new Error(`Kamida ${minDays} kun`),
                          );
                        }

                        return Promise.resolve();
                      },
                    }),
                  ]}
                >
                  <BookingDateField
                    placeholder={t("book.day")}
                    suffixIcon={<CalendarOutlined />}
                    className="rent-bron-input"
                    disabledDate={(date) => {
                      const start = form.getFieldValue("startAt") as
                        | Dayjs
                        | undefined;

                      const min =
                        start?.startOf("day") ?? dayjs().startOf("day");

                      if (date.isBefore(min.add(minDays, "day"))) {
                        return true;
                      }

                      if (
                        start &&
                        overlapsBusy(
                          start,
                          date
                            .hour(start.hour())
                            .minute(start.minute())
                            .second(0)
                            .millisecond(0),
                          busyRanges,
                        )
                      ) {
                        return true;
                      }

                      return dayTouchesBusy(date, busyRanges);
                    }}
                  />
                </Form.Item>
              </div>

              <div className="rent-time-section">
                <div className="rent-time-section__label">{t("book.time")}</div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rent-time-field">
                    <span className="rent-time-field__label">{t("book.pickup")}</span>

                    <RentTimeBoxes
                      hour={startAt?.hour() ?? 12}
                      minute={startAt?.minute() ?? 0}
                      onChange={(h, m) =>
                        setTimeOnField("startAt", startAt, h, m)
                      }
                    />
                  </div>

                  <div className="rent-time-field">
                    <span className="rent-time-field__label">
                      {t("book.dropoff")}
                    </span>

                    <RentTimeBoxes
                      hour={endAt?.hour() ?? 12}
                      minute={endAt?.minute() ?? 0}
                      onChange={(h, m) =>
                        setTimeOnField("endAt", endAt, h, m)
                      }
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* IZOH */}
            <section className="rent-bron-card !pb-2">
              <Form.Item
                name="comment"
                label={t("book.comment")}
                className="!mb-0"
              >
                <Input
                  placeholder={t("book.commentPh")}
                  maxLength={200}
                  className="rent-bron-input"
                  onFocus={scrollFieldIntoView}
                />
              </Form.Item>
            </section>
          </div>

          {/* YUBORISH TUGMASI — xato navbar ostida qolmasin */}
          <div className="rent-bron-footer">
            {notice && (
              <div
                role="alert"
                aria-live="polite"
                className="rent-bron-footer-notice"
                data-type={notice.type}
              >
                <span className="rent-bron-footer-notice__dot" />
                <span className="rent-bron-footer-notice__text">
                  {notice.text}
                </span>
                <button
                  type="button"
                  aria-label="Xabarni yopish"
                  onClick={() => setNotice(null)}
                  className="rent-bron-footer-notice__close"
                >
                  ×
                </button>
              </div>
            )}

            <Button
              htmlType={submitted ? "button" : "submit"}
              type="primary"
              block
              loading={isLoading}
              disabled={isLoading}
              onClick={() => {
                if (submitted) {
                  goToBronlarim();
                  return;
                }
                form.submit();
              }}
              className="rent-bron-submit"
              {...touchSubmitButtonProps({
                disabled: isLoading,
                onSubmit: () => {
                  if (submitted) {
                    goToBronlarim();
                    return;
                  }

                  form.submit();
                },
              })}
            >
              {submitted ? t("sidebar.myBookings") : t("book.submit")}
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
}