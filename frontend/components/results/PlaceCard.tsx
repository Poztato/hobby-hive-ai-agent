"use client";

import { ExternalLink, MapPin, Star } from "lucide-react";
import type { Place } from "@/lib/types";

export function PlaceCard({ place }: { place: Place }) {
  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-stone-900">{place.name}</h3>
          <p className="mt-1 text-sm leading-6 text-stone-600">{place.relevance}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-stone-500">
            {place.distance_km && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {place.distance_km} km
              </span>
            )}
            {place.rating && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {place.rating}
              </span>
            )}
            <span className="capitalize">{place.type}</span>
          </div>
        </div>
        {place.url && (
          <a href={place.url} target="_blank" rel="noreferrer" className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>
    </article>
  );
}
