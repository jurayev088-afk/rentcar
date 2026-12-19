"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useUser } from "@/src/constants/UseMeContext";
import {
  UserOutlined,
  MailOutlined,
  PhoneOutlined,
  BankOutlined,
  SafetyCertificateOutlined,
  EditOutlined,
  LockOutlined,
  CameraOutlined,
} from "@ant-design/icons";
import { App, Form, Input } from "antd";
import { X } from "lucide-react";
import {
  useChangePassword,
  useUpdateMyCompany,
  useUpdateProfile,
} from "@/src/hooks/use-profile";
import { getErrorMessage } from "@/src/lib/get-error-message";
import { companyLogo, normalizePhoneInput } from "@/src/lib/media";
import { uploadImageFile } from "@/src/lib/upload-media";
import { useMyCompany } from "@/src/hooks/use-my-company";

function Sheet({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const prev = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
    };

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    const shouldAllowScroll = (target: EventTarget | null) => {
      const scroller = scrollerRef.current;
      return Boolean(
        scroller && target instanceof Node && scroller.contains(target),
      );
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!shouldAllowScroll(e.target)) e.preventDefault();
    };
    const onWheel = (e: WheelEvent) => {
      if (!shouldAllowScroll(e.target)) e.preventDefault();
    };

    window.addEventListener("keydown", onKey);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      html.style.overflow = prev.htmlOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.width = prev.bodyWidth;
      window.scrollTo(0, scrollY);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("wheel", onWheel);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100002] flex h-[100dvh] items-end justify-center overflow-hidden overscroll-none sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Yopish"
        className="absolute inset-0 bg-[#10251a]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative flex max-h-[min(92dvh,720px)] w-full max-w-[480px] flex-col overflow-hidden overscroll-none rounded-t-[28px] bg-white shadow-[0_-12px_40px_rgba(16,37,26,0.18)] sm:rounded-[28px] sm:shadow-[0_24px_60px_rgba(16,37,26,0.2)]">
        <div className="flex justify-center pt-2 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-[#d7e8dd]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-3 sm:px-6 sm:pt-5">
          <div className="min-w-0">
            <h2 className="m-0 text-lg font-extrabold tracking-tight text-[#1f2d25]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-1 text-sm leading-5 text-[#6d7a73]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f4f7f5] text-[#1f2d25]"
            aria-label="Yopish"
          >
            <X size={18} />
          </button>
        </div>
        <div
          ref={scrollerRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3 touch-pan-y sm:px-6 [-webkit-overflow-scrolling:touch]"
        >
          {children}
        </div>
        <div className="border-t border-[#eef2f0] bg-white px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 sm:px-6">
          {footer}
        </div>
      </div>
    </div>
  );
}

const fieldClass =
  "!h-12 !rounded-2xl !border-[#e5e9e7] !bg-[#f8fbf9] !px-3 !text-[15px] !text-[#1f2d25] hover:!border-[#b9dfc6] focus:!border-[#00863e]";

export default function Malumotlar() {
  const { message } = App.useApp();
  const { user } = useUser();
  const companyQuery = useMyCompany();
  const updateProfile = useUpdateProfile();
  const updateCompany = useUpdateMyCompany();
  const changePassword = useChangePassword();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const saving =
    updateProfile.isPending || updateCompany.isPending || uploadingLogo;
  const logoSrc =
    companyLogo(companyQuery.data?.logoUrl) ||
    companyLogo(user?.companyLogoUrl);

  const handleEdit = () => {
    form.setFieldsValue({
      fullName: user?.fullName,
      companyName: user?.companyName,
      email: user?.email,
      phone: user?.phone,
    });
    setOpen(true);
  };

  const handleSubmit = async (values: Record<string, string>) => {
    if (!user) return;
    try {
      await Promise.all([
        updateProfile.mutateAsync({
          fullName: values.fullName,
          email: values.email,
        }),
        updateCompany.mutateAsync({
          name: values.companyName,
          phone: normalizePhoneInput(values.phone),
          email: values.email,
        }),
      ]);
      message.success("Ma'lumotlar yangilandi!");
      setOpen(false);
      form.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error, "Ma'lumotlarni saqlab bo‘lmadi"));
    }
  };

  const handleLogoPick = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("Faqat rasm yuklash mumkin");
      return;
    }
    setUploadingLogo(true);
    try {
      const url = await uploadImageFile(file);
      await updateCompany.mutateAsync({ logoUrl: url });
      message.success("Kompaniya logosi saqlandi");
    } catch (error) {
      message.error(getErrorMessage(error, "Logoni yuklab bo‘lmadi"));
    } finally {
      setUploadingLogo(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleCancel = () => {
    setOpen(false);
    form.resetFields();
  };

  const handlePasswordSubmit = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    try {
      await changePassword.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      message.success("Parol muvaffaqiyatli o'zgartirildi!");
      passwordForm.resetFields();
      setPasswordOpen(false);
    } catch (error) {
      message.error(getErrorMessage(error, "Parolni o‘zgartirib bo‘lmadi"));
    }
  };

  const handlePasswordCancel = () => {
    passwordForm.resetFields();
    setPasswordOpen(false);
  };

  const phoneDisplay = user?.phone
    ? user.phone.startsWith("+")
      ? user.phone
      : `+998 ${user.phone}`
    : "Kiritilmagan";

  const userInfo = [
    {
      label: "To‘liq ism",
      value: user?.fullName || "Kiritilmagan",
      icon: <UserOutlined />,
    },
    {
      label: "Kompaniya nomi",
      value: user?.companyName || "Kiritilmagan",
      icon: <BankOutlined />,
    },
    {
      label: "Email manzil",
      value: user?.email || "Kiritilmagan",
      icon: <MailOutlined />,
    },
    {
      label: "Telefon raqam",
      value: phoneDisplay,
      icon: <PhoneOutlined />,
    },
    {
      label: "Hisob turi",
      value:
        user?.role === "OWNER"
          ? "Kompaniya egasi"
          : user?.role || "Kiritilmagan",
      icon: <SafetyCertificateOutlined />,
    },
  ];

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:flex-row sm:items-center sm:p-6">
        <div className="hidden lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
            Egasi kabineti
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
            Shaxsiy ma’lumotlar
          </h1>
          <p className="mt-1 text-sm text-[#2f3a34]">
            Hisobingiz va kompaniyangiz haqidagi ma’lumotlar
          </p>
        </div>

        <button
          type="button"
          onClick={handleEdit}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#00863e] px-5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(0,134,62,0.28)] hover:bg-[#006f35]"
        >
          <EditOutlined />
          Tahrirlash
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#e5e9e7] bg-white shadow-[0_8px_24px_rgba(16,37,26,0.03)]">
        <div className="bg-[linear-gradient(145deg,#0f2a1c,#165a36_55%,#00863e)] px-6 py-7 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingLogo}
              className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white/15 ring-2 ring-white/30"
              aria-label="Kompaniya logosini yuklash"
            >
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt=""
                  className="h-full w-full bg-white object-contain"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">
                  {user?.companyName?.charAt(0)?.toUpperCase() || "K"}
                </span>
              )}
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-black/45 py-1 text-[10px] text-white">
                <CameraOutlined />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={(event) =>
                void handleLogoPick(event.target.files?.[0])
              }
            />

            <div>
              <h2 className="text-xl font-bold text-white">
                {user?.companyName || "Kompaniya"}
              </h2>
              <p className="mt-1 text-sm text-white/75">
                {user?.fullName || "Foydalanuvchi"}
              </p>
              <span className="mt-2 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#b7f0c8]">
                {user?.role === "OWNER" ? "Kompaniya egasi" : user?.role}
              </span>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8">
          <div className="mb-5">
            <h3 className="font-bold text-[#1f2d25]">Asosiy ma’lumotlar</h3>
            <p className="mt-1 text-sm text-[#2f3a34]">
              Ro‘yxatdan o‘tishda kiritilgan ma’lumotlaringiz
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {userInfo.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-4 rounded-2xl border border-[#eef2f0] bg-[#f8fbf9] p-4 transition hover:border-[#d7e8dd] hover:bg-[#f6faf7]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-lg text-[#00863e] shadow-sm">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#2f3a34]">
                    {item.label}
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#1f2d25]">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.03)] sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf6ef] text-lg text-[#00863e]">
            <SafetyCertificateOutlined />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-[#1f2d25]">Hisob xavfsizligi</h3>
            <p className="mt-1 text-sm leading-6 text-[#2f3a34]">
              Hisobingiz xavfsizligi uchun parolingizni vaqti-vaqti bilan yangilab
              turishingiz tavsiya etiladi.
            </p>
            <button
              type="button"
              onClick={() => setPasswordOpen(true)}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-[#d7e8dd] bg-[#f6faf7] px-4 text-sm font-semibold text-[#00863e]"
            >
              <LockOutlined />
              Parolni o‘zgartirish
            </button>
          </div>
        </div>
      </div>

      <Sheet
        open={open}
        title="Ma’lumotlarni tahrirlash"
        subtitle="Ism, kompaniya, telefon va emailni yangilang."
        onClose={handleCancel}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="h-12 flex-1 rounded-2xl border border-[#e5e9e7] bg-white text-sm font-bold text-[#5a675f]"
            >
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => form.submit()}
              disabled={saving}
              className="h-12 flex-[1.2] rounded-2xl bg-[#00863e] text-sm font-extrabold text-white shadow-[0_8px_18px_rgba(0,134,62,0.28)] disabled:opacity-60"
            >
              {saving ? "Saqlanmoqda..." : "Saqlash"}
            </button>
          </div>
        }
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          className="rent-profile-edit"
        >
          <Form.Item
            name="fullName"
            label="To‘liq ism"
            rules={[{ required: true, message: "To‘liq ismni kiriting" }]}
          >
            <Input
              prefix={<UserOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="Abdulloh Jorayev"
            />
          </Form.Item>
          <Form.Item
            name="companyName"
            label="Kompaniya nomi"
            rules={[{ required: true, message: "Kompaniya nomini kiriting" }]}
          >
            <Input
              prefix={<BankOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="RentCar"
            />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email manzil"
            rules={[
              { required: true, message: "Emailni kiriting" },
              { type: "email", message: "Email noto‘g‘ri" },
            ]}
          >
            <Input
              prefix={<MailOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="example@gmail.com"
            />
          </Form.Item>
          <Form.Item
            name="phone"
            label="Telefon raqam"
            rules={[{ required: true, message: "Telefon raqamni kiriting" }]}
          >
            <Input
              prefix={<PhoneOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="+998 93 105 54 77"
            />
          </Form.Item>
        </Form>
      </Sheet>

      <Sheet
        open={passwordOpen}
        title="Parolni o‘zgartirish"
        subtitle="Hisobingiz uchun yangi parol o‘rnating."
        onClose={handlePasswordCancel}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePasswordCancel}
              className="h-12 flex-1 rounded-2xl border border-[#e5e9e7] bg-white text-sm font-bold text-[#5a675f]"
            >
              Bekor qilish
            </button>
            <button
              type="button"
              onClick={() => passwordForm.submit()}
              disabled={changePassword.isPending}
              className="h-12 flex-[1.2] rounded-2xl bg-[#00863e] text-sm font-extrabold text-white shadow-[0_8px_18px_rgba(0,134,62,0.28)] disabled:opacity-60"
            >
              {changePassword.isPending ? "Saqlanmoqda..." : "Saqlash"}
            </button>
          </div>
        }
      >
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handlePasswordSubmit}
          requiredMark={false}
        >
          <Form.Item
            name="currentPassword"
            label="Joriy parol"
            rules={[{ required: true, message: "Joriy parolni kiriting" }]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="Joriy parol"
            />
          </Form.Item>
          <Form.Item
            name="newPassword"
            label="Yangi parol"
            rules={[
              { required: true, message: "Yangi parolni kiriting" },
              { min: 8, message: "Parol kamida 8 ta belgidan iborat bo‘lsin" },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="Yangi parol"
            />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Yangi parolni tasdiqlash"
            dependencies={["newPassword"]}
            rules={[
              { required: true, message: "Parolni qayta kiriting" },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("newPassword") === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error("Parollar bir xil emas!"));
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined className="text-[#8a9690]" />}
              className={fieldClass}
              placeholder="Parolni tasdiqlang"
            />
          </Form.Item>
        </Form>
      </Sheet>
    </div>
  );
}
