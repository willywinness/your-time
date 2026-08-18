"use client";

import { LOCATIONS, type LocationId } from "@/lib/constants";
import { cn } from "@/lib/cn";

export function LocationPicker({
  value,
  onChange,
  disabled,
}: {
  value: LocationId;
  onChange: (value: LocationId) => void;
  disabled?: boolean;
}) {
  return (
    <div>
      <span className="mb-2 block text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
        Where
      </span>
      <div className="grid grid-cols-4 gap-2">
        {LOCATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(item.id)}
            className={cn(
              "h-11 rounded-full text-sm font-medium",
              value === item.id ? "bg-ink text-white" : "bg-card text-ink",
              disabled && value !== item.id && "opacity-40",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
