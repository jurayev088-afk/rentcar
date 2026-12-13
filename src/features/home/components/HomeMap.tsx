
"use client";

import { APIProvider, Map } from "@vis.gl/react-google-maps";

export default function HomeMap() {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return <div className="h-full w-full">Google Maps API key topilmadi</div>;
  }

  return (
    <div className="h-full w-full overflow-hidden">
      <APIProvider apiKey={apiKey}>
        <Map
          defaultCenter={{ lat: 41.2995, lng: 69.2401 }}
          defaultZoom={11}
          gestureHandling="greedy"
          disableDefaultUI={false}
          className="h-full w-full"
        />
      </APIProvider>
    </div>
  );
}
