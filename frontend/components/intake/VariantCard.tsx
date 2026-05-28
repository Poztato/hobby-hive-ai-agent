"use client";

import { BadgeCheck, CircleDollarSign, Sparkles } from "lucide-react";
import type { HobbyVariant } from "@/lib/types";
import { cn, formatRm } from "@/lib/utils";

const badgeClass = {
  easy: "bg-green-50 text-green-700 border-green-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  challenging: "bg-red-50 text-red-700 border-red-200",
};

export function VariantCard({
  variant,
  selected,
  onChoose,
}: {
  variant: HobbyVariant;
  selected?: boolean;
  onChoose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChoose}
      className={cn(
        "card-hover flex h-full min-h-56 flex-col rounded-xl border bg-white p-5 text-left focus:outline-none focus:ring-2 focus:ring-teal-600",
        selected ? "border-teal-600 ring-2 ring-teal-100" : "border-stone-200"
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Sparkles className="h-6 w-6" />
        </div>
        {selected && <BadgeCheck className="h-5 w-5 text-teal-600" />}
      </div>
      <h3 className="text-lg font-bold tracking-tight text-stone-900">{variant.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-stone-600">{variant.description}</p>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full border px-3 py-1 text-xs font-semibold capitalize", badgeClass[variant.difficulty])}>
          {variant.difficulty}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
          <CircleDollarSign className="h-3.5 w-3.5" />
          {formatRm(variant.estimated_cost_myr.min)}-{formatRm(variant.estimated_cost_myr.max).replace("RM ", "")}
        </span>
      </div>
    </button>
  );
}
