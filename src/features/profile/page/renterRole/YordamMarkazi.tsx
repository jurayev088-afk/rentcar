"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Collapse,
  Empty,
  Form,
  Input,
  Select,
  Tag,
  App,
} from "antd";
import {
  SearchOutlined,
  MessageOutlined,
  CarOutlined,
  CalendarOutlined,
  DollarOutlined,
  SafetyCertificateOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { useUser } from "@/src/constants/UseMeContext";
import { useMarkHubSeen } from "@/src/hooks/use-mark-hub-seen";
import {
  useCreateMurojaat,
  useMyMurojaatlar,
} from "@/src/hooks/use-murojaatlar";
import { murojaatFingerprint } from "@/src/lib/hub-unseen";
import { useLocale } from "@/src/i18n/LocaleProvider";
import type { MessageKey } from "@/src/i18n/dictionaries";

const { TextArea } = Input;

const SUBJECT_VALUES = ["bron", "payment", "rental", "account", "other"] as const;

const CATEGORY_META = [
  { key: "all", labelKey: "help.cat.all" as const, icon: <FileTextOutlined /> },
  { key: "bron", labelKey: "help.cat.bron" as const, icon: <CalendarOutlined /> },
  { key: "payment", labelKey: "help.cat.payment" as const, icon: <DollarOutlined /> },
  { key: "rental", labelKey: "help.cat.rental" as const, icon: <CarOutlined /> },
  { key: "account", labelKey: "help.cat.account" as const, icon: <SafetyCertificateOutlined /> },
];

const FAQS: { category: string; q: MessageKey; a: MessageKey }[] = [
  { category: "bron", q: "help.rq1", a: "help.ra1" },
  { category: "bron", q: "help.rq2", a: "help.ra2" },
  { category: "bron", q: "help.rq3", a: "help.ra3" },
  { category: "payment", q: "help.rq4", a: "help.ra4" },
  { category: "payment", q: "help.rq5", a: "help.ra5" },
  { category: "rental", q: "help.rq6", a: "help.ra6" },
  { category: "rental", q: "help.rq7", a: "help.ra7" },
  { category: "account", q: "help.rq8", a: "help.ra8" },
  { category: "account", q: "help.rq9", a: "help.ra9" },
];

function subjKey(value: string): MessageKey {
  const map: Record<string, MessageKey> = {
    bron: "help.subj.bron",
    payment: "help.subj.payment",
    rental: "help.subj.rental",
    account: "help.subj.account",
    other: "help.subj.other",
  };
  return map[value] ?? "help.subj.other";
}

export default function YordamMarkazi() {
  const { t } = useLocale();
  const { message: toast } = App.useApp();
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [form] = Form.useForm();
  const { user } = useUser();
  const createMurojaat = useCreateMurojaat();
  const murojaatlar = useMyMurojaatlar();
  const seenMurojaat = useMemo(
    () =>
      (murojaatlar.data?.items ?? []).map((item) => ({
        id: item.id,
        fingerprint: murojaatFingerprint(item),
      })),
    [murojaatlar.data?.items],
  );
  useMarkHubSeen(
    "murojaatlar",
    seenMurojaat,
    !murojaatlar.isLoading && Boolean(murojaatlar.data),
  );

  useEffect(() => {
    if (!user) return;
    form.setFieldsValue({
      name: user.fullName,
      contact: user.email || user.phone,
    });
  }, [user, form]);

  const faqs = useMemo(
    () => FAQS.map((item) => ({ ...item, question: t(item.q), answer: t(item.a) })),
    [t],
  );

  const filteredFaqs = useMemo(() => {
    const query = search.toLowerCase().trim();

    return faqs.filter((item) => {
      const categoryMatch =
        activeCategory === "all" || item.category === activeCategory;

      const searchMatch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query);

      return categoryMatch && searchMatch;
    });
  }, [activeCategory, search, faqs]);

  const handleSubmit = async (values: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }) => {
    const contact = values.contact.trim();
    const isEmail = contact.includes("@");

    try {
      await createMurojaat.mutateAsync({
        name: values.name.trim(),
        email: isEmail ? contact : user?.email,
        phone: isEmail ? user?.phone : contact,
        type: values.subject,
        subject: t(subjKey(values.subject)),
        message: values.message.trim(),
      });
      toast.success(t("help.sent"));
      form.setFieldsValue({ subject: undefined, message: "" });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message;
      toast.error(
        Array.isArray(msg)
          ? msg[0]
          : typeof msg === "string"
            ? msg
            : t("help.fail"),
      );
    }
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eaf6ef] text-[#00863e]">
            <MessageOutlined />
          </div>
          <div>
            <h3 className="text-[14px] font-bold leading-4 text-[#1f2d25]">
              {t("help.sendTitle")}
            </h3>
            <p className="text-[11px] text-[#6d7a73]">{t("help.sendHint")}</p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          className="[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!h-auto [&_.ant-form-item-label>label]:!text-[12px]"
        >
          <Form.Item
            label={t("help.name")}
            name="name"
            rules={[{ required: true, message: t("help.nameReq") }]}
          >
            <Input className="!h-9 !rounded-lg !text-[13px]" />
          </Form.Item>
          <Form.Item
            label={t("help.contact")}
            name="contact"
            rules={[{ required: true, message: t("help.contactReq") }]}
          >
            <Input className="!h-9 !rounded-lg !text-[13px]" />
          </Form.Item>
          <Form.Item
            label={t("help.subject")}
            name="subject"
            rules={[{ required: true, message: t("help.subjectReq") }]}
          >
            <Select
              className="!h-9"
              placeholder={t("help.subjectPh")}
              options={SUBJECT_VALUES.map((value) => ({
                label: t(subjKey(value)),
                value,
              }))}
            />
          </Form.Item>
          <Form.Item
            label={t("help.message")}
            name="message"
            rules={[
              { required: true, message: t("help.messageReq") },
              { min: 3, message: t("help.minChars") },
            ]}
          >
            <TextArea rows={2} maxLength={1000} className="!rounded-lg !text-[13px]" />
          </Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={createMurojaat.isPending}
            icon={<MessageOutlined />}
            className="!h-9 !w-full !rounded-full !border-0 !bg-[#00863e] !text-[13px] !font-bold hover:!bg-[#006f35] sm:!w-auto sm:!px-5"
          >
            {t("help.send")}
          </Button>
        </Form>
      </div>

      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          {t("help.renter.kicker")}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          {t("help.renter.title")}
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">{t("help.renter.subtitle")}</p>
      </div>

      <div>
        <h2 className="mb-2 text-[14px] font-bold text-[#1f2d25] sm:text-lg">
          {t("help.topics")}
        </h2>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-2 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden">
          {CATEGORY_META.map((category) => {
            const active = activeCategory === category.key;

            return (
              <button
                key={category.key}
                type="button"
                onClick={() => setActiveCategory(category.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-left transition-all sm:min-h-0 sm:rounded-xl sm:px-3 sm:py-2 ${
                  active
                    ? "border-[#00863e] bg-[#00863e] text-white"
                    : "border-[#e5e9e7] bg-white text-[#1f2d25]"
                }`}
              >
                <span className="text-sm">{category.icon}</span>
                <span className="whitespace-nowrap text-[12px] font-semibold sm:text-sm">
                  {t(category.labelKey)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-bold text-[#1f2d25] sm:text-lg">
            {t("help.questions")}
          </h2>
          <Tag className="!m-0 !rounded-full !border-0 !bg-[#eaf6ef] !px-2 !py-0.5 !text-[11px] !text-[#00863e]">
            {t("help.count", { n: filteredFaqs.length })}
          </Tag>
        </div>
        <Input
          prefix={<SearchOutlined className="text-[#9aa59e]" />}
          placeholder={t("help.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          className="mb-2 !h-8 !rounded-lg !text-[13px]"
        />

        {filteredFaqs.length > 0 ? (
          <Collapse
            ghost
            expandIconPlacement="end"
            items={filteredFaqs.map((item, index) => ({
              key: `${item.category}-${index}`,
              label: (
                <span className="pr-2 text-[13px] font-semibold text-[#1f2d25] sm:text-sm">
                  {item.question}
                </span>
              ),
              children: (
                <p className="text-[12px] leading-5 text-[#6d7a73] sm:text-sm sm:leading-6">
                  {item.answer}
                </p>
              ),
            }))}
          />
        ) : (
          <Empty description={t("help.empty")} className="py-8" />
        )}
      </div>

      <div className="rounded-xl border border-[#c6e5d1] bg-[#eff8f2] p-2.5 sm:p-4">
        <p className="text-[12px] leading-5 text-[#2f6b49] sm:text-sm sm:leading-6">
          <strong>{t("help.note")}:</strong> {t("help.renter.note")}
        </p>
      </div>
    </div>
  );
}
