"use client";

import { Button, Form, Input, Upload, type UploadFile } from "antd";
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

import { useCreateBooking } from "@/src/hooks/use-bookings";
import { touchSubmitButtonProps } from "@/src/lib/touch-submit";
import { useCar } from "@/src/hooks/use-cars";
import { uploadImageFile } from "@/src/lib/upload-media";
import { getApiErrorMessage } from "@/src/lib/api-error";
import { useUser } from "@/src/constants/UseMeContext";
import { brandLabel } from "@/src/lib/media";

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

const IMAGE_MIME = /^image\/(jpeg|jpg|png|webp|avif)$/i;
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

function firstFreeWindow(minDays: number, ranges: BusyRange[]) {
  let start = dayjs()
    .add(1, "day")
    .hour(12)
    .minute(0)
    .second(0)
    .millisecond(0);

  for (let i = 0; i < 366; i += 1) {
    const end = start.add(minDays, "day");
    if (!overlapsBusy(start, end, ranges)) {
      return { start, end };
    }
    start = start.add(1, "day");
  }

  return { start, end: start.add(minDays, "day") };
}

function dayTouchesBusy(date: Dayjs, ranges: BusyRange[]) {
  return overlapsBusy(date.startOf("day"), date.endOf("day"), ranges);
}

function savedUpload(
  url: string | undefined,
  name: string,
  uid: string,
): UploadFile[] {
  if (!url) return [];
  return [{ uid, name, status: "done", url }];
}

function validateImageFile(file: File) {
  if (!IMAGE_MIME.test(file.type)) {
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

  const {
    data: apiCar,
    isLoading: carLoading,
    isError: carError,
    isFetched: carFetched,
  } = useCar(carId || undefined);

  const isRented = Boolean(apiCar?.isRented);

  const showCarSkeleton = carLoading && !carFetched && !carError;
  const isLoading = submitting || createBooking.isPending;

  const minDays = Math.max(1, Number(apiCar?.minDays) || 1);
  const busyRanges = apiCar?.busyRanges ?? EMPTY_BUSY_RANGES;

  const carTitle = apiCar
    ? `${brandLabel(String(apiCar.brand))} ${apiCar.model}`
    : "Mashina bron qilish";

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

  // Oldin saqlangan foydalanuvchi ma'lumotlarini yuklash.
  useEffect(() => {
    if (!user?.id || profileLoadedRef.current) return;

    profileLoadedRef.current = true;

    const saved = loadRenterBookingProfile(user.id);

    const { start, end } = firstFreeWindow(minDays, []);

    const savedPassportFile = savedUpload(
      saved?.passportImg,
      "Pasport",
      "saved-passport-image",
    );
    const savedLicenseFile = savedUpload(
      saved?.pravaImg,
      "Haydovchilik guvohnomasi",
      "saved-license-image",
    );

    setPassportList(savedPassportFile);
    setFileList(savedLicenseFile);

    form.setFieldsValue({
      phone: formatUzPhoneDisplay(saved?.phone || user.phone || ""),
      birthDate: saved?.birthDate ? dayjs(saved.birthDate) : undefined,
      startAt: form.getFieldValue("startAt") ?? start,
      endAt: form.getFieldValue("endAt") ?? end,
      passportImg: savedPassportFile,
      pravaImg: savedLicenseFile,
    });
  }, [user, form, minDays]);

  useEffect(() => {
    if (!apiCar) return;

    const start = form.getFieldValue("startAt") as Dayjs | undefined;
    const end = form.getFieldValue("endAt") as Dayjs | undefined;

    if (!start) {
      const next = firstFreeWindow(minDays, busyRanges);
      form.setFieldsValue({ startAt: next.start, endAt: next.end });
      return;
    }

    const nextEnd =
      !end || bookingDayCount(start, end) < minDays
        ? start.add(minDays, "day")
        : end;

    if (overlapsBusy(start, nextEnd, busyRanges)) {
      const next = firstFreeWindow(minDays, busyRanges);
      form.setFieldsValue({ startAt: next.start, endAt: next.end });
      return;
    }

    if (!end || bookingDayCount(start, end) < minDays) {
      form.setFieldValue("endAt", nextEnd);
    }
  }, [apiCar, form, minDays]);

  // Mobil klaviatura holatini aniqlash.
  useEffect(() => {
    const vv = window.visualViewport;

    if (!vv) return;

    const sync = () => {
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
      const raw = list[0]?.originFileObj as File | undefined;
      const existingUrl =
        typeof list[0]?.url === "string" ? list[0].url : undefined;

      if (!raw && !existingUrl) {
        throw new Error(emptyMessage);
      }

      if (raw) {
        const invalid = validateImageFile(raw);
        if (invalid) throw new Error(invalid);
        const uploaded = await uploadImageFile(raw);
        if (!uploaded) throw new Error(failMessage);
        return uploaded;
      }

      return existingUrl as string;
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
          passportImg: passportImageUrl,
          pravaImg: licenseImageUrl,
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
        <div className="w-full max-w-md rounded-2xl border border-[#b7d7f0] bg-[#e7f3ff] p-6 text-center">
          <h1 className="text-xl font-bold text-[#1d6fb8]">
            Hozir ijarada
          </h1>

          <p className="mt-2 text-sm text-[#3d6f9a]">
            Bu mashinani hozircha bron qilib bo'lmaydi.
          </p>

          <Button
            type="primary"
            className="!mt-5 !h-11 !rounded-full !border-0 !bg-[#00863e]"
            onClick={() => router.push(carId ? `/cars/${carId}` : "/cars")}
          >
            Orqaga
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
              <p className="rent-bron-kicker">Bron qilish</p>
              <h1 className="rent-bron-title">{carTitle}</h1>
            </div>

            <span className="rent-bron-badge shrink-0">Darhol</span>
          </div>

          <p className="rent-bron-sub">
            Bron yuborilgach kompaniya tasdiqlashini kutadi.
          </p>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          onFinishFailed={({ errorFields }) => {
            const firstError = errorFields[0];
            const fieldName = firstError?.name?.[0];

            window.setTimeout(() => {
              const firstInvalid = document.querySelector<HTMLElement>(
                ".rent-bron-form .ant-form-item-has-error",
              );

              firstInvalid?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });

              const input = firstInvalid?.querySelector<HTMLElement>(
                "input, textarea, button",
              );

              input?.focus({ preventScroll: true });

              if (fieldName) {
                const label = firstInvalid
                  ?.querySelector(".ant-form-item-label")
                  ?.textContent?.trim();

                showNotice(
                  "error",
                  label
                    ? `${label} maydonini to'ldiring`
                    : "Majburiy maydonlarni to'ldiring",
                );
              }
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
                Shaxsiy ma'lumot
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* TELEFON */}
                <Form.Item
                  name="phone"
                  label="Telefon"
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
                      message: "Telefon kiriting",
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
                  label="Tug'ilgan kun"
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
                    placeholder="Tug'ilgan kuningiz"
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
                label="Pasport rasmi (majburiy)"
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
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  maxCount={1}
                  fileList={passportList}
                  className="rent-bron-upload"
                  beforeUpload={(file) => {
                    const invalid = validateImageFile(file);
                    if (invalid) {
                      showNotice("error", invalid);
                      return Upload.LIST_IGNORE;
                    }
                    return false;
                  }}
                  onChange={({ fileList: next }) => {
                    const one = next.slice(-1);
                    setPassportList(one);
                    form.setFieldValue("passportImg", one);
                    form.validateFields(["passportImg"]).catch(() => {});
                  }}
                >
                  {passportList.length < 1 && (
                    <div className="rent-bron-upload__hint">
                      <CloudUploadOutlined className="text-lg text-[#00863e]" />
                      <span className="text-[12px] font-medium text-[#3f4b44]">
                        Pasport yuklash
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
                label="Haydovchilik guvohnomasi (majburiy)"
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
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  maxCount={1}
                  fileList={fileList}
                  className="rent-bron-upload"
                  beforeUpload={(file) => {
                    const invalid = validateImageFile(file);
                    if (invalid) {
                      showNotice("error", invalid);
                      return Upload.LIST_IGNORE;
                    }
                    return false;
                  }}
                  onChange={({ fileList: next }) => {
                    const one = next.slice(-1);

                    setFileList(one);
                    form.setFieldValue("pravaImg", one);
                    form.validateFields(["pravaImg"]).catch(() => {});
                  }}
                >
                  {fileList.length < 1 && (
                    <div className="rent-bron-upload__hint">
                      <CloudUploadOutlined className="text-lg text-[#00863e]" />

                      <span className="text-[12px] font-medium text-[#3f4b44]">
                        Rasm yuklash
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
                Ijara muddati
              </h2>
              <p className="mb-2 text-xs text-[#6d7a73]">
                Minimal muddat: {minDays} kun
              </p>

              <div className="grid grid-cols-2 gap-3">
                <Form.Item
                  name="startAt"
                  label="Olish sanasi"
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
                    placeholder="Kun"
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
                  label="Qaytarish sanasi"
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
                    placeholder="Kun"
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
                <div className="rent-time-section__label">Vaqt</div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rent-time-field">
                    <span className="rent-time-field__label">Olish</span>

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
                      Qaytarish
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
                label="Izoh (ixtiyoriy)"
                className="!mb-0"
              >
                <Input
                  placeholder="Qo'shimcha ma'lumot..."
                  maxLength={200}
                  className="rent-bron-input"
                  onFocus={scrollFieldIntoView}
                />
              </Form.Item>
            </section>
          </div>

          {/* YUBORISH TUGMASI */}
          <div className="rent-bron-footer">
            <Button
              htmlType={submitted ? "button" : "submit"}
              type="primary"
              block
              loading={isLoading}
              disabled={isLoading}
              onClick={submitted ? goToBronlarim : undefined}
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
              {submitted ? "Mening bronlarim" : "Bron yuborish"}
            </Button>
          </div>
        </Form>
      </div>

      {/* MOBIL KLAVIATURA USTIDA KO'RINADIGAN XABAR */}
      <style jsx global>{`
        .rent-bron-live-notice {
          position: fixed;
          left: 16px;
          right: 16px;
          z-index: 10050;
          display: flex;
          align-items: center;
          gap: 10px;
          width: min(560px, calc(100% - 32px));
          margin-inline: auto;
          padding: 13px 14px;
          border: 1px solid;
          border-radius: 14px;
          box-shadow: 0 8px 28px rgba(15, 23, 42, 0.16);
          font-size: 13px;
          font-weight: 600;
          line-height: 1.4;
          transition: bottom 120ms ease;
          pointer-events: auto;
        }

        .rent-bron-live-notice__dot {
          width: 8px;
          height: 8px;
          flex: 0 0 8px;
          border-radius: 999px;
          background: currentColor;
        }

        .rent-bron-live-notice__close {
          margin-left: auto;
          padding: 0 2px;
          font-size: 22px;
          line-height: 1;
          opacity: 0.7;
        }
      `}</style>

      {notice && (
        <div
          role="alert"
          aria-live="polite"
          className="rent-bron-live-notice"
          style={{
            bottom: `calc(${keyboardOpen ? keyboardInset : 0}px + env(safe-area-inset-bottom, 0px) + 14px)`,
            background:
              notice.type === "success"
                ? "#e8f7ed"
                : notice.type === "error"
                  ? "#fff0ef"
                  : "#eef5ff",
            color:
              notice.type === "success"
                ? "#147a3d"
                : notice.type === "error"
                  ? "#b42318"
                  : "#1756a9",
            borderColor:
              notice.type === "success"
                ? "#b8e3c7"
                : notice.type === "error"
                  ? "#ffc9c4"
                  : "#c8dcff",
          }}
        >
          <span className="rent-bron-live-notice__dot" />
          <span>{notice.text}</span>

          <button
            type="button"
            aria-label="Xabarni yopish"
            onClick={() => setNotice(null)}
            className="rent-bron-live-notice__close"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}