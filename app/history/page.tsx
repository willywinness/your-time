"use client";

import { useMemo, useState } from "react";
import {
  earningsFromMs,
  formatDateHeading,
  formatHoursMinutes,
  formatMoney,
  formatTime,
  hourlyRateFor,
  locationLabel,
  localDateKey,
  sessionMs,
  startOfMonth,
  startOfWeek,
} from "@/lib/format";
import { useNow, useStore } from "@/lib/store";
import { SessionForm } from "@/components/SessionForm";
import { DatePicker } from "@/components/DatePicker";
import { Sheet } from "@/components/Sheet";
import type { TimeSession } from "@/lib/types";

const filters = ["All", "This week", "This month"] as const;

export default function HistoryPage() {
  const { sessions, projects, activeProjects, user } = useStore();
  const now = useNow(true);
  const [range, setRange] = useState<(typeof filters)[number]>("All");
  const [projectId, setProjectId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<TimeSession | null>(null);

  const filtered = useMemo(() => {
    const week = startOfWeek().getTime();
    const month = startOfMonth().getTime();
    const fromMs = from ? new Date(from).setHours(0, 0, 0, 0) : 0;
    const toMs = to ? new Date(to).setHours(23, 59, 59, 999) : Infinity;
    return sessions
      .filter((s) => s.endTime)
      .filter((s) => (projectId === "all" ? true : s.projectId === projectId))
      .filter((s) => {
        const t = new Date(s.startTime).getTime();
        if (range === "This week") return t >= week;
        if (range === "This month") return t >= month;
        return t >= fromMs && t <= toMs;
      })
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [sessions, projectId, range, from, to]);

  const summary = useMemo(() => {
    let ms = 0;
    let pay = 0;
    for (const s of filtered) {
      const duration = sessionMs(s, now);
      ms += duration;
      pay += earningsFromMs(
        duration,
        hourlyRateFor(projects.find((p) => p.id === s.projectId), user),
      );
    }
    return { ms, pay };
  }, [filtered, now, projects, user]);

  const groups = useMemo(() => {
    const map = new Map<string, TimeSession[]>();
    for (const s of filtered) {
      const key = localDateKey(new Date(s.startTime));
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <h1 className="text-3xl font-medium tracking-tight">History</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => {
              setRange(f);
              setFrom("");
              setTo("");
            }}
            className={`h-9 rounded-full px-3 text-sm ${
              range === f && !from && !to ? "bg-ink text-white" : "bg-card text-ink"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-11 rounded-2xl bg-card px-3 text-sm outline-none"
        >
          <option value="all">All projects</option>
          {activeProjects.concat(projects.filter((p) => p.archived)).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <DatePicker
          value={from}
          onChange={(value) => {
            setFrom(value);
            setRange("All");
          }}
          placeholder="From"
        />
        <DatePicker
          value={to}
          onChange={(value) => {
            setTo(value);
            setRange("All");
          }}
          placeholder="To"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="mt-8">
          <p className="text-2xl font-medium tabular-nums">{formatHoursMinutes(summary.ms)}</p>
          {summary.pay > 0 || (user?.hourlyRate ?? 0) > 0 ? (
            <p className="mt-1 text-sm tabular-nums text-muted">
              {formatMoney(summary.pay, user?.currency ?? "KR")}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-10 flex flex-col gap-10">
        {groups.length === 0 ? (
          <p className="text-muted">No sessions in this range.</p>
        ) : (
          groups.map(([day, list]) => (
            <section key={day}>
              <h2 className="text-sm font-medium tracking-[0.12em] text-muted uppercase">
                {formatDateHeading(day)}
              </h2>
              <div className="mt-3 flex flex-col">
                {list.map((s) => {
                  const p = projects.find((x) => x.id === s.projectId);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setEditing(s)}
                      className="flex items-baseline justify-between py-3 text-left"
                    >
                      <span>
                        <span className="block">{p?.name ?? "Project"}</span>
                        <span className="text-sm text-muted">
                          {formatTime(new Date(s.startTime))} →{" "}
                          {s.endTime ? formatTime(new Date(s.endTime)) : ""}
                          {s.location ? ` · ${locationLabel(s.location)}` : ""}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block text-lg font-medium tabular-nums">
                          {formatHoursMinutes(sessionMs(s, now))}
                        </span>
                        {hourlyRateFor(p, user) > 0 ? (
                          <span className="text-sm tabular-nums text-muted">
                            {formatMoney(
                              earningsFromMs(sessionMs(s, now), hourlyRateFor(p, user)),
                              user?.currency ?? "KR",
                            )}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Edit session">
        {editing ? <SessionForm session={editing} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </div>
  );
}
