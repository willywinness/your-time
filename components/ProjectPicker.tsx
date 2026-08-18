"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { Sheet } from "./Sheet";
import { ColorPicker } from "./ColorPicker";
import { PROJECT_COLORS } from "@/lib/constants";

export function ProjectPicker() {
  const { activeProjects, selectedProject, selectProject, createProject, activeSession, user } =
    useStore();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [rate, setRate] = useState("");

  const disabled = !!activeSession;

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
    setCreating(false);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-left"
      >
        <span className="block">
          <span className="mb-1 block text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
            Project
          </span>
          <span className="flex items-center gap-1.5 text-[28px] leading-none font-medium tracking-tight">
            {selectedProject ? (
              <>
                <span
                  className="mt-0.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: selectedProject.color }}
                />
                {selectedProject.name}
              </>
            ) : (
              "Choose project"
            )}
            <ChevronDown className="h-5 w-5 text-muted" strokeWidth={1.6} />
          </span>
        </span>
      </button>

      <Sheet
        open={open}
        onClose={() => {
          setOpen(false);
          setCreating(false);
        }}
        title={creating ? "New project" : "Project"}
      >
        {creating ? (
          <div className="flex flex-col gap-5">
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
            <label className="block">
              <span className="mb-2 block text-sm text-muted">
                Hourly rate{user?.currency ? ` (${user.currency})` : ""}
              </span>
              <input
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder={user?.hourlyRate ? String(user.hourlyRate) : "250"}
                className="w-full rounded-2xl bg-card px-4 py-3.5 text-lg outline-none tabular-nums"
              />
            </label>
            <div>
              <span className="mb-3 block text-sm text-muted">Color</span>
              <ColorPicker value={color} onChange={setColor} />
            </div>
            <button
              type="button"
              onClick={create}
              disabled={!name.trim()}
              className="h-14 rounded-full bg-ink text-base font-medium text-white disabled:opacity-30"
            >
              Create project
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {activeProjects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (!disabled) selectProject(p.id);
                  setOpen(false);
                }}
                className="flex items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-card"
              >
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="flex-1 text-lg">{p.name}</span>
                {selectedProject?.id === p.id ? <span className="text-muted">Selected</span> : null}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setRate(user?.hourlyRate ? String(user.hourlyRate) : "");
                setCreating(true);
              }}
              className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-card text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              New project
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
