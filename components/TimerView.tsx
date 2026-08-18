"use client";

import { useMemo, useState } from "react";
import { useNow, useStore } from "@/lib/store";
import {
  earningsFromMs,
  formatHoursMinutes,
  formatMoney,
  formatTime,
  formatTimer,
  greeting,
  hourlyRateFor,
  locationLabel,
  sessionMs,
  startOfDay,
  startOfWeek,
} from "@/lib/format";
import { ProjectPicker } from "./ProjectPicker";
import { LocationPicker } from "./LocationPicker";
import { Sheet } from "./Sheet";

export function TimerView() {
  const {
    user,
    selectedProject,
    activeSession,
    startTimer,
    stopTimer,
    sessions,
    projects,
    updateSession,
    setLocation,
  } = useStore();
  const now = useNow(!!activeSession);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [stoppedId, setStoppedId] = useState<string | null>(null);

  const elapsed = activeSession ? sessionMs(activeSession, now) : 0;
  const showPay =
    (user?.hourlyRate ?? 0) > 0 || projects.some((p) => (p.hourlyRate ?? 0) > 0);
  const runningProject = activeSession
    ? projects.find((p) => p.id === activeSession.projectId)
    : selectedProject;

  const totals = useMemo(() => {
    const today = startOfDay().getTime();
    const week = startOfWeek().getTime();
    let todayMs = 0;
    let weekMs = 0;
    let todayPay = 0;
    let weekPay = 0;
    for (const s of sessions) {
      const project = projects.find((p) => p.id === s.projectId);
      const ms = sessionMs(s, now);
      const pay = earningsFromMs(ms, hourlyRateFor(project, user));
      const start = new Date(s.startTime).getTime();
      if (start >= today) {
        todayMs += ms;
        todayPay += pay;
      }
      if (start >= week) {
        weekMs += ms;
        weekPay += pay;
      }
    }
    return { todayMs, weekMs, todayPay, weekPay };
  }, [sessions, now, projects, user]);

  function onStart() {
    if (!selectedProject) return;
    startTimer(selectedProject.id, user?.lastLocation || "home");
  }

  function onStop() {
    const stopped = stopTimer();
    setNote("");
    setStoppedId(stopped?.id ?? null);
    setNoteOpen(true);
  }

  function saveNote() {
    if (stoppedId && note.trim()) updateSession(stoppedId, { note: note.trim() });
    setNoteOpen(false);
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-6 pt-4 pb-8 md:pt-10">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>
      <h1 className="mt-6 text-[32px] leading-tight font-medium tracking-tight">
        {user ? greeting(user.name) : "Welcome"}
      </h1>

      <div className="mt-10">
        <ProjectPicker />
      </div>

      <div className="mt-8">
        <LocationPicker
          value={activeSession?.location || user?.lastLocation || "home"}
          onChange={setLocation}
        />
      </div>

      <div className="mt-14 flex flex-1 flex-col items-center text-center">
        <p className="font-mono text-[56px] leading-none font-medium tracking-tight tabular-nums sm:text-[72px]">
          {formatTimer(elapsed)}
        </p>
        {activeSession ? (
          <p className="mt-4 text-muted">
            Tracking {runningProject?.name ?? "project"}
            <br />
            Started at {formatTime(new Date(activeSession.startTime))}
            {activeSession.location ? ` · ${locationLabel(activeSession.location)}` : ""}
          </p>
        ) : (
          <p className="mt-4 h-[48px] text-muted">Ready when you are</p>
        )}

        <button
          type="button"
          onClick={activeSession ? onStop : onStart}
          disabled={!activeSession && !selectedProject}
          className="mt-10 h-16 w-full max-w-xs rounded-full bg-ink text-lg font-medium tracking-wide text-white transition active:scale-[0.98] disabled:opacity-30"
        >
          {activeSession ? "Stop" : "Start"}
        </button>
      </div>

      <div className="mt-auto grid grid-cols-2 gap-8 pt-12">
        <div>
          <p className="text-sm text-muted">Today</p>
          <p className="mt-1 text-2xl font-medium tracking-tight tabular-nums">
            {formatHoursMinutes(totals.todayMs)}
          </p>
          {showPay ? (
            <p className="mt-1 text-sm tabular-nums text-muted">
              {formatMoney(totals.todayPay, user?.currency ?? "KR")}
            </p>
          ) : null}
        </div>
        <div>
          <p className="text-sm text-muted">This week</p>
          <p className="mt-1 text-2xl font-medium tracking-tight tabular-nums">
            {formatHoursMinutes(totals.weekMs)}
          </p>
          {showPay ? (
            <p className="mt-1 text-sm tabular-nums text-muted">
              {formatMoney(totals.weekPay, user?.currency ?? "KR")}
            </p>
          ) : null}
        </div>
      </div>

      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title="What did you work on?">
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Prototype surfboard mounting system"
          rows={3}
          className="w-full resize-none rounded-2xl bg-card px-4 py-3 outline-none"
        />
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => setNoteOpen(false)}
            className="h-12 flex-1 rounded-full bg-card text-sm font-medium"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={saveNote}
            className="h-12 flex-1 rounded-full bg-ink text-sm font-medium text-white"
          >
            Save
          </button>
        </div>
      </Sheet>
    </div>
  );
}
