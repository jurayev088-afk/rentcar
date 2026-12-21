"use client";

import { useMemo, useState } from "react";
import {
  Button,
  Empty,
  Form,
  Input,
  Select,
  Spin,
  Tag,
  App,
} from "antd";
import { AlertTriangle, Send } from "lucide-react";
import { useMarkHubSeen } from "@/src/hooks/use-mark-hub-seen";
import {
  useCreateShikoyat,
  useMyShikoyatlar,
} from "@/src/hooks/use-shikoyatlar";
import { shikoyatFingerprint } from "@/src/lib/hub-unseen";

const { TextArea } = Input;

const SUBJECT_OPTIONS = [
  { label: "Bron bilan bog‘liq shikoyat", value: "bron", subject: "Bron bilan bog‘liq shikoyat" },
  { label: "To‘lov bilan bog‘liq shikoyat", value: "payment", subject: "To‘lov bilan bog‘liq shikoyat" },
  { label: "Avtomobil holati", value: "car", subject: "Avtomobil holati" },
  { label: "Kompaniya xizmati", value: "company", subject: "Kompaniya xizmati" },
  { label: "Boshqa shikoyat", value: "other", subject: "Boshqa shikoyat" },
];

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  NEW: { label: "Yangi", color: "blue" },
  IN_REVIEW: { label: "Ko‘rib chiqilmoqda", color: "orange" },
  RESOLVED: { label: "Hal qilindi", color: "green" },
  REJECTED: { label: "Rad etildi", color: "red" },
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("uz-UZ", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function ShikoyatlarPage({
  roleLabel,
}: {
  roleLabel: string;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const { data, isLoading, refetch } = useMyShikoyatlar();
  const create = useCreateShikoyat();
  const [submitting, setSubmitting] = useState(false);

  const items = data?.items ?? [];
  const seenItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        fingerprint: shikoyatFingerprint(item),
      })),
    [items],
  );
  useMarkHubSeen("shikoyatlar", seenItems, !isLoading && Boolean(data));

  const onFinish = async (values: {
    type: string;
    description: string;
  }) => {
    const option = SUBJECT_OPTIONS.find((o) => o.value === values.type);
    setSubmitting(true);
    try {
      await create.mutateAsync({
        type: values.type,
        subject: option?.subject ?? values.type,
        description: values.description.trim(),
      });
      message.success("Shikoyat yuborildi. Javob Xabarlar bo‘limiga keladi.");
      form.resetFields();
      void refetch();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message;
      message.error(
        Array.isArray(msg)
          ? msg[0]
          : typeof msg === "string"
            ? msg
            : "Shikoyat yuborilmadi",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          {roleLabel}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">Shikoyatlar</h1>
        <p className="mt-1 text-sm text-[#6d7a73]">
          Shikoyatingiz CRM dagi Shikoyatlar bo‘limiga boradi. Javob Xabarlarda
          chiqadi.
        </p>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <div className="mb-2.5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff4e8] text-[#c2410c]">
            <AlertTriangle size={16} />
          </div>
          <div>
            <h2 className="text-[14px] font-bold leading-4 text-[#1f2d25]">
              Shikoyat yuborish
            </h2>
            <p className="text-[11px] text-[#6d7a73]">
              Muammoni aniq va qisqa yozing.
            </p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          requiredMark={false}
          className="[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!text-[12px] [&_.ant-form-item-label>label]:!h-auto"
        >
          <Form.Item
            label="Turi"
            name="type"
            rules={[{ required: true, message: "Turini tanlang" }]}
          >
            <Select
              placeholder="Shikoyat turini tanlang"
              options={SUBJECT_OPTIONS.map(({ label, value }) => ({
                label,
                value,
              }))}
              className="!h-9"
            />
          </Form.Item>

          <Form.Item
            label="Tavsif"
            name="description"
            rules={[
              { required: true, message: "Shikoyat matnini yozing" },
              { min: 5, message: "Kamida 5 belgi yozing" },
            ]}
          >
            <TextArea
              rows={2}
              maxLength={2000}
              placeholder="Nima bo‘lganini yozing..."
              className="!rounded-lg !text-[13px]"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            loading={submitting}
            icon={<Send size={14} />}
            className="!h-9 !w-full !rounded-full !border-0 !bg-[#00863e] !text-[13px] !font-bold hover:!bg-[#006f35] sm:!w-auto sm:!px-5"
          >
            Yuborish
          </Button>
        </Form>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <h2 className="mb-2 text-[14px] font-bold text-[#1f2d25] sm:text-lg">
          Mening shikoyatlarim
        </h2>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spin />
          </div>
        ) : items.length === 0 ? (
          <Empty description="Hali shikoyat yubormagansiz" className="py-4" />
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const status = STATUS_MAP[item.status] ?? {
                label: item.status,
                color: "default",
              };
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-[var(--h-line)] bg-[var(--h-card)] p-2.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="text-[13px] font-semibold text-[#1f2d25]">
                      {item.subject}
                    </p>
                    <Tag color={status.color} className="!m-0 !text-[11px]">
                      {status.label}
                    </Tag>
                  </div>
                  <p className="mt-1 text-[12px] leading-5 text-[#6d7a73]">
                    {item.description}
                  </p>
                  {item.adminReply && (
                    <div className="mt-2 rounded-lg border border-[var(--h-line)] bg-[var(--h-card)] p-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#00863e]">
                        CRM javobi
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#2f6b49]">
                        {item.adminReply}
                      </p>
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] text-[#9aa59e]">
                    {formatDate(item.createdAt)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
