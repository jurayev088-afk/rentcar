"use client";

import type { HomeData } from "@/src/types/api";
import { useHome } from "@/src/hooks/use-home";
import { emptyHome } from "@/src/lib/home-data";
import CategoryNavStrip from "../components/CategoryNavStrip";
import PopularCars from "../components/PopularCars";
import HomeBrands from "../components/HomeBrands";
import TopCompanies from "../components/TopCompanies";

export default function HomePage({ data }: { data: HomeData }) {
  const query = useHome(data);
  const home = query.data ?? emptyHome();

  return (
    <>
      <CategoryNavStrip data={home} />
      <PopularCars
        data={home}
        loading={query.isLoading || query.isFetching}
      />
      <TopCompanies
        data={home}
        loading={query.isLoading || query.isFetching}
      />
      <HomeBrands data={home} />
    </>
  );
}
