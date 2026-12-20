"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Input,
  Collapse,
  Empty,
  Button,
  Tag,
  Form,
  Select,
  App,
} from "antd";
import {
  SearchOutlined,
  CarOutlined,
  CalendarOutlined,
  DollarOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  BankOutlined,
  MessageOutlined,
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
  { label: "Kompaniya profili", value: "company", subject: "Kompaniya profili" },
  { label: "Avtomobillar", value: "cars", subject: "Avtomobillar" },
  { label: "Bronlar", value: "bookings", subject: "Bronlar" },
  { label: "To‘lovlar", value: "payments", subject: "To‘lovlar" },
  { label: "Boshqa savol", value: "other", subject: "Boshqa savol" },
];

const categories = [
  { key: "all", label: "Barchasi", icon: <FileTextOutlined /> },
  { key: "company", label: "Kompaniya profili", icon: <BankOutlined /> },
  { key: "cars", label: "Avtomobillar", icon: <CarOutlined /> },
  { key: "bookings", label: "Bronlar", icon: <CalendarOutlined /> },
  { key: "payments", label: "To‘lovlar", icon: <DollarOutlined /> },
  { key: "customers", label: "Mijozlar", icon: <TeamOutlined /> },
  { key: "security", label: "Xavfsizlik", icon: <SafetyCertificateOutlined /> },
  { key: "problems", label: "Muammolar", icon: <MessageOutlined /> },
];

const faqs = [
  {
    category: "company",
    question: "Kompaniya ma’lumotlarini qanday o‘zgartiraman?",
    answer:
      "Shaxsiy kabinetdagi «Ma’lumotlar» bo‘limiga kiring. Kompaniya nomi, telefon raqami va elektron pochtani tahrirlashingiz mumkin.",
  },
  {
    category: "company",
    question: "Kompaniya profilini qanday tasdiqlataman?",
    answer:
      "Kompaniya haqidagi ma’lumotlarni to‘liq kiriting va talab qilingan hujjatlarni yuboring. Platforma administratori ma’lumotlarni tekshiradi. Tekshiruv natijasi shaxsiy kabinetingizda ko‘rsatiladi.",
  },
  {
    category: "company",
    question: "Kompaniya hisobiga xodim qo‘shish mumkinmi?",
    answer:
      "Agar platformada xodimlar boshqaruvi mavjud bo‘lsa, kompaniya administratori boshqa xodimlarga alohida kirish huquqini berishi mumkin. Har bir xodimga faqat o‘z vazifasiga kerakli ruxsatlarni berish tavsiya etiladi.",
  },
  {
    category: "cars",
    question: "Yangi avtomobilni qanday e’lon qilaman?",
    answer:
      "«Avtomobillar» bo‘limiga o‘ting va «Avtomobil qo‘shish» tugmasini bosing. Marka, model, ishlab chiqarilgan yil, davlat raqami, texnik xususiyatlar, ijara narxi va avtomobil rasmlarini kiriting. Ma’lumotlarni tekshirib, e’lonni saqlang.",
  },
  {
    category: "cars",
    question: "Avtomobil e’lonini qanday tahrirlayman?",
    answer:
      "Avtomobillar ro‘yxatidan kerakli mashinani tanlang va «Tahrirlash» tugmasini bosing. Narx, tavsif, rasmlar va boshqa ma’lumotlarni yangilab, o‘zgarishlarni saqlang.",
  },
  {
    category: "cars",
    question: "Avtomobilim nega platformada ko‘rinmayapti?",
    answer:
      "E’lon hali tekshiruvdan o‘tmagan, to‘liq to‘ldirilmagan yoki faol bo‘lmasligi mumkin. Avtomobil holatini tekshiring. Muammo davom etsa, qo‘llab-quvvatlash xizmatiga murojaat qiling.",
  },
  {
    category: "cars",
    question: "Avtomobilni vaqtincha ijaraga berishdan olib turish mumkinmi?",
    answer:
      "Ha. Avtomobilni vaqtincha band yoki faol bo‘lmagan holatga o‘tkazishingiz mumkin. Bu avtomobil mavjud bo‘lmagan kunlarda yangi bronlar kelishining oldini olishga yordam beradi.",
  },
  {
    category: "bookings",
    question: "Yangi bron kelganini qayerdan bilaman?",
    answer:
      "Yangi bronlar «Bronlar» bo‘limida ko‘rinadi. Agar bildirishnomalar yoqilgan bo‘lsa, yangi bron haqida xabar ham olishingiz mumkin.",
  },
  {
    category: "bookings",
    question: "Bronni qanday tasdiqlayman yoki rad etaman?",
    answer:
      "«Bronlar» bo‘limidan kerakli buyurtmani oching. Mijoz ma’lumotlari, ijara sanalari va avtomobilni tekshiring. Shundan so‘ng bronni tasdiqlash yoki rad etish amalini tanlang.",
  },
  {
    category: "bookings",
    question: "Bir vaqtning o‘zida bir mashinaga ikkita bron kelishi mumkinmi?",
    answer:
      "Bir avtomobilning bir xil sanalarda ikki marta bron qilinishiga yo‘l qo‘ymaslik kerak. Bronni tasdiqlashdan oldin avtomobilning mavjudligini va band qilingan sanalarni tekshiring.",
  },
  {
    category: "bookings",
    question: "Mijoz avtomobilni vaqtida qaytarmasa nima qilaman?",
    answer:
      "Avval mijoz bilan bog‘lanib, qaytarish vaqtini aniqlashtiring. Ijara shartnomangizda kechikish uchun belgilangan shartlarga amal qiling. Kelishmovchilik yuzaga kelsa, platforma qo‘llab-quvvatlash xizmatiga murojaat qiling.",
  },
  {
    category: "payments",
    question: "Ijara uchun to‘lovlarni qayerdan ko‘raman?",
    answer:
      "Agar to‘lovlar moduli yoqilgan bo‘lsa, shaxsiy kabinetdagi «To‘lovlar» yoki «Hisobotlar» bo‘limida tushumlar, to‘lov holati va tranzaksiyalar tarixini ko‘rishingiz mumkin.",
  },
  {
    category: "payments",
    question: "Platforma komissiyasi qanday hisoblanadi?",
    answer:
      "Komissiya miqdori platformaning tarif va foydalanish shartlariga bog‘liq. Amaldagi komissiya foizi va hisob-kitob tartibini platforma shartlari yoki qo‘llab-quvvatlash xizmatidan aniqlashtiring.",
  },
  {
    category: "payments",
    question:
      "To‘lov amalga oshirilgan, lekin kabinetda ko‘rinmayapti. Nima qilaman?",
    answer:
      "Tranzaksiya holatini va to‘lov chekini tekshiring. To‘lov vaqti, summa va tranzaksiya identifikatorini saqlab qo‘ying. Muammo davom etsa, ushbu ma’lumotlar bilan qo‘llab-quvvatlash xizmatiga murojaat qiling.",
  },
  {
    category: "customers",
    question: "Mijozning hujjatlarini qanday tekshirish kerak?",
    answer:
      "Avtomobilni topshirishdan oldin mijozning shaxsini va haydovchilik guvohnomasini tekshiring. Guvohnomaning amal qilish muddati va ijara shartlariga mosligini aniqlang. Shaxsiy ma’lumotlarni faqat zarur maqsadda va xavfsiz saqlang.",
  },
  {
    category: "customers",
    question: "Avtomobilni mijozga topshirishda nimalarga e’tibor berish kerak?",
    answer:
      "Avtomobilning tashqi va ichki holatini suratga oling, yoqilg‘i miqdori va mavjud shikastlarni qayd eting. Topshirish-qabul qilish dalolatnomasi yoki shartnomani rasmiylashtirish tavsiya etiladi.",
  },
  {
    category: "customers",
    question: "Mijoz avtomobilga zarar yetkazsa nima qilish kerak?",
    answer:
      "Zararni suratga oling, mavjud hujjatlarni saqlang va mijoz bilan holatni rasmiylashtiring. Zarur bo‘lsa, sug‘urta kompaniyasi yoki tegishli organlarga murojaat qiling. Platforma orqali nizoni ham xabar qilishingiz mumkin.",
  },
  {
    category: "security",
    question: "Kompaniya akkaunti parolini qanday almashtiraman?",
    answer:
      "«Ma’lumotlar» bo‘limidagi «Parol va xavfsizlik» qismiga o‘ting. Joriy va yangi parolni kiriting. Xavfsizlik uchun boshqa saytlarda ishlatilmagan kuchli paroldan foydalaning.",
  },
  {
    category: "security",
    question: "Akkauntimga begona odam kirgan bo‘lsa nima qilaman?",
    answer:
      "Darhol parolni almashtiring va barcha faol seanslarni yakunlang, agar bu imkoniyat mavjud bo‘lsa. Shuningdek, kompaniya akkauntiga ulangan elektron pochta xavfsizligini tekshiring va platforma administratoriga xabar bering.",
  },
  {
    category: "problems",
    question: "Platformada texnik xatolik yuz bersa nima qilaman?",
    answer:
      "Sahifani yangilang va internet aloqasini tekshiring. Xatolik davom etsa, muammo yuz bergan sahifa, xatolik matni va skrinshotni qo‘llab-quvvatlash xizmatiga yuboring.",
  },
  {
    category: "problems",
    question: "Mijoz bilan kelishmovchilik yuzaga kelsa qayerga murojaat qilaman?",
    answer:
      "Bron raqami, mijoz bilan yozishmalar va mavjud dalillarni tayyorlang. Platformaning qo‘llab-quvvatlash xizmatiga murojaat qilib, vaziyatni batafsil tushuntiring.",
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
      name: user.fullName || user.companyName,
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
          Egasi kabineti
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1f2d25]">
          Yordam markazi
        </h1>
        <p className="mt-1 text-sm text-[#6d7a73]">
          Kompaniyangiz avtomobillarini boshqarish va ijara faoliyatingiz
          bo‘yicha savollaringizga javob toping.
        </p>
      </div>


      <div>
        <h2 className="mb-2 text-[14px] font-bold text-[#1f2d25] sm:text-lg">
          Yordam mavzulari
        </h2>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-2 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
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
          <strong>Eslatma:</strong> Avtomobilni mijozga topshirishdan oldin uning
          hujjatlarini tekshiring, avtomobil holatini qayd eting va ijara
          shartlarini kelishib oling.
        </p>
      </div>
    </div>
  );
}
