
"use client";

import { App, Button, Form, Input, Upload, type UploadFile } from "antd";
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
  AppDateTimePicker,
  RentTimeBoxes,
} from "@/src/components/AppDatePicker";

type BookingFormValues = {
  phone: string;
  passportNumber: string;
  birthDate: Dayjs;
  startAt: Dayjs;
  endAt: Dayjs;
  comment?: string;
  pravaImg?: UploadFile[];
};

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
  const { message } = App.useApp();

  const [form] = Form.useForm<BookingFormValues>();

  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);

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

  const showCarSkeleton =
    carLoading && !carFetched && !carError;

  const isLoading = submitting || createBooking.isPending;

  const carTitle = apiCar
    ? `${apiCar.brand} ${apiCar.model}`
    : "Mashina bron qilish";

  const keyboardOpen = keyboardInset > 80;

  const startAt = Form.useWatch("startAt", form) as
    | Dayjs
    | undefined;

  const endAt = Form.useWatch("endAt", form) as
    | Dayjs
    | undefined;

  // Foydalanuvchining 18 yoshga to'lishi uchun oxirgi ruxsat etilgan sana.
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

  const checkAge = (birthDate: Dayjs, startDate: Dayjs) => {
    const age = startDate.diff(birthDate, "year");

    if (age < 18) {
      message.error(
        "Bron qilish uchun kamida 18 yoshda bo'lishingiz kerak.",
      );
      return false;
    }

    return true;
  };

  // PROFIL MA'LUMOTLARINI VA OLDIN SAQLANGAN GUVOHNOMANI YUKLASH
  useEffect(() => {
    if (!user?.id || profileLoadedRef.current) return;

    profileLoadedRef.current = true;

    const saved = loadRenterBookingProfile(user.id);

    const start = dayjs()
      .add(1, "day")
      .hour(12)
      .minute(0)
      .second(0);

    const end = start.add(1, "day");

    // Avval yuklangan guvohnoma rasmi mavjud bo'lsa,
    // uni Upload ichida avtomatik ko'rsatamiz.
    const savedLicenseFile: UploadFile[] = saved?.pravaImg
      ? [
          {
            uid: "saved-license-image",
            name: "Haydovchilik guvohnomasi",
            status: "done",
            url: saved.pravaImg,
          },
        ]
      : [];

    setFileList(savedLicenseFile);

    form.setFieldsValue({
      phone: formatUzPhoneDisplay(saved?.phone || user.phone || ""),
      birthDate: saved?.birthDate
        ? dayjs(saved.birthDate)
        : undefined,
      passportNumber: saved?.passportNumber || undefined,

      startAt: form.getFieldValue("startAt") ?? start,
      endAt: form.getFieldValue("endAt") ?? end,

      pravaImg: savedLicenseFile,
    });
  }, [user, form]);

  // MOBIL KLAVIATURA HOLATI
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
      message.error("Mashina topilmadi");
      return;
    }

    if (isRented) {
      message.error("Bu mashina hozir ijarada");
      return;
    }

    if (!values.startAt || !values.endAt) {
      message.error("Ijara muddatini tanlang");
      return;
    }

    if (!values.endAt.isAfter(values.startAt)) {
      message.error("Qaytarish vaqti olish vaqtidan keyin bo'lishi kerak");
      return;
    }

    if (!values.birthDate || !values.birthDate.isValid()) {
      message.error("Tug'ilgan kuningizni kiriting");
      return;
    }

    if (!checkAge(values.birthDate, values.startAt)) {
      return;
    }

    // 18 yoshdan kichik foydalanuvchi sanasini ham tekshiramiz.
    if (values.birthDate.isAfter(minimumBirthDate)) {
      message.error("Bron qilish uchun kamida 18 yoshda bo'lishingiz kerak.");
      return;
    }

    const raw = fileList[0]?.originFileObj as File | undefined;

    const existingUrl =
      typeof fileList[0]?.url === "string"
        ? fileList[0].url
        : undefined;

    if (!raw && !existingUrl) {
      message.error("Haydovchilik guvohnomasi rasmini yuklang");
      return;
    }

    if (raw) {
      if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(raw.type)) {
        message.error("Faqat JPEG, PNG, WebP yoki AVIF formatidagi rasm");
        return;
      }

      if (raw.size > 8 * 1024 * 1024) {
        message.error("Rasm 8 MB dan oshmasin");
        return;
      }
    }

    const { firstName, lastName } = splitName(user?.fullName);

    submitLockRef.current = true;
    setSubmitting(true);

    try {
      // Yangi rasm bo'lsa serverga yuklaymiz.
      // Eski rasm bo'lsa avvalgi URL'dan foydalanamiz.
      let licenseImageUrl = existingUrl;

      if (raw) {
        licenseImageUrl = await uploadImageFile(raw);
      }

      if (!licenseImageUrl) {
        throw new Error("Guvohnoma rasmi yuklanmadi");
      }

      const phoneE164 = toE164Uz(values.phone);

      await createBooking.mutateAsync({
        carId,
        firstName,
        lastName,
        birthDate: values.birthDate.format("YYYY-MM-DD"),
        phone: phoneE164,
        passportNumber: values.passportNumber.trim(),
        startAt: values.startAt.toDate().toISOString(),
        endAt: values.endAt.toDate().toISOString(),
        comment: values.comment?.trim() || undefined,
        licenseImageUrl,
      });

      // BRON MUVAFFAQIYATLI YUBORILGANDAN KEYIN
      // GUVOHNOMA VA SHAXSIY MA'LUMOTLARNI SAQLAYMIZ.
      if (user?.id) {
        saveRenterBookingProfile(user.id, {
          firstName,
          lastName,
          birthDate: values.birthDate.format("YYYY-MM-DD"),
          phone: phoneE164,
          passportNumber: values.passportNumber.trim(),
          pravaImg: licenseImageUrl,
        });
      }

      setSubmitted(true);

      message.success(
        "Bron yuborildi! Kompaniya tasdiqlagach faol bo'ladi.",
      );

      form.resetFields();
      setFileList([]);

      goToBronlarim();
    } catch (error: unknown) {
      submitLockRef.current = false;
      setSubmitting(false);

      message.error(
        getApiErrorMessage(error, "Bron qilishda xatolik yuz berdi"),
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
                <Form.Item
                  name="phone"
                  label="Telefon"
                  className="sm:col-span-2"
                  getValueFromEvent={(e) =>
                    formatUzPhoneDisplay(e?.target?.value ?? "")
                  }
                  normalize={(v) => formatUzPhoneDisplay(String(v ?? ""))}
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

                <Form.Item
                  name="passportNumber"
                  label="Pasport"
                  className="sm:col-span-2"
                  rules={[
                    {
                      required: true,
                      message: "Pasport kiriting",
                    },
                    {
                      pattern: /^[A-Z]{2}\d{7}$/,
                      message: "AA1234567",
                    },
                  ]}
                  normalize={(value) => value?.toUpperCase()}
                >
                  <Input
                    placeholder="AA1234567"
                    maxLength={9}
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
                  <BookingDateField
                    className="w-full rent-bron-input"
                    placeholder="Tug'ilgan kuningiz"
                    disabledDate={(date) =>
                      date.isAfter(minimumBirthDate)
                    }
                  />
                </Form.Item>
              </div>

              {/* GUVOHNOMA RASMI */}
              <Form.Item
                name="pravaImg"
                label="Haydovchilik guvohnomasi"
                required
                className="!mb-0"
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
                    if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type)) {
                      message.error("Faqat JPEG, PNG, WebP yoki AVIF");
                      return Upload.LIST_IGNORE;
                    }

                    if (file.size > 8 * 1024 * 1024) {
                      message.error("Rasm 8 MB dan oshmasin");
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
                      date.isBefore(dayjs().startOf("day"))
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

                        if (!value || !start) return Promise.resolve();

                        if (value.isAfter(start)) {
                          return Promise.resolve();
                        }

                        return Promise.reject(
                          new Error("Qaytarish sanasi keyinroq bo'lishi kerak"),
                        );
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

                      return date.isBefore(min);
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

          {/* SUBMIT */}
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
    </div>
  );
}
