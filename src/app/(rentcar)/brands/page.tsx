import BrandsPage from "@/src/features/brands/page/BrandsPage";
import { getCachedStaticBrands } from "@/src/lib/cached-brands";

export const dynamic = "force-static";
export const revalidate = false;

export default async function page() {
  const data = await getCachedStaticBrands();
  return <BrandsPage brands={data.items ?? []} />;
}
