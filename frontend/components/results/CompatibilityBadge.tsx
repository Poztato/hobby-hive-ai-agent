"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";

export function CompatibilityBadge({ ok = true, notes }: { ok?: boolean; notes?: string }) {
  return (
    <section className={ok ? "rounded-xl border border-green-200 bg-green-50 p-4 text-green-800" : "rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800"}>
      <div className="flex items-start gap-3">
        {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />}
        <div>
          <h3 className="font-bold">{ok ? "Compatibility looks good" : "Review compatibility"}</h3>
          <p className="mt-1 text-sm leading-6">{notes || "The agent will flag mismatched sizes, materials, or item dependencies here when present."}</p>
        </div>
      </div>
    </section>
  );
}
