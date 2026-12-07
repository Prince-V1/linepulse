"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DateRangePreset } from "@/lib/analytics/metrics";

interface DateRangeBarProps {
  currentPreset: DateRangePreset;
  fromValue?: string;
  toValue?: string;
}

const PRESETS: Array<{ key: Exclude<DateRangePreset, "custom">; label: string }> = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
];

export function DateRangeBar({
  currentPreset,
  fromValue = "",
  toValue = "",
}: DateRangeBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [showCustom, setShowCustom] = useState(currentPreset === "custom");
  const [from, setFrom] = useState(fromValue);
  const [to, setTo] = useState(toValue);

  function selectPreset(preset: Exclude<DateRangePreset, "custom">) {
    setShowCustom(false);
    router.push(`${pathname}?range=${preset}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to) return;
    router.push(
      `${pathname}?range=custom&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex flex-wrap rounded-md border border-[#D8DDE2] bg-white p-0.5">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => selectPreset(p.key)}
            className={cn(
              "rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              currentPreset === p.key && !showCustom
                ? "bg-[#20272D] text-white"
                : "text-[#5C6670] hover:text-[#171A1D]"
            )}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setShowCustom((prev) => !prev)}
          className={cn(
            "inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
            currentPreset === "custom" || showCustom
              ? "bg-[#20272D] text-white"
              : "text-[#5C6670] hover:text-[#171A1D]"
          )}
        >
          <Calendar className="h-3 w-3" />
          <span>Custom</span>
        </button>
      </div>

      {showCustom ? (
        <form onSubmit={applyCustom} className="flex flex-wrap items-center gap-1.5">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="Start date"
            className="h-8 rounded-md border border-[#D8DDE2] bg-white px-2 text-xs"
            required
          />
          <span className="text-xs text-[#5C6670]">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="End date"
            className="h-8 rounded-md border border-[#D8DDE2] bg-white px-2 text-xs"
            required
          />
          <Button type="submit" size="sm">
            Apply
          </Button>
        </form>
      ) : null}
    </div>
  );
}
