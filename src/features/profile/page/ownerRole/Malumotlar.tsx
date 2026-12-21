"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@/src/constants/UseMeContext";
import {
  UserRound,
  Phone,
  Mail,
  ShieldCheck,
  Pencil,
  Save,
  X,
  LockKeyhole,
  Eye,
  EyeOff,
  BadgeCheck,
  KeyRound,
  Building2,
  Camera,
} from "lucide-react";
import { App, Button, Input, Form } from "antd";
import {
  useChangePassword,
  useUpdateMyCompany,
  useUpdateProfile,
} from "@/src/hooks/use-profile";
import { getErrorMessage } from "@/src/lib/get-error-message";
import { companyLogo, normalizePhoneInput } from "@/src/lib/media";
import { uploadImageFile } from "@/src/lib/upload-media";
import { useMyCompany } from "@/src/hooks/use-my-company";

export default function Malumotlar() {
  const { message } = App.useApp();
  const { user } = useUser();
  const companyQuery = useMyCompany();
  const updateProfile = useUpdateProfile();
  const updateCompany = useUpdateMyCompany();
  const changePassword = useChangePassword();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [form] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const saving =
    updateProfile.isPending || updateCompany.isPending || uploadingLogo;
  const logoSrc =
    companyLogo(companyQuery.data?.logoUrl) ||
    companyLogo(user?.companyLogoUrl);
  const initial =
    user?.companyName?.charAt(0)?.toUpperCase() ||
    user?.fullName?.charAt(0)?.toUpperCase() ||
    "K";

  useEffect(() => {
    if (!user) return;
    form.setFieldsValue({
      fullName: user.fullName,
      companyName: user.companyName,
      phone: user.phone,
      email: user.email,
    });
  }, [user, form]);

  const handleCancel = () => {
    form.setFieldsValue({
      fullName: user?.fullName,
      companyName: user?.companyName,
      phone: user?.phone,
      email: user?.email,
    });
    setEditing(false);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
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
      message.success("Ma'lumotlar saqlandi");
      setEditing(false);
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) {
        message.error("Ma'lumotlarni tekshiring");
        return;
      }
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

  const handlePasswordChange = async () => {
    try {
      const values = await passwordForm.validateFields();
      await changePassword.mutateAsync({
        currentPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      message.success("Parol muvaffaqiyatli o'zgartirildi");
      passwordForm.resetFields();
      setChangingPassword(false);
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) {
        message.error("Ma'lumotlarni to'g'ri kiriting");
        return;
      }
      message.error(getErrorMessage(error, "Parolni o‘zgartirib bo‘lmadi"));
    }
  };

  const fieldClass = "!h-9 !rounded-lg !text-[13px]";
  const formClass =
    "[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!text-[12px] [&_.ant-form-item-label>label]:!h-auto [&_.ant-form-item-explain]:!text-[11px]";

  return (
    <div className="mx-auto max-w-[1100px] space-y-3">
      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          Egasi kabineti
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          Shaxsiy ma&apos;lumotlar
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">
          Hisobingiz va kompaniyangiz ma’lumotlarini boshqaring
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white">
        <div className="h-16 bg-[linear-gradient(145deg,#0f2a1c,#165a36_55%,#00863e)]" />
        <div className="flex items-end gap-3 px-3 pb-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingLogo}
            className="relative -mt-7 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-[#eaf6ef] text-lg font-bold text-[#00863e] shadow-sm"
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
              initial
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-black/45 py-0.5 text-white">
              <Camera size={10} />
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(event) => void handleLogoPick(event.target.files?.[0])}
          />
          <div className="min-w-0 flex-1 pb-0.5">
            <h2 className="truncate text-[15px] font-bold leading-tight text-[#1f2d25]">
              {user?.companyName || "Kompaniya"}
            </h2>
            <p className="truncate text-[11px] text-[#6d7a73]">
              {user?.fullName || "Foydalanuvchi"}
            </p>
          </div>
          <span className="mb-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eaf6ef] px-2 py-1 text-[10px] font-semibold text-[#00863e]">
            <BadgeCheck size={12} />
            Faol
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf6ef] text-[#00863e]">
            <UserRound size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[14px] font-bold leading-4 text-[#1f2d25]">
              Asosiy ma&apos;lumotlar
            </h2>
            <p className="text-[11px] text-[#6d7a73]">
              Kompaniya va hisob ma’lumotlari
            </p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          disabled={!editing}
          requiredMark={false}
          className={formClass}
        >
          <Form.Item
            label="To'liq ism"
            name="fullName"
            rules={[{ required: true, message: "Ismingizni kiriting" }]}
          >
            <Input
              prefix={<UserRound size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label="Kompaniya nomi"
            name="companyName"
            rules={[{ required: true, message: "Kompaniya nomini kiriting" }]}
          >
            <Input
              prefix={<Building2 size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label="Telefon raqam"
            name="phone"
            rules={[{ required: true, message: "Telefon raqamni kiriting" }]}
          >
            <Input
              prefix={<Phone size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label="Elektron pochta"
            name="email"
            rules={[
              { required: true, message: "Email kiriting" },
              { type: "email", message: "Email noto'g'ri" },
            ]}
          >
            <Input
              prefix={<Mail size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item label="Rol">
            <Input
              prefix={<ShieldCheck size={14} className="text-[#8d9892]" />}
              value={
                user?.role === "OWNER" ? "Kompaniya egasi" : user?.role
              }
              disabled
              className={fieldClass}
            />
          </Form.Item>
        </Form>

        {!editing ? (
          <Button
            icon={<Pencil size={14} />}
            onClick={() => setEditing(true)}
            className="!h-9 !w-full !rounded-full !border-[var(--h-line)] !bg-[var(--h-green-soft)] !text-[13px] !font-semibold !text-[var(--h-green-text)]"
          >
            Tahrirlash
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              onClick={handleCancel}
              icon={<X size={14} />}
              className="!h-9 !flex-1 !rounded-full !text-[13px]"
            >
              Bekor
            </Button>
            <Button
              type="primary"
              onClick={handleSave}
              loading={saving}
              icon={<Save size={14} />}
              className="!h-9 !flex-1 !rounded-full !border-0 !bg-[#00863e] !text-[13px] hover:!bg-[#006f35]"
            >
              Saqlash
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff4e5] text-[#c47a10]">
            <LockKeyhole size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[14px] font-bold leading-4 text-[#1f2d25]">
              Parol va xavfsizlik
            </h2>
            <p className="text-[11px] text-[#6d7a73]">Hisob parolini boshqaring</p>
          </div>
        </div>

        {!changingPassword ? (
          <>
            <div className="mb-2.5 flex items-center justify-between rounded-xl border border-[#e5e9e7] bg-transparent px-3 py-2">
              <p className="text-[12px] font-medium text-[#1f2d25]">Hisob paroli</p>
              <span className="text-[12px] font-bold tracking-[4px] text-[#6d7a73]">
                ••••••••
              </span>
            </div>
            <Button
              icon={<KeyRound size={14} />}
              onClick={() => setChangingPassword(true)}
              className="!h-9 !w-full !rounded-full !border-[var(--h-line)] !bg-[var(--h-green-soft)] !text-[13px] !font-semibold !text-[var(--h-green-text)]"
            >
              Parolni o&apos;zgartirish
            </Button>
          </>
        ) : (
          <Form
            form={passwordForm}
            layout="vertical"
            requiredMark={false}
            onFinish={handlePasswordChange}
            className={formClass}
          >
            <Form.Item
              label="Eski parol"
              name="oldPassword"
              rules={[{ required: true, message: "Eski parolni kiriting" }]}
            >
              <Input
                type={showOldPassword ? "text" : "password"}
                prefix={<LockKeyhole size={14} />}
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowOldPassword(!showOldPassword)}
                  >
                    {showOldPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                }
                placeholder="Eski parol"
                className={fieldClass}
              />
            </Form.Item>
            <Form.Item
              label="Yangi parol"
              name="newPassword"
              rules={[
                { required: true, message: "Yangi parolni kiriting" },
                { min: 8, message: "Kamida 8 ta belgi" },
              ]}
            >
              <Input
                type={showNewPassword ? "text" : "password"}
                prefix={<LockKeyhole size={14} />}
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                  >
                    {showNewPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                }
                placeholder="Yangi parol"
                className={fieldClass}
              />
            </Form.Item>
            <Form.Item
              label="Tasdiqlash"
              name="confirmPassword"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: "Parolni qayta kiriting" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error("Parollar bir xil emas"));
                  },
                }),
              ]}
            >
              <Input
                type={showConfirmPassword ? "text" : "password"}
                prefix={<ShieldCheck size={14} />}
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                }
                placeholder="Takrorlang"
                className={fieldClass}
              />
            </Form.Item>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  passwordForm.resetFields();
                  setChangingPassword(false);
                }}
                className="!h-9 !flex-1 !rounded-full !text-[13px]"
              >
                Bekor
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={changePassword.isPending}
                icon={<Save size={14} />}
                className="!h-9 !flex-1 !rounded-full !border-0 !bg-[#00863e] !text-[13px] hover:!bg-[#006f35]"
              >
                Saqlash
              </Button>
            </div>
          </Form>
        )}
      </div>

      <p className="rounded-xl border border-[var(--h-line)] bg-[var(--h-green-soft)] px-3 py-2 text-[11px] leading-4 text-[var(--h-green-text)]">
        Parolingizni hech kimga bermang. Yangi parol kamida 8 belgi bo‘lsin.
      </p>
    </div>
  );
}
