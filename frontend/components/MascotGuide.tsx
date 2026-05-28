"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

export function MascotGuide() {
  const [imageReady, setImageReady] = useState(true);

  return (
    <div className="overflow-hidden rounded-xl border border-teal-100 bg-white/88 p-4 shadow-sm backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-teal-50 ring-1 ring-teal-100">
          {imageReady ? (
            <img
              src="/mascot.png"
              alt="Hobby Hive mascot"
              className="h-full w-full object-cover"
              onError={() => setImageReady(false)}
            />
          ) : (
            <span className="text-4xl" aria-hidden="true">
              🦒
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Hobby guide
          </div>
          <p className="mt-1 text-sm leading-5 text-stone-600">
            Your kit will adapt around budget, location, and beginner comfort.
          </p>
        </div>
      </div>
    </div>
  );
}
