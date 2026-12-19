import Navbar from "@/src/components/Navbar";
import HomeMap from "@/src/features/home/components/HomeMap";

export default function page() {
  return (
    <div>
      <Navbar />
      <div className="h-[calc(100dvh-122px)] min-h-[500px] w-full">
        <HomeMap />
      </div>
    </div>
  );
}
