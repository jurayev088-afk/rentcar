import HomePage from "@/src/features/home/page/HomePage";
import { fetchHomeData } from "@/src/lib/home-data";
import { fetchStaticBrands } from "@/src/lib/static-catalog";
import type { HomeData } from "@/src/types/api";
import { brandLogo } from "@/src/lib/media";

export const revalidate = 40;

export default async function page() {
  const [data, brands] = await Promise.all([
    fetchHomeData(),
    fetchStaticBrands({ limit: 500 }).catch(() => ({ items: [] as { name: string; logo?: string | null }[] })),
  ]);

  const catalogCards =
    brands.items?.map((b) => ({
      brand: b.name,
      imageUrl: b.logo || brandLogo(b.name) || "",
    })) ?? [];

  const home: HomeData = {
    ...data,
    brands:
      data.brands?.length ? data.brands : catalogCards.map((c) => c.brand),
    brandCards:
      data.brandCards?.length ? data.brandCards : catalogCards.slice(0, 10),
  };

  return (
    <div>
      <HomePage data={home} />
    </div>
  );
}
