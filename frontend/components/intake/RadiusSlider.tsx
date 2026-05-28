"use client";

import * as Slider from "@radix-ui/react-slider";

export function RadiusSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <label className="block space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-stone-700">Travel radius</span>
        <span className="font-mono text-sm font-semibold text-teal-700">{value} km</span>
      </div>
      <Slider.Root
        min={1}
        max={50}
        step={1}
        value={[value]}
        onValueChange={([next]) => onChange(next)}
        className="relative flex h-5 touch-none select-none items-center"
      >
        <Slider.Track className="relative h-2 grow rounded-full bg-stone-200">
          <Slider.Range className="absolute h-full rounded-full bg-amber-500" />
        </Slider.Track>
        <Slider.Thumb className="block h-5 w-5 rounded-full border-2 border-white bg-amber-500 shadow-md focus:outline-none focus:ring-2 focus:ring-amber-500" />
      </Slider.Root>
      <div className="flex justify-between text-xs text-stone-500">
        <span>1 km</span>
        <span>50 km</span>
      </div>
    </label>
  );
}
