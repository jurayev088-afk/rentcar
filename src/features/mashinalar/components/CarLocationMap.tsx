"use client";

import { useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface CarLocationMapProps {
  lat: number;
  lng: number;
  title: string;
  address?: string;
}

/**
 * Bitta mashina joylashuvini ko‘rsatuvchi xarita.
 * Faqat shu mashinaning koordinatasi ustida bitta marker chiqadi.
 */
export default function CarLocationMap({
  lat,
  lng,
  title,
  address,
}: CarLocationMapProps) {
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "rentocar-car-pin",
        html: `
          <div style="position:relative;width:40px;height:48px;display:flex;align-items:flex-start;justify-content:center;">
            <span style="position:absolute;top:2px;width:40px;height:40px;border-radius:9999px;background:rgba(0,134,62,0.20);"></span>
            <div style="position:relative;width:30px;height:30px;margin-top:5px;border-radius:9999px 9999px 9999px 4px;transform:rotate(45deg);background:#00863e;border:3px solid #ffffff;box-shadow:0 6px 16px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">
              <span style="transform:rotate(-45deg);width:10px;height:10px;border-radius:9999px;background:#ffffff;display:block;"></span>
            </div>
          </div>
        `,
        iconSize: [40, 48],
        iconAnchor: [20, 46],
        popupAnchor: [0, -44],
      }),
    [],
  );

  return (
    <div className="h-[260px] w-full overflow-hidden rounded-xl border border-[#e5e9e7] bg-[#eef2f0] sm:h-[300px]">
      <MapContainer
        center={[lat, lng]}
        zoom={15}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[lat, lng]} icon={icon}>
          <Popup>
            <div className="min-w-[160px]">
              <p className="text-sm font-bold text-[#1f2d25]">{title}</p>
              {address ? (
                <p className="mt-1 text-xs leading-5 text-[#6d7a73]">
                  {address}
                </p>
              ) : null}
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
