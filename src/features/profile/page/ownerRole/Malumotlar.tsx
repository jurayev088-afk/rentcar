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
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function Malumotlar() {
  const { t } = useLocale();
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
      message.success(t("pd.saved"));
      setEditing(false);
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) {
        message.error(t("pd.check"));
        return;
      }
      message.error(getErrorMessage(error, t("pd.saveFail")));
    }
  };

  const handleLogoPick = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error(t("pd.imageOnly"));
      return;
    }
    setUploadingLogo(true);
    try {
      const url = await uploadImageFile(file);
      await updateCompany.mutateAsync({ logoUrl: url });
      message.success(t("pd.logoSaved"));
    } catch (error) {
      message.error(getErrorMessage(error, t("pd.logoFail")));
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
      message.success(t("pd.passwordChanged"));
      passwordForm.resetFields();
      setChangingPassword(false);
    } catch (error) {
      if (error && typeof error === "object" && "errorFields" in error) {
        message.error(t("pd.enterCorrect"));
        return;
      }
      message.error(getErrorMessage(error, t("pd.passwordFail")));
    }
  };

  const fieldClass = "!h-9 !rounded-lg !text-[13px]";
  const formClass =
    "[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!text-[12px] [&_.ant-form-item-label>label]:!h-auto [&_.ant-form-item-explain]:!text-[11px]";

  return (
    <div className="mx-auto max-w-[1100px] space-y-3">
      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          {t("help.owner.kicker")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          {t("sidebar.personal")}
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">{t("pd.subtitle.owner")}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e5e9e7] bg-white">
        <div className="h-16 bg-[linear-gradient(145deg,#0f2a1c,#165a36_55%,#00863e)]" />
        <div className="flex items-end gap-3 px-3 pb-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingLogo}
            className="relative -mt-7 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-[#eaf6ef] text-lg font-bold text-[#00863e] shadow-sm"
            aria-label={t("pd.logoAria")}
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
              {user?.companyName || t("pd.company")}
            </h2>
            <p className="truncate text-[11px] text-[#6d7a73]">
              {user?.fullName || t("pd.user")}
            </p>
          </div>
          <span className="mb-0.5 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#eaf6ef] px-2 py-1 text-[10px] font-semibold text-[#00863e]">
            <BadgeCheck size={12} />
            {t("pd.active")}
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
              {t("pd.basics")}
            </h2>
            <p className="text-[11px] text-[#6d7a73]">{t("pd.basicsHintOwner")}</p>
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
            label={t("pd.fullName")}
            name="fullName"
            rules={[{ required: true, message: t("pd.fullNameReq") }]}
          >
            <Input
              prefix={<UserRound size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label={t("pd.companyName")}
            name="companyName"
            rules={[{ required: true, message: t("pd.companyNameReq") }]}
          >
            <Input
              prefix={<Building2 size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label={t("pd.phone")}
            name="phone"
            rules={[{ required: true, message: t("pd.phoneReq") }]}
          >
            <Input
              prefix={<Phone size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item
            label={t("pd.email")}
            name="email"
            rules={[
              { required: true, message: t("pd.emailReq") },
              { type: "email", message: t("pd.emailInvalid") },
            ]}
          >
            <Input
              prefix={<Mail size={14} className="text-[#8d9892]" />}
              className={fieldClass}
            />
          </Form.Item>
          <Form.Item label={t("pd.role")}>
            <Input
              prefix={<ShieldCheck size={14} className="text-[#8d9892]" />}
              value={
                user?.role === "OWNER" ? t("pd.roleOwner") : user?.role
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
            {t("pd.edit")}
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button
              onClick={handleCancel}
              icon={<X size={14} />}
              className="!h-9 !flex-1 !rounded-full !text-[13px]"
            >
              {t("pd.cancel")}
            </Button>
            <Button
              type="primary"
              onClick={handleSave}
              loading={saving}
              icon={<Save size={14} />}
              className="!h-9 !flex-1 !rounded-full !border-0 !bg-[#00863e] !text-[13px] hover:!bg-[#006f35]"
            >
              {t("pd.save")}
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
              {t("pd.security")}
            </h2>
            <p className="text-[11px] text-[#6d7a73]">{t("pd.securityHint")}</p>
          </div>
        </div>

        {!changingPassword ? (
          <>
            <div className="mb-2.5 flex items-center justify-between rounded-xl border border-[#e5e9e7] bg-transparent px-3 py-2">
              <p className="text-[12px] font-medium text-[#1f2d25]">
                {t("pd.accountPassword")}
              </p>
              <span className="text-[12px] font-bold tracking-[4px] text-[#6d7a73]">
                ••••••••
              </span>
            </div>
            <Button
              icon={<KeyRound size={14} />}
              onClick={() => setChangingPassword(true)}
              className="!h-9 !w-full !rounded-full !border-[var(--h-line)] !bg-[var(--h-green-soft)] !text-[13px] !font-semibold !text-[var(--h-green-text)]"
            >
              {t("pd.changePassword")}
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
              label={t("pd.oldPassword")}
              name="oldPassword"
              rules={[{ required: true, message: t("pd.oldPasswordReq") }]}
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
                placeholder={t("pd.oldPassword")}
                className={fieldClass}
              />
            </Form.Item>
            <Form.Item
              label={t("pd.newPassword")}
              name="newPassword"
              rules={[
                { required: true, message: t("pd.newPasswordReq") },
                { min: 8, message: t("pd.min8") },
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
                placeholder={t("pd.newPassword")}
                className={fieldClass}
              />
            </Form.Item>
            <Form.Item
              label={t("pd.confirm")}
              name="confirmPassword"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: t("pd.confirmReq") },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error(t("pd.mismatch")));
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
                placeholder={t("pd.confirmPh")}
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
                {t("pd.cancel")}
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={changePassword.isPending}
                icon={<Save size={14} />}
                className="!h-9 !flex-1 !rounded-full !border-0 !bg-[#00863e] !text-[13px] hover:!bg-[#006f35]"
              >
                {t("pd.save")}
              </Button>
            </div>
          </Form>
        )}
      </div>

      <p className="rounded-xl border border-[var(--h-line)] bg-[var(--h-green-soft)] px-3 py-2 text-[11px] leading-4 text-[var(--h-green-text)]">
        {t("pd.hint")}
      </p>
    </div>
  );
}
