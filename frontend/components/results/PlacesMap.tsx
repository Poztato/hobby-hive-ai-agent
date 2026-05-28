"use client";

import { useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { CITY_COORDS } from "@/lib/constants";
import type { Place } from "@/lib/types";

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export function PlacesMap({ places, city }: { places: Place[]; city: string }) {
  const center = useMemo<[number, number]>(() => {
    const first = places.find((place) => place.lat && place.lng);
    if (first?.lat && first.lng) return [first.lat, first.lng];
    return CITY_COORDS[city] ?? CITY_COORDS["Kuala Lumpur"];
  }, [city, places]);

  return (
    <div className="h-72 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
      <MapContainer center={center} zoom={12} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {places.map((place, index) =>
          place.lat && place.lng ? (
            <Marker key={`${place.name}-${index}`} position={[place.lat, place.lng]} icon={markerIcon}>
              <Popup>
                <strong>{place.name}</strong>
                <br />
                {place.relevance}
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
    </div>
  );
}
