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

const { TextArea } = Input;

const SUBJECT_OPTIONS = [
  { label: "Bron bilan bog‘liq muammo", value: "bron", subject: "Bron bilan bog‘liq muammo" },
  { label: "To‘lov bilan bog‘liq muammo", value: "payment", subject: "To‘lov bilan bog‘liq muammo" },
  { label: "Avtomobil ijarasi", value: "rental", subject: "Avtomobil ijarasi" },
  { label: "Akkaunt bilan bog‘liq muammo", value: "account", subject: "Akkaunt bilan bog‘liq muammo" },
  { label: "Boshqa savol", value: "other", subject: "Boshqa savol" },
];

const categories = [
  { key: "all", label: "Barchasi", icon: <FileTextOutlined /> },
  { key: "bron", label: "Bron qilish", icon: <CalendarOutlined /> },
  { key: "payment", label: "To‘lovlar", icon: <DollarOutlined /> },
  { key: "rental", label: "Ijara", icon: <CarOutlined /> },
  { key: "account", label: "Akkaunt", icon: <SafetyCertificateOutlined /> },
];

const faqs = [
  {
    category: "bron",
    question: "Avtomobilni qanday bron qilaman?",
    answer:
      "Mashinalar sahifasidan kerakli avtomobilni tanlang. Ijara sanasini belgilang va Bron qilish tugmasini bosing. Ma'lumotlaringizni tekshirib, bron so‘rovini yuboring.",
  },
  {
    category: "bron",
    question: "Bron holatini qayerdan ko‘rishim mumkin?",
    answer:
      "Profilingizdagi Mening bronlarim bo‘limiga kiring. U yerda barcha bronlaringiz va ularning holatini ko‘rishingiz mumkin.",
  },
  {
    category: "bron",
    question: "Bronni bekor qilish mumkinmi?",
    answer:
      "Bron kompaniya tasdiqlamaguncha «Kutilmoqda» holatida turadi. Tasdiqlanguncha yoki ijara boshlanishidan oldin Mening bronlarim sahifasidan bekor qilish mumkin. Ijara boshlangach bekor qilib bo‘lmaydi.",
  },
  {
    category: "payment",
    question: "To‘lovni qanday amalga oshiraman?",
    answer:
      "To‘lov usullari va mavjud imkoniyatlar bronni rasmiylashtirish jarayonida ko‘rsatiladi.",
  },
  {
    category: "payment",
    question: "To‘lov qaytariladimi?",
    answer:
      "To‘lovni qaytarish shartlari ijara shartlari va bron holatiga bog‘liq. Batafsil ma'lumot uchun qo‘llab-quvvatlash xizmatiga murojaat qiling.",
  },
  {
    category: "rental",
    question: "O‘z avtomobilimni ijaraga bera olamanmi?",
    answer:
      "Ha. Ijaraga beruvchi sifatida ro‘yxatdan o‘ting va Ijara bo‘limi orqali avtomobilingiz haqida ma'lumotlarni kiriting.",
  },
  {
    category: "rental",
    question: "Avtomobilimga kelgan bronlarni qayerdan ko‘raman?",
    answer:
      "Lessor profilingizdagi bronlar bo‘limidan avtomobilingizga kelgan barcha bron so‘rovlarini boshqarishingiz mumkin.",
  },
  {
    category: "account",
    question: "Telefon raqamimni o‘zgartira olamanmi?",
    answer:
      "Shaxsiy ma'lumotlar bo‘limidan telefon raqamingizni yangilashingiz mumkin.",
  },
  {
    category: "account",
    question: "Parolimni unutib qo‘ysam nima qilaman?",
    answer:
      "Kirish sahifasidagi parolni tiklash imkoniyatidan foydalaning. Agar muammo davom etsa, yordam xizmatiga murojaat qiling.",
  },
];

export default function YordamMarkazi() {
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
  }, [activeCategory, search]);

  const handleSubmit = async (values: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }) => {
    const option = SUBJECT_OPTIONS.find((o) => o.value === values.subject);
    const contact = values.contact.trim();
    const isEmail = contact.includes("@");

    try {
      await createMurojaat.mutateAsync({
        name: values.name.trim(),
        email: isEmail ? contact : user?.email,
        phone: isEmail ? user?.phone : contact,
        type: values.subject,
        subject: option?.subject ?? values.subject,
        message: values.message.trim(),
      });
      toast.success(
        "Murojaat yuborildi. Javob Xabarlar bo‘limiga keladi.",
      );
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
            : "Murojaat yuborilmadi",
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
              Murojaat yuborish
            </h3>
            <p className="text-[11px] text-[#6d7a73]">
              CRM Murojaatlar bo‘limiga boradi
            </p>
          </div>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
          className="[&_.ant-form-item]:!mb-2.5 [&_.ant-form-item-label]:!pb-0.5 [&_.ant-form-item-label>label]:!text-[12px] [&_.ant-form-item-label>label]:!h-auto"
        >
          <Form.Item
            label="Ismingiz"
            name="name"
            rules={[{ required: true, message: "Ismingizni kiriting" }]}
          >
            <Input className="!h-9 !rounded-lg !text-[13px]" />
          </Form.Item>
          <Form.Item
            label="Email yoki telefon"
            name="contact"
            rules={[{ required: true, message: "Aloqa ma'lumotini kiriting" }]}
          >
            <Input className="!h-9 !rounded-lg !text-[13px]" />
          </Form.Item>
          <Form.Item
            label="Mavzu"
            name="subject"
            rules={[{ required: true, message: "Mavzuni tanlang" }]}
          >
            <Select
              className="!h-9"
              options={SUBJECT_OPTIONS.map(({ label, value }) => ({
                label,
                value,
              }))}
            />
          </Form.Item>
          <Form.Item
            label="Xabar"
            name="message"
            rules={[
              { required: true, message: "Xabarni yozing" },
              { min: 3, message: "Kamida 3 belgi" },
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
            Yuborish
          </Button>
        </Form>
      </div>

      <div className="hidden rounded-2xl border border-[#e5e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(16,37,26,0.04)] lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e]">
          Ijarachi kabineti
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          Yordam markazi
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">
          Savollaringizga javob toping yoki murojaat yuboring.
        </p>
      </div>

      <div>
        <h2 className="mb-2 text-[14px] font-bold text-[#1f2d25] sm:text-lg">
          Yordam mavzulari
        </h2>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-2 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => {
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
                  {category.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#e5e9e7] bg-white p-3 shadow-[0_6px_16px_rgba(16,37,26,0.03)] sm:p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-bold text-[#1f2d25] sm:text-lg">
            Savollar
          </h2>
          <Tag className="!m-0 !rounded-full !border-0 !bg-[#eaf6ef] !px-2 !py-0.5 !text-[11px] !text-[#00863e]">
            {filteredFaqs.length} ta
          </Tag>
        </div>
        <Input
          prefix={<SearchOutlined className="text-[#9aa59e]" />}
          placeholder="Qidirish..."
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
          <Empty
            description="Savol topilmadi. Boshqa so‘z bilan qidirib ko‘ring."
            className="py-8"
          />
        )}
      </div>

      <div className="rounded-xl border border-[#c6e5d1] bg-[#eff8f2] p-2.5 sm:p-4">
        <p className="text-[12px] leading-5 text-[#2f6b49] sm:text-sm sm:leading-6">
          <strong>Eslatma:</strong> Bron qilishdan oldin ijara sanalari, narx va
          shartlarni tekshiring. Savolingizga javob topilmasa, yuqoridagi
          formadan murojaat yuboring.
        </p>
      </div>
    </div>
  );
}
