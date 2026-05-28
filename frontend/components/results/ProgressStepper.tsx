"use client";

import { CheckCircle2, Clock3, Loader2 } from "lucide-react";
import type { ProgressStep } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProgressStepper({ steps }: { steps: ProgressStep[] }) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-stone-900">Building your starter kit</h2>
          <p className="text-sm text-stone-500">Live updates from the backend agent tools.</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">~30 sec</span>
      </div>
      <div className="space-y-3">
        {steps.map((step) => (
          <div key={step.id} className="flex items-start gap-3 rounded-lg border border-stone-100 bg-stone-50 p-3">
            <StepIcon status={step.status} />
            <div>
              <p className="font-semibold text-stone-800">{step.label}</p>
              {step.detail && <p className="mt-0.5 text-sm text-stone-500">{step.detail}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function StepIcon({ status }: { status: ProgressStep["status"] }) {
  if (status === "done") return <CheckCircle2 className="mt-0.5 h-5 w-5 text-green-600" />;
  if (status === "in_progress") return <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-teal-600" />;
  return <Clock3 className={cn("mt-0.5 h-5 w-5", status === "error" ? "text-red-600" : "text-stone-400")} />;
}
