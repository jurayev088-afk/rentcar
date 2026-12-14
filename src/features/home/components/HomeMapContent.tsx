
"use client";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";


import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: iconRetinaUrl.src,
  iconUrl: iconUrl.src,
  shadowUrl: shadowUrl.src,
});

export default function HomeMapContent() {
  return (
    <div className="h-full w-full overflow-hidden rounded-xl">
      <MapContainer
        center={[41.2995, 69.2401]}
        zoom={11}
        minZoom={5}
        maxZoom={19}
        zoomControl={true}
        scrollWheelZoom={true}
        doubleClickZoom={true}
        touchZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution=''
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker position={[41.2995, 69.2401]}>
          <Popup>RentoCar — Toshkent</Popup>
        </Marker>
      </MapContainer>

      <style jsx global>{`
        .leaflet-control-attribution a[href*="leafletjs.com"] {
          display: none !important;
        }
      `}</style>
    </div>
  );
}
