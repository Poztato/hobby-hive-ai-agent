"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { MALAYSIAN_CITIES } from "@/lib/constants";

export function LocationSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-stone-700">Location</span>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger className="flex h-11 w-full items-center justify-between rounded-lg border border-stone-200 bg-white px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-600">
          <Select.Value />
          <Select.Icon>
            <ChevronDown className="h-4 w-4 text-stone-500" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className="z-50 max-h-72 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg">
            <Select.Viewport className="p-1">
              {MALAYSIAN_CITIES.map((city) => (
                <Select.Item
                  key={city}
                  value={city}
                  className="relative flex cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm outline-none focus:bg-teal-50"
                >
                  <Select.ItemIndicator className="absolute left-2">
                    <Check className="h-4 w-4 text-teal-600" />
                  </Select.ItemIndicator>
                  <Select.ItemText>{city}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </label>
  );
}
