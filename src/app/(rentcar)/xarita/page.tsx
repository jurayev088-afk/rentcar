import Navbar from "@/src/components/Navbar";
import HomeMap from "@/src/features/home/components/HomeMap";
import { fetchCarMapMarkers } from "@/src/lib/map-data";

export const revalidate = 60;

export default async function page() {
  const cars = await fetchCarMapMarkers();

  return (
    <div>
      <Navbar />
      <div className="w-full h-[calc(100dvh-122px)] min-h-[500px]">
        <HomeMap cars={cars} />
      </div>
    </div>
  );
}
