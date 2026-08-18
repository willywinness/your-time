"use client";

import { PROJECT_COLORS } from "@/lib/constants";
import { cn } from "@/lib/cn";

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {PROJECT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={color}
          onClick={() => onChange(color)}
          className={cn(
            "h-11 w-11 rounded-full transition",
            value === color ? "ring-2 ring-ink ring-offset-2 ring-offset-canvas" : "",
          )}
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}
