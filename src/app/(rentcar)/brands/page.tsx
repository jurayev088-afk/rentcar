import BrandsPage from "@/src/features/brands/page/BrandsPage";
import { fetchStaticBrands } from "@/src/lib/static-catalog";

/** Brand katalogi deyarli o‘zgarmaydi — SSG + 24s kesh */
export const revalidate = 86_400;

export default async function page() {
  const data = await fetchStaticBrands({ limit: 500 }).catch(() => ({
    items: [] as { id: string; name: string; slug: string; country?: string | null; logo?: string | null }[],
  }));

  return <BrandsPage brands={data.items ?? []} />;
}
