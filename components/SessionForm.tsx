"use client";

import { useState } from "react";
import { fromDatetimeLocal, toDatetimeLocal } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { TimeSession } from "@/lib/types";

export function SessionForm({
  session,
  defaultProjectId,
  onDone,
}: {
  session?: TimeSession;
  defaultProjectId?: string;
  onDone: () => void;
}) {
  const { activeProjects, projects, addSession, updateSession, deleteSession } = useStore();
  const all = [...activeProjects, ...projects.filter((p) => p.archived)];
  const unique = Array.from(new Map(all.map((p) => [p.id, p])).values());

  const [projectId, setProjectId] = useState(
    session?.projectId || defaultProjectId || unique[0]?.id || "",
  );
  const [start, setStart] = useState(
    toDatetimeLocal(session?.startTime || new Date(Date.now() - 3_600_000).toISOString()),
  );
  const [end, setEnd] = useState(
    toDatetimeLocal(session?.endTime || new Date().toISOString()),
  );
  const [note, setNote] = useState(session?.note ?? "");

  function save() {
    const startTime = fromDatetimeLocal(start);
    const endTime = fromDatetimeLocal(end);
    if (new Date(endTime) <= new Date(startTime)) return;
    if (session) {
      updateSession(session.id, { projectId, startTime, endTime, note });
    } else {
      addSession({ projectId, startTime, endTime, note });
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
      <label className="block">
        <span className="mb-2 block text-sm text-muted">Start</span>
        <input
          type="datetime-local"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm text-muted">End</span>
        <input
          type="datetime-local"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
        />
      </label>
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
