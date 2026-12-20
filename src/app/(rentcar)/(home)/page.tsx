import { unstable_noStore as noStore } from "next/cache";
import HomePage from "@/src/features/home/page/HomePage";
import { fetchHomeData, isHomeEmpty } from "@/src/lib/home-data";

/** Muvaffaqiyatli to‘liq javob 60s; bo‘sh xato keshlanmasin */
export const revalidate = 60;

export default async function page() {
  const data = await fetchHomeData();
  if (isHomeEmpty(data)) noStore();

  return (
    <div>
      <HomePage data={data} />
    </div>
  );
}
