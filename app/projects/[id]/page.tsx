"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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
import { ColorPicker } from "@/components/ColorPicker";
import { SessionForm } from "@/components/SessionForm";
import { Sheet } from "@/components/Sheet";
import { PROJECT_COLORS } from "@/lib/constants";
import type { TimeSession } from "@/lib/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { projects, sessions, updateProject, deleteProject, user } = useStore();
  const now = useNow(true);
  const project = projects.find((p) => p.id === id);
  const [edit, setEdit] = useState(false);
  const [add, setAdd] = useState(false);
  const [editing, setEditing] = useState<TimeSession | null>(null);
  const [name, setName] = useState(project?.name ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState(project?.color ?? PROJECT_COLORS[0]);
  const [rate, setRate] = useState(project?.hourlyRate ? String(project.hourlyRate) : "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const projectSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.projectId === id && s.endTime)
        .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [sessions, id],
  );

  const totals = useMemo(() => {
    const week = startOfWeek().getTime();
    const month = startOfMonth().getTime();
    let all = 0;
    let weekMs = 0;
    let monthMs = 0;
    let allPay = 0;
    let weekPay = 0;
    let monthPay = 0;
    const rate = hourlyRateFor(project, user);
    for (const s of sessions.filter((x) => x.projectId === id)) {
      const ms = sessionMs(s, now);
      const pay = earningsFromMs(ms, rate);
      all += ms;
      allPay += pay;
      const start = new Date(s.startTime).getTime();
      if (start >= week) {
        weekMs += ms;
        weekPay += pay;
      }
      if (start >= month) {
        monthMs += ms;
        monthPay += pay;
      }
    }
    return { all, weekMs, monthMs, allPay, weekPay, monthPay };
  }, [sessions, id, now, project, user]);

  const groups = useMemo(() => {
    const map = new Map<string, TimeSession[]>();
    for (const s of projectSessions) {
      const key = localDateKey(new Date(s.startTime));
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [projectSessions]);

  if (!project) {
    return (
      <div className="px-6 py-12">
        <p className="text-muted">Project not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 md:py-12">
      <button type="button" onClick={() => router.back()} className="text-sm text-muted">
        Back
      </button>
      <div className="mt-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-medium tracking-tight">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: project.color }} />
            {project.name}
          </h1>
          <p className="mt-3 text-2xl font-medium tabular-nums">
            {formatHoursMinutes(totals.all)} total
          </p>
          {hourlyRateFor(project, user) > 0 ? (
            <p className="mt-1 text-sm tabular-nums text-muted">
              {formatMoney(hourlyRateFor(project, user), user?.currency ?? "KR")}/h
              {totals.allPay > 0 ? ` · ${formatMoney(totals.allPay, user?.currency ?? "KR")}` : ""}
            </p>
          ) : null}
        </div>
        <button type="button" onClick={() => setEdit(true)} className="text-sm text-muted">
          Edit
        </button>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4">
        <div>
          <p className="text-sm text-muted">This week</p>
          <p className="mt-1 text-lg font-medium tabular-nums">{formatHoursMinutes(totals.weekMs)}</p>
          {hourlyRateFor(project, user) > 0 ? (
            <p className="mt-0.5 text-sm tabular-nums text-muted">
              {formatMoney(totals.weekPay, user?.currency ?? "KR")}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-sm text-muted">This month</p>
          <p className="mt-1 text-lg font-medium tabular-nums">{formatHoursMinutes(totals.monthMs)}</p>
          {hourlyRateFor(project, user) > 0 ? (
            <p className="mt-0.5 text-sm tabular-nums text-muted">
              {formatMoney(totals.monthPay, user?.currency ?? "KR")}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-sm text-muted">Sessions</p>
          <p className="mt-1 text-lg font-medium tabular-nums">{projectSessions.length}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setAdd(true)}
        className="mt-8 h-11 rounded-full bg-card px-4 text-sm font-medium"
      >
        + Add time
      </button>

      <div className="mt-10 flex flex-col gap-10">
        {groups.length === 0 ? (
          <p className="text-muted">No sessions yet.</p>
        ) : (
          groups.map(([day, list]) => {
            const dayTotal = list.reduce((sum, s) => sum + sessionMs(s), 0);
            const dayPay = earningsFromMs(dayTotal, hourlyRateFor(project, user));
            return (
              <section key={day}>
                <h2 className="text-lg font-medium">{formatDateHeading(day)}</h2>
                <div className="mt-3 flex flex-col">
                  {list.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setEditing(s)}
                      className="flex items-baseline justify-between py-3 text-left"
                    >
                      <span className="text-muted">
                        {formatTime(new Date(s.startTime))} –{" "}
                        {s.endTime ? formatTime(new Date(s.endTime)) : "now"}
                        {s.location ? ` · ${locationLabel(s.location)}` : ""}
                      </span>
                      <span className="text-right">
                        <span className="block font-medium tabular-nums">
                          {formatHoursMinutes(sessionMs(s))}
                        </span>
                        {hourlyRateFor(project, user) > 0 ? (
                          <span className="text-sm tabular-nums text-muted">
                            {formatMoney(
                              earningsFromMs(sessionMs(s), hourlyRateFor(project, user)),
                              user?.currency ?? "KR",
                            )}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 flex justify-between text-sm">
                  <span className="text-muted">Daily total</span>
                  <span className="text-right">
                    <span className="block font-medium tabular-nums">{formatHoursMinutes(dayTotal)}</span>
                    {hourlyRateFor(project, user) > 0 ? (
                      <span className="tabular-nums text-muted">
                        {formatMoney(dayPay, user?.currency ?? "KR")}
                      </span>
                    ) : null}
                  </span>
                </p>
              </section>
            );
          })
        )}
      </div>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Edit project">
        <label className="block">
          <span className="mb-2 block text-sm text-muted">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
          />
        </label>
        <label className="mt-4 block">
          <span className="mb-2 block text-sm text-muted">Description</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
          />
        </label>
        <div className="mt-4">
          <span className="mb-3 block text-sm text-muted">Color</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-sm text-muted">
            Hourly rate{user?.currency ? ` (${user.currency})` : ""}
          </span>
          <input
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="250"
            className="w-full rounded-2xl bg-card px-4 py-3 outline-none tabular-nums"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            const parsed = rate.trim() === "" ? null : Number(rate.replace(",", "."));
            updateProject(project.id, {
              name,
              description,
              color,
              hourlyRate: parsed != null && Number.isFinite(parsed) ? parsed : null,
            });
            setEdit(false);
          }}
          className="mt-6 h-12 w-full rounded-full bg-ink text-sm font-medium text-white"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => {
            updateProject(project.id, { archived: !project.archived });
            setEdit(false);
          }}
          className="mt-2 h-12 w-full rounded-full text-sm text-muted"
        >
          {project.archived ? "Unarchive" : "Archive project"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="h-12 w-full rounded-full text-sm text-muted"
        >
          Delete project
        </button>
      </Sheet>

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete project?">
        <p className="text-muted">This removes the project and all of its sessions.</p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            className="h-12 flex-1 rounded-full bg-card text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              deleteProject(project.id);
              router.replace("/projects");
            }}
            className="h-12 flex-1 rounded-full bg-ink text-sm font-medium text-white"
          >
            Delete
          </button>
        </div>
      </Sheet>

      <Sheet open={add} onClose={() => setAdd(false)} title="Add time">
        <SessionForm defaultProjectId={project.id} onDone={() => setAdd(false)} />
      </Sheet>
      <Sheet open={!!editing} onClose={() => setEditing(null)} title="Edit session">
        {editing ? <SessionForm session={editing} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </div>
  );
}
