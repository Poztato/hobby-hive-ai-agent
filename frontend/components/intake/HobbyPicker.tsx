"use client";

import * as Icons from "lucide-react";
import { HOBBIES } from "@/lib/constants";

export function HobbyPicker({ onSelect }: { onSelect: (hobby: string, prompt: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
      {HOBBIES.map((hobby) => {
        const Icon = (Icons[hobby.icon as keyof typeof Icons] ?? Icons.Sparkles) as Icons.LucideIcon;
        return (
          <button
            key={hobby.name}
            type="button"
            onClick={() => onSelect(hobby.name, hobby.prompt)}
            className="card-hover flex min-h-24 flex-col items-start justify-between rounded-xl border border-stone-200 bg-white p-4 text-left focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <Icon className="h-6 w-6 text-teal-600" />
            <span className="font-semibold text-stone-900">{hobby.name}</span>
          </button>
        );
      })}
    </div>
  );
}
