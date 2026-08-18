"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  endOfMonth,
  formatLongDate,
  localDateKey,
  pad,
  parseLocalDate,
  startOfMonth,
  weekdayLabels,
} from "@/lib/format";

function CalendarGrid({
  value,
  onSelect,
}: {
  value?: string;
  onSelect: (key: string) => void;
}) {
  const selected = value ? parseLocalDate(value) : new Date();
  const [cursor, setCursor] = useState(() => startOfMonth(selected));

  useEffect(() => {
    if (value) setCursor(startOfMonth(parseLocalDate(value)));
  }, [value]);

  const days = useMemo(() => {
    const start = startOfMonth(cursor);
    const end = endOfMonth(cursor);
    const lead = (start.getDay() + 6) % 7;
    const cells: { key: string; date: Date; inMonth: boolean }[] = [];
    for (let i = 0; i < lead; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() - (lead - i));
      cells.push({ key: localDateKey(d), date: d, inMonth: false });
    }
    for (let d = 1; d <= end.getDate(); d++) {
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), d);
      cells.push({ key: localDateKey(date), date, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const last = cells[cells.length - 1].date;
      const next = new Date(last);
      next.setDate(next.getDate() + 1);
      cells.push({ key: localDateKey(next), date: next, inMonth: false });
    }
    return cells;
  }, [cursor]);

  const today = localDateKey(new Date());

  return (
    <div>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-card"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <p className="text-lg font-medium tracking-tight">
          {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-card"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[11px] tracking-[0.08em] text-muted uppercase">
        {weekdayLabels().map((d) => (
          <div key={d} className="py-2">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((cell) => {
          const isSelected = value === cell.key;
          const isToday = today === cell.key;
          return (
            <button
              key={cell.key + String(cell.inMonth)}
              type="button"
              onClick={() => cell.inMonth && onSelect(cell.key)}
              className={cn(
                "flex h-12 items-center justify-center rounded-2xl text-base tabular-nums",
                !cell.inMonth && "opacity-25",
                isSelected && "bg-ink text-white",
                !isSelected && isToday && "bg-card",
                !isSelected && cell.inMonth && "hover:bg-card",
              )}
            >
              {cell.date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = "Choose date",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      {label ? <span className="mb-2 block text-sm text-muted">{label}</span> : null}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-14 w-full items-center rounded-2xl bg-card px-4 text-left text-base"
      >
        {value ? formatLongDate(parseLocalDate(value)) : <span className="text-muted">{placeholder}</span>}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Close calendar"
            className="absolute inset-0 bg-ink/25"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-t-3xl bg-canvas px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:rounded-3xl sm:pb-6">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line sm:hidden" />
            <h2 className="mb-5 text-xl font-medium tracking-tight">Choose date</h2>
            <CalendarGrid
              value={value}
              onSelect={(key) => {
                onChange(key);
                setOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function TimePicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hours, minutes] = value.split(":").map(Number);
  const hour = Number.isFinite(hours) ? hours : 9;
  const minute = Number.isFinite(minutes) ? minutes : 0;

  const minuteOptions = Array.from({ length: 12 }, (_, i) => i * 5);
  if (!minuteOptions.includes(minute)) minuteOptions.push(minute);
  minuteOptions.sort((a, b) => a - b);

  return (
    <div>
      {label ? <span className="mb-2 block text-sm text-muted">{label}</span> : null}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-14 w-full items-center rounded-2xl bg-card px-4 text-left text-2xl font-medium tabular-nums"
      >
        {pad(hour)}:{pad(minute)}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Close time"
            className="absolute inset-0 bg-ink/25"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-t-3xl bg-canvas px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:rounded-3xl sm:pb-6">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line sm:hidden" />
            <h2 className="mb-5 text-xl font-medium tracking-tight">Choose time</h2>
            <p className="mb-4 text-sm text-muted">Hour</p>
            <div className="grid grid-cols-6 gap-2">
              {Array.from({ length: 24 }, (_, h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChange(`${pad(h)}:${pad(minute)}`)}
                  className={cn(
                    "h-12 rounded-2xl text-sm tabular-nums",
                    h === hour ? "bg-ink text-white" : "bg-card",
                  )}
                >
                  {pad(h)}
                </button>
              ))}
            </div>
            <p className="mt-6 mb-4 text-sm text-muted">Minute</p>
            <div className="grid grid-cols-6 gap-2">
              {minuteOptions.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange(`${pad(hour)}:${pad(m)}`)}
                  className={cn(
                    "h-12 rounded-2xl text-sm tabular-nums",
                    m === minute ? "bg-ink text-white" : "bg-card",
                  )}
                >
                  {pad(m)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-6 h-12 w-full rounded-full bg-ink text-sm font-medium text-white"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
