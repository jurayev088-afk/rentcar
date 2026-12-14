
"use client";

import dynamic from "next/dynamic";

const HomeMapContent = dynamic(
  () => import("./HomeMapContent"),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center bg-gray-100 rounded-xl">
        Xarita yuklanmoqda...
      </div>
    ),
  }
);

export default function HomeMap() {
  return <HomeMapContent />;
}
