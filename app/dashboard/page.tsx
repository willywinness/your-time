"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  earningsFromMs,
  formatHoursMinutes,
  formatMoney,
  hourlyRateFor,
  sessionMs,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "@/lib/format";
import { useNow, useStore } from "@/lib/store";

export default function DashboardPage() {
  const { sessions, activeProjects, projects, user } = useStore();
  const now = useNow(true);
  const currency = user?.currency ?? "KR";

  const totals = useMemo(() => {
    const today = startOfDay().getTime();
    const week = startOfWeek().getTime();
    const month = startOfMonth().getTime();
    let todayMs = 0;
    let weekMs = 0;
    let monthMs = 0;
    let allMs = 0;
    let todayPay = 0;
    let weekPay = 0;
    let monthPay = 0;
    let allPay = 0;
    const byProject: Record<string, { ms: number; pay: number }> = {};
    for (const s of sessions) {
      const project = projects.find((p) => p.id === s.projectId);
      const ms = sessionMs(s, now);
      const pay = earningsFromMs(ms, hourlyRateFor(project, user));
      const start = new Date(s.startTime).getTime();
      allMs += ms;
      allPay += pay;
      if (start >= today) {
        todayMs += ms;
        todayPay += pay;
      }
      if (start >= week) {
        weekMs += ms;
        weekPay += pay;
      }
      if (start >= month) {
        monthMs += ms;
        monthPay += pay;
      }
      const prev = byProject[s.projectId] ?? { ms: 0, pay: 0 };
      byProject[s.projectId] = { ms: prev.ms + ms, pay: prev.pay + pay };
    }
    return { todayMs, weekMs, monthMs, allMs, todayPay, weekPay, monthPay, allPay, byProject };
  }, [sessions, now, projects, user]);

  const list = [...activeProjects, ...projects.filter((p) => p.archived)].filter(
    (p, i, arr) => arr.findIndex((x) => x.id === p.id) === i,
  );

  const showPay = (user?.hourlyRate ?? 0) > 0 || list.some((p) => (p.hourlyRate ?? 0) > 0);

  const cards = [
    ["Today", totals.todayMs, totals.todayPay],
    ["This week", totals.weekMs, totals.weekPay],
    ["This month", totals.monthMs, totals.monthPay],
    ["All time", totals.allMs, totals.allPay],
  ] as const;

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <h1 className="text-3xl font-medium tracking-tight">Dashboard</h1>
      <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8">
        {cards.map(([label, ms, pay]) => (
          <div key={label}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-3xl font-medium tracking-tight tabular-nums">
              {formatHoursMinutes(ms)}
            </p>
            {showPay ? (
              <p className="mt-1 text-sm tabular-nums text-muted">{formatMoney(pay, currency)}</p>
            ) : null}
          </div>
        ))}
      </div>

      {showPay && user?.hourlyRate ? (
        <p className="mt-10 text-sm text-muted">
          Based on {formatMoney(user.hourlyRate, currency)} per hour.
        </p>
      ) : !showPay ? (
        <Link href="/settings" className="mt-10 inline-block text-sm text-muted">
          Set an hourly rate in Profile to see pay summaries.
        </Link>
      ) : null}

      <h2 className="mt-14 text-sm font-medium tracking-[0.14em] text-muted uppercase">
        Projects
      </h2>
      <div className="mt-5 flex flex-col">
        {list.length === 0 ? (
          <p className="text-muted">No projects yet.</p>
        ) : (
          list.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="flex items-baseline justify-between border-b border-line py-4"
            >
              <span className="flex items-center gap-3 text-lg">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                {p.name}
              </span>
              <span className="text-right">
                <span className="block text-lg font-medium tabular-nums">
                  {formatHoursMinutes(totals.byProject[p.id]?.ms ?? 0)}
                </span>
                {showPay ? (
                  <span className="mt-0.5 block text-sm tabular-nums text-muted">
                    {formatMoney(totals.byProject[p.id]?.pay ?? 0, currency)}
                  </span>
                ) : null}
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
