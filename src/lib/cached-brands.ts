import "server-only";
import { unstable_cache } from "next/cache";
import { fetchStaticBrands } from "./static-catalog";

/** Brand katalogi o‘zgarmaydi — build SSG + cheksiz Data Cache. */
export const getCachedStaticBrands = unstable_cache(
  async () => {
    try {
      return await fetchStaticBrands({ limit: 500, revalidate: false });
    } catch {
      return {
        items: [],
        meta: { page: 1, limit: 500, total: 0, totalPages: 0 },
      };
    }
  },
  ["ssg-brands-page"],
  { revalidate: false, tags: ["brands"] },
);
