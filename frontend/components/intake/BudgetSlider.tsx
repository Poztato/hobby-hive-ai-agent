"use client";

import * as Slider from "@radix-ui/react-slider";
import { useEffect, useState } from "react";
import { formatRm } from "@/lib/utils";

export function BudgetSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [otherInput, setOtherInput] = useState(value > 1000 ? String(value) : "");
  const sliderValue = Math.min(Math.max(value, 0), 1000);

  useEffect(() => {
    setOtherInput(value > 1000 ? String(value) : "");
  }, [value]);

  function handleOtherChange(next: string) {
    setOtherInput(next);
    const parsed = Number(next);
    if (Number.isFinite(parsed) && parsed > 1000) {
      onChange(parsed);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-stone-700">Budget</span>
        <span className="rounded-lg bg-stone-50 px-3 py-2 font-mono text-sm font-semibold text-teal-700">
          {formatRm(value)}
        </span>
      </div>
      <Slider.Root
        min={0}
        max={1000}
        step={50}
        value={[sliderValue]}
        onValueChange={([next]) => onChange(next)}
        className="relative flex h-5 touch-none select-none items-center"
      >
        <Slider.Track className="relative h-2 grow rounded-full bg-stone-200">
          <Slider.Range className="absolute h-full rounded-full bg-teal-600" />
        </Slider.Track>
        <Slider.Thumb className="block h-5 w-5 rounded-full border-2 border-white bg-teal-600 shadow-md focus:outline-none focus:ring-2 focus:ring-teal-600" />
      </Slider.Root>
      <div className="flex justify-between text-xs text-stone-500">
        <span>RM 0</span>
        <span className="font-mono text-teal-700">{formatRm(sliderValue)}</span>
        <span>RM 1,000</span>
      </div>
      <label className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Other:
        </span>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-stone-500">RM</span>
          <input
            type="number"
            min={1001}
            step={50}
            inputMode="numeric"
            placeholder="Higher budget"
            value={otherInput}
            onBlur={() => {
              const parsed = Number(otherInput);
              if (!otherInput.trim()) {
                onChange(sliderValue);
                return;
              }
              if (!Number.isFinite(parsed) || parsed <= 1000) {
                setOtherInput(value > 1000 ? String(value) : "");
              }
            }}
            onChange={(event) => handleOtherChange(event.target.value)}
            className="h-10 min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>
      </label>
    </div>
  );
}
