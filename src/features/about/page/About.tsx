export default function About() {
  return (
    <div className="min-h-screen bg-[var(--h-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 py-8 sm:px-6 sm:py-12">
        <p className="m-0 text-[12px] font-bold uppercase tracking-[1.4px] text-[var(--h-green-text)]">
          RENTO
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--h-ink)]">
          Biz haqimizda
        </h1>
        <div className="mt-5 space-y-4 rounded-[22px] border border-[var(--h-line)] bg-[var(--h-card)] p-5 text-sm leading-6 text-[var(--h-muted)] shadow-[0_8px_24px_rgba(16,37,26,0.06)] sm:p-7">
          <p className="m-0">
            RENTO — O‘zbekiston bo‘ylab avtomobil ijarasi. O‘zingizga mos
            mashinani tanlang, bron qiling va qulay shartlarda ijaraga oling.
          </p>
          <p className="m-0">
            Kompaniyalar avtoparkini joylashtiradi, mijozlar esa ishonchli
            e’lonlar orasidan tanlaydi. Yashil aksent va sodda interfeys — barcha
            sahifalarda bir xil.
          </p>
        </div>
      </div>
    </div>
  );
}
