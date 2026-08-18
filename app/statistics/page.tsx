"use client";

import { useMemo, useState } from "react";
import {
  earningsFromMs,
  formatHoursMinutes,
  formatMoney,
  hourlyRateFor,
  sessionMs,
  startOfMonth,
  startOfWeek,
  startOfYear,
  weekdayLabels,
} from "@/lib/format";
import { useNow, useStore } from "@/lib/store";

const ranges = ["Week", "Month", "Year", "All time"] as const;

export default function StatisticsPage() {
  const { sessions, projects, user } = useStore();
  const now = useNow(true);
  const [range, setRange] = useState<(typeof ranges)[number]>("Week");

  const from = useMemo(() => {
    if (range === "Week") return startOfWeek().getTime();
    if (range === "Month") return startOfMonth().getTime();
    if (range === "Year") return startOfYear().getTime();
    return 0;
  }, [range]);

  const inRange = sessions.filter((s) => new Date(s.startTime).getTime() >= from);
  const total = inRange.reduce((sum, s) => sum + sessionMs(s, now), 0);
  const totalPay = inRange.reduce(
    (sum, s) =>
      sum +
      earningsFromMs(
        sessionMs(s, now),
        hourlyRateFor(projects.find((p) => p.id === s.projectId), user),
      ),
    0,
  );
  const showPay = totalPay > 0 || (user?.hourlyRate ?? 0) > 0;

  const weekBars = useMemo(() => {
    const start = startOfWeek();
    return weekdayLabels().map((label, i) => {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      const keyStart = day.getTime();
      const keyEnd = keyStart + 86_400_000;
      const ms = sessions
        .filter((s) => {
          const t = new Date(s.startTime).getTime();
          return t >= keyStart && t < keyEnd;
        })
        .reduce((sum, s) => sum + sessionMs(s, now), 0);
      return { label, ms };
    });
  }, [sessions, now]);

  const byProject = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of inRange) {
      map[s.projectId] = (map[s.projectId] ?? 0) + sessionMs(s, now);
    }
    return Object.entries(map)
      .map(([id, ms]) => ({
        project: projects.find((p) => p.id === id),
        ms,
        pct: total > 0 ? Math.round((ms / total) * 100) : 0,
      }))
      .sort((a, b) => b.ms - a.ms);
  }, [inRange, projects, total, now]);

  const maxBar = Math.max(...weekBars.map((b) => b.ms), 1);

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <h1 className="text-3xl font-medium tracking-tight">Statistics</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {ranges.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRange(r)}
            className={`h-9 rounded-full px-3 text-sm ${
              range === r ? "bg-ink text-white" : "bg-card"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <section className="mt-12">
        <h2 className="text-sm font-medium tracking-[0.14em] text-muted uppercase">
          {range === "Week" ? "This week" : range}
        </h2>
        <p className="mt-2 text-4xl font-medium tracking-tight tabular-nums">
          {formatHoursMinutes(total)}
        </p>
        {showPay ? (
          <p className="mt-2 text-lg tabular-nums text-muted">
            {formatMoney(totalPay, user?.currency ?? "KR")}
          </p>
        ) : null}
      </section>

      {range === "Week" ? (
        <div className="mt-10 flex items-end gap-3">
          {weekBars.map((b) => (
            <div key={b.label} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-36 w-full items-end">
                <div
                  className="w-full rounded-t-md bg-ink/80"
                  style={{ height: `${Math.max(4, (b.ms / maxBar) * 100)}%` }}
                />
              </div>
              <span className="text-[11px] text-muted">{b.label}</span>
              <span className="text-[11px] tabular-nums text-muted">
                {(b.ms / 3_600_000).toFixed(1)}h
              </span>
            </div>
          ))}
        </div>
      ) : null}

      <section className="mt-14">
        <h2 className="text-sm font-medium tracking-[0.14em] text-muted uppercase">
          Time by project
        </h2>
        <div className="mt-5 flex flex-col gap-4">
          {byProject.length === 0 ? (
            <p className="text-muted">No tracked time yet.</p>
          ) : (
            byProject.map((row) => (
              <div key={row.project?.id ?? row.ms}>
                <div className="flex items-baseline justify-between">
                  <span>{row.project?.name ?? "Project"}</span>
                  <span className="text-right">
                    <span className="font-medium tabular-nums">{row.pct}%</span>
                    {showPay ? (
                      <span className="ml-3 text-sm tabular-nums text-muted">
                        {formatMoney(
                          earningsFromMs(row.ms, hourlyRateFor(row.project, user)),
                          user?.currency ?? "KR",
                        )}
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: row.project?.color ?? "#1A1A18",
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
