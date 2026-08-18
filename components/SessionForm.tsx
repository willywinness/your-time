"use client";

import { useState } from "react";
import { fromDatetimeLocal, localDateKey, pad } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { LocationId } from "@/lib/constants";
import type { TimeSession } from "@/lib/types";
import { DatePicker, TimePicker } from "./DatePicker";
import { LocationPicker } from "./LocationPicker";

function split(iso: string) {
  const d = new Date(iso);
  return {
    date: localDateKey(d),
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export function SessionForm({
  session,
  defaultProjectId,
  onDone,
}: {
  session?: TimeSession;
  defaultProjectId?: string;
  onDone: () => void;
}) {
  const { activeProjects, projects, addSession, updateSession, deleteSession, user } = useStore();
  const all = [...activeProjects, ...projects.filter((p) => p.archived)];
  const unique = Array.from(new Map(all.map((p) => [p.id, p])).values());

  const startParts = split(session?.startTime || new Date(Date.now() - 3_600_000).toISOString());
  const endParts = split(session?.endTime || new Date().toISOString());

  const [projectId, setProjectId] = useState(
    session?.projectId || defaultProjectId || unique[0]?.id || "",
  );
  const [startDate, setStartDate] = useState(startParts.date);
  const [startTime, setStartTime] = useState(startParts.time);
  const [endDate, setEndDate] = useState(endParts.date);
  const [endTime, setEndTime] = useState(endParts.time);
  const [note, setNote] = useState(session?.note ?? "");
  const [location, setLocation] = useState<LocationId>(
    session?.location || user?.lastLocation || "home",
  );

  function save() {
    const start = fromDatetimeLocal(`${startDate}T${startTime}`);
    const end = fromDatetimeLocal(`${endDate}T${endTime}`);
    if (new Date(end) <= new Date(start)) return;
    if (session) {
      updateSession(session.id, { projectId, startTime: start, endTime: end, note, location });
    } else {
      addSession({ projectId, startTime: start, endTime: end, note, location });
    }
    onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="mb-2 block text-sm text-muted">Project</span>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
        >
          {unique.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.archived ? " (archived)" : ""}
            </option>
          ))}
        </select>
      </label>
      <LocationPicker value={location} onChange={setLocation} />
      <DatePicker label="Start date" value={startDate} onChange={setStartDate} />
      <TimePicker label="Start time" value={startTime} onChange={setStartTime} />
      <DatePicker label="End date" value={endDate} onChange={setEndDate} />
      <TimePicker label="End time" value={endTime} onChange={setEndTime} />
      <label className="block">
        <span className="mb-2 block text-sm text-muted">Note</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
        />
      </label>
      <button
        type="button"
        onClick={save}
        className="mt-2 h-12 rounded-full bg-ink text-sm font-medium text-white"
      >
        Save
      </button>
      {session ? (
        <button
          type="button"
          onClick={() => {
            deleteSession(session.id);
            onDone();
          }}
          className="h-12 rounded-full text-sm text-muted"
        >
          Delete session
        </button>
      ) : null}
    </div>
  );
}
