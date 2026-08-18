"use client";

import { useMemo, useState } from "react";
import {
  earningsFromMs,
  endOfMonth,
  formatHoursDecimal,
  formatHoursMinutes,
  formatLongDate,
  formatMoney,
  formatTime,
  hourlyRateFor,
  locationLabel,
  localDateKey,
  sessionMs,
  startOfMonth,
  weekdayLabels,
} from "@/lib/format";
import { cn } from "@/lib/cn";
import { useNow, useStore } from "@/lib/store";
import { Sheet } from "@/components/Sheet";
import { ChevronLeft, ChevronRight } from "lucide-react";

function intensity(ms: number) {
  const h = ms / 3_600_000;
  if (h <= 0) return 0;
  if (h < 2) return 0.16;
  if (h < 5) return 0.32;
  return 0.5;
}

export default function CalendarPage() {
  const { sessions, projects, user } = useStore();
  const now = useNow(true);
  const [cursor, setCursor] = useState(() => startOfMonth());
  const [selected, setSelected] = useState<string | null>(null);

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
      const d = new Date(last);
      d.setDate(d.getDate() + 1);
      cells.push({ key: localDateKey(d), date: d, inMonth: false });
    }
    return cells;
  }, [cursor]);

  const byDay = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of sessions) {
      const key = localDateKey(new Date(s.startTime));
      map[key] = (map[key] ?? 0) + sessionMs(s, now);
    }
    return map;
  }, [sessions, now]);

  const daySessions = selected
    ? sessions
        .filter((s) => localDateKey(new Date(s.startTime)) === selected && s.endTime)
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    : [];

  const dayTotal = daySessions.reduce((sum, s) => sum + sessionMs(s), 0);
  const dayPay = daySessions.reduce(
    (sum, s) =>
      sum +
      earningsFromMs(
        sessionMs(s),
        hourlyRateFor(projects.find((p) => p.id === s.projectId), user),
      ),
    0,
  );

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium tracking-tight">
          {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </h1>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-card"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-card"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-7 gap-1 text-center text-[11px] tracking-[0.08em] text-muted uppercase">
        {weekdayLabels().map((d) => (
          <div key={d} className="py-2">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((cell) => {
          const ms = byDay[cell.key] ?? 0;
          const a = intensity(ms);
          return (
            <button
              key={cell.key + String(cell.inMonth)}
              type="button"
              onClick={() => cell.inMonth && setSelected(cell.key)}
              className={cn(
                "flex min-h-[68px] flex-col items-center rounded-2xl py-2",
                !cell.inMonth && "opacity-30",
              )}
              style={
                a
                  ? { backgroundColor: `rgba(63, 107, 82, ${a})` }
                  : undefined
              }
            >
              <span className="text-sm">{cell.date.getDate()}</span>
              {ms > 0 && cell.inMonth ? (
                <span className="mt-1 text-[11px] tabular-nums">{formatHoursDecimal(ms)}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <Sheet
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? formatLongDate(new Date(selected + "T12:00:00")) : ""}
      >
        <p className="mb-5 text-lg">
          Total: <span className="font-medium tabular-nums">{formatHoursMinutes(dayTotal)}</span>
          {dayPay > 0 ? (
            <span className="ml-3 text-muted tabular-nums">
              {formatMoney(dayPay, user?.currency ?? "KR")}
            </span>
          ) : null}
        </p>
        {daySessions.length === 0 ? (
          <p className="text-muted">No sessions this day.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {daySessions.map((s) => {
              const p = projects.find((x) => x.id === s.projectId);
              return (
                <div key={s.id}>
                  <p className="font-medium">{p?.name ?? "Project"}</p>
                  <p className="text-sm text-muted">
                    {formatTime(new Date(s.startTime))}–{s.endTime ? formatTime(new Date(s.endTime)) : ""}
                    {s.location ? ` · ${locationLabel(s.location)}` : ""}
                    <span className="ml-3 font-medium text-ink tabular-nums">
                      {formatHoursMinutes(sessionMs(s))}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Sheet>
    </div>
  );
}
