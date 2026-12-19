import Link from "next/link";

export default function page() {
  return (
    <div className="rounded-3xl border border-[#e5e9e7] bg-white p-6 shadow-[0_8px_24px_rgba(16,37,26,0.04)] sm:p-8">
      <p className="hidden text-[11px] font-bold uppercase tracking-[1.4px] text-[#00863e] lg:block">
        Sozlamalar
      </p>
      <h1 className="mt-1 hidden text-2xl font-bold text-[#1f2d25] lg:block">
        Profil sozlamalari
      </h1>
      <p className="mt-2 max-w-xl text-sm text-[#2f3a34]">
        Hisob va kompaniya ma’lumotlarini “Shaxsiy ma’lumotlar” bo‘limidan
        boshqarasiz.
      </p>
      <Link
        href="/profile/owner/malumotlar"
        className="mt-5 inline-flex h-11 items-center rounded-full bg-[#00863e] px-5 text-sm font-bold text-white hover:bg-[#006f35]"
      >
        Shaxsiy ma’lumotlarga o‘tish
      </Link>
    </div>
  );
}
