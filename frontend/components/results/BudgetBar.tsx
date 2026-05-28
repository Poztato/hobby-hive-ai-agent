"use client";

import type { BudgetSummary } from "@/lib/types";
import { formatRm } from "@/lib/utils";

export function BudgetBar({ budget }: { budget: BudgetSummary }) {
  const pct = Math.max(0, Math.min(100, budget.utilization_pct));
  const isOver = budget.remaining_myr < 0;

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Budget" value={formatRm(budget.budget_myr)} />
        <Stat label="Total" value={formatRm(budget.grand_total_myr || budget.total_cost_myr)} />
        <Stat label={isOver ? "Over budget" : "Remaining"} value={formatRm(Math.abs(budget.remaining_myr))} tone={isOver ? "danger" : "success"} />
      </div>
      <div className="mt-5 h-3 overflow-hidden rounded-full bg-stone-100">
        <div
          className={isOver ? "h-full rounded-full bg-red-600 transition-all duration-500" : "h-full rounded-full bg-teal-600 transition-all duration-500"}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-right font-mono text-xs text-stone-500">{pct}% used</p>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "success" | "danger" }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className={tone === "danger" ? "price text-red-600" : tone === "success" ? "price text-green-600" : "price"}>
        {value}
      </p>
    </div>
  );
}
