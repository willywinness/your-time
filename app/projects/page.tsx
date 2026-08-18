"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { earningsFromMs, formatHoursMinutes, formatMoney, hourlyRateFor, sessionMs } from "@/lib/format";
import { PROJECT_COLORS } from "@/lib/constants";
import { useNow, useStore } from "@/lib/store";
import { ColorPicker } from "@/components/ColorPicker";
import { Sheet } from "@/components/Sheet";

export default function ProjectsPage() {
  const { projects, sessions, createProject, user } = useStore();
  const now = useNow(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [rate, setRate] = useState("");

  const stats = useMemo(() => {
    const map: Record<string, { ms: number; count: number }> = {};
    for (const s of sessions) {
      if (!map[s.projectId]) map[s.projectId] = { ms: 0, count: 0 };
      map[s.projectId].ms += sessionMs(s, now);
      if (s.endTime) map[s.projectId].count += 1;
    }
    return map;
  }, [sessions, now]);

  const active = projects.filter((p) => !p.archived);
  const archived = projects.filter((p) => p.archived);

  function create() {
    if (!name.trim()) return;
    const parsed = Number(rate.replace(",", "."));
    createProject({
      name,
      color,
      hourlyRate: rate.trim() && Number.isFinite(parsed) ? parsed : user?.hourlyRate || null,
    });
    setName("");
    setRate("");
    setOpen(false);
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-medium tracking-tight">Projects</h1>
        <button
          type="button"
          onClick={() => {
            setRate(user?.hourlyRate ? String(user.hourlyRate) : "");
            setOpen(true);
          }}
          className="flex h-11 items-center gap-1 rounded-full bg-ink px-4 text-sm font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          New
        </button>
      </div>

      <div className="mt-8 flex flex-col">
        {active.length === 0 ? (
          <p className="text-muted">Create a project to start tracking.</p>
        ) : (
          active.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="flex items-center justify-between border-b border-line py-5"
            >
              <span>
                <span className="flex items-center gap-3 text-lg">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {stats[p.id]?.count ?? 0} sessions
                  {hourlyRateFor(p, user) > 0
                    ? ` · ${formatMoney(hourlyRateFor(p, user), user?.currency ?? "KR")}/h`
                    : ""}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-xl font-medium tabular-nums">
                  {formatHoursMinutes(stats[p.id]?.ms ?? 0)}
                </span>
                {hourlyRateFor(p, user) > 0 ? (
                  <span className="mt-0.5 block text-sm tabular-nums text-muted">
                    {formatMoney(
                      earningsFromMs(stats[p.id]?.ms ?? 0, hourlyRateFor(p, user)),
                      user?.currency ?? "KR",
                    )}
                  </span>
                ) : null}
              </span>
            </Link>
          ))
        )}
      </div>

      {archived.length > 0 ? (
        <>
          <h2 className="mt-12 text-sm font-medium tracking-[0.14em] text-muted uppercase">
            Archived
          </h2>
          <div className="mt-3 flex flex-col">
            {archived.map((p) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex items-center justify-between border-b border-line py-4 text-muted"
              >
                <span>{p.name}</span>
                <span className="tabular-nums">{formatHoursMinutes(stats[p.id]?.ms ?? 0)}</span>
              </Link>
            ))}
          </div>
        </>
      ) : null}

      <Sheet open={open} onClose={() => setOpen(false)} title="New project">
        <label className="block">
          <span className="mb-2 block text-sm text-muted">Project name</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="Rottefella"
            className="w-full rounded-2xl bg-card px-4 py-3.5 text-lg outline-none"
          />
        </label>
        <div className="mt-5">
          <span className="mb-3 block text-sm text-muted">
            Hourly rate{user?.currency ? ` (${user.currency})` : ""}
          </span>
          <input
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="250"
            className="w-full rounded-2xl bg-card px-4 py-3.5 text-lg outline-none tabular-nums"
          />
        </div>
        <div className="mt-5">
          <span className="mb-3 block text-sm text-muted">Color</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <button
          type="button"
          onClick={create}
          disabled={!name.trim()}
          className="mt-6 h-14 w-full rounded-full bg-ink text-base font-medium text-white disabled:opacity-30"
        >
          Create project
        </button>
      </Sheet>
    </div>
  );
}
