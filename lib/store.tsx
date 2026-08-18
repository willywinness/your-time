"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DB_KEY, LOCK_MS, MAX_PIN_ATTEMPTS, PROJECT_COLORS, TRUST_KEY } from "./constants";
import { hashPin, randomSalt, verifyPin } from "./pin";
import type { DB, Project, TimeSession, User } from "./types";
import { sessionMs } from "./format";

const emptyDb = (): DB => ({ user: null, projects: [], sessions: [] });

function loadDb(): DB {
  if (typeof window === "undefined") return emptyDb();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return emptyDb();
    const parsed = { ...emptyDb(), ...JSON.parse(raw) } as DB;
    if (parsed.user) {
      parsed.user = {
        ...parsed.user,
        hourlyRate: parsed.user.hourlyRate ?? 0,
        currency: parsed.user.currency || "KR",
      };
    }
    parsed.projects = (parsed.projects ?? []).map((p) => ({
      ...p,
      hourlyRate: p.hourlyRate ?? null,
    }));
    return parsed;
  } catch {
    return emptyDb();
  }
}

function persist(db: DB) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function id() {
  return crypto.randomUUID();
}

type Store = {
  ready: boolean;
  unlocked: boolean;
  db: DB;
  user: User | null;
  projects: Project[];
  activeProjects: Project[];
  sessions: TimeSession[];
  activeSession: TimeSession | null;
  selectedProject: Project | null;
  setupUser: (name: string, pin: string) => Promise<void>;
  unlock: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateName: (name: string) => void;
  updatePay: (hourlyRate: number, currency: string) => void;
  selectProject: (projectId: string) => void;
  createProject: (input: { name: string; description?: string; color?: string; hourlyRate?: number | null }) => Project;
  updateProject: (
    projectId: string,
    patch: Partial<Pick<Project, "name" | "description" | "color" | "archived" | "hourlyRate">>,
  ) => void;
  deleteProject: (projectId: string) => void;
  startTimer: (projectId?: string) => void;
  stopTimer: (note?: string) => TimeSession | null;
  addSession: (input: { projectId: string; startTime: string; endTime: string; note?: string }) => TimeSession;
  updateSession: (sessionId: string, patch: Partial<Pick<TimeSession, "projectId" | "startTime" | "endTime" | "note">>) => void;
  deleteSession: (sessionId: string) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(emptyDb);
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const loaded = loadDb();
    setDb(loaded);
    setUnlocked(localStorage.getItem(TRUST_KEY) === "1" && !!loaded.user);
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === DB_KEY) setDb(loadDb());
      if (e.key === TRUST_KEY) setUnlocked(localStorage.getItem(TRUST_KEY) === "1");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = (next: DB) => {
    persist(next);
    setDb(next);
  };

  const value = useMemo<Store>(() => {
    const activeSession = db.sessions.find((s) => !s.endTime) ?? null;
    const activeProjects = db.projects.filter((p) => !p.archived);
    const selectedProject =
      activeProjects.find((p) => p.id === db.user?.lastProjectId) ??
      activeProjects[0] ??
      null;

    return {
      ready,
      unlocked,
      db,
      user: db.user,
      projects: db.projects,
      activeProjects,
      sessions: db.sessions,
      activeSession,
      selectedProject,
      async setupUser(name, pin) {
        const salt = randomSalt();
        const pinHash = await hashPin(pin, salt);
        const user: User = {
          id: id(),
          name: name.trim(),
          pinHash,
          pinSalt: salt,
          createdAt: new Date().toISOString(),
          lastProjectId: null,
          pinAttempts: 0,
          pinLockedUntil: null,
          hourlyRate: 0,
          currency: "KR",
        };
        commit({ ...db, user });
        localStorage.setItem(TRUST_KEY, "1");
        setUnlocked(true);
      },
      async unlock(pin) {
        const user = db.user;
        if (!user) return { ok: false, error: "No profile found" };
        if (user.pinLockedUntil && Date.now() < new Date(user.pinLockedUntil).getTime()) {
          const mins = Math.ceil((new Date(user.pinLockedUntil).getTime() - Date.now()) / 60000);
          return { ok: false, error: `Too many attempts. Try again in ${mins} min.` };
        }
        const ok = await verifyPin(pin, user.pinSalt, user.pinHash);
        if (!ok) {
          const attempts = user.pinAttempts + 1;
          const locked = attempts >= MAX_PIN_ATTEMPTS;
          commit({
            ...db,
            user: {
              ...user,
              pinAttempts: locked ? 0 : attempts,
              pinLockedUntil: locked ? new Date(Date.now() + LOCK_MS).toISOString() : user.pinLockedUntil,
            },
          });
          const left = MAX_PIN_ATTEMPTS - attempts;
          return {
            ok: false,
            error: locked
              ? "Too many attempts. Try again in 15 min."
              : `Wrong PIN. ${left} ${left === 1 ? "try" : "tries"} left.`,
          };
        }
        commit({ ...db, user: { ...user, pinAttempts: 0, pinLockedUntil: null } });
        localStorage.setItem(TRUST_KEY, "1");
        setUnlocked(true);
        return { ok: true };
      },
      logout() {
        localStorage.removeItem(TRUST_KEY);
        setUnlocked(false);
      },
      updateName(name) {
        if (!db.user) return;
        commit({ ...db, user: { ...db.user, name: name.trim() } });
      },
      updatePay(hourlyRate, currency) {
        if (!db.user) return;
        commit({
          ...db,
          user: {
            ...db.user,
            hourlyRate: Math.max(0, hourlyRate),
            currency: currency.trim() || "KR",
          },
        });
      },
      selectProject(projectId) {
        if (!db.user) return;
        commit({ ...db, user: { ...db.user, lastProjectId: projectId } });
      },
      createProject({ name, description = "", color, hourlyRate = null }) {
        if (!db.user) throw new Error("Not signed in");
        const used = new Set(db.projects.map((p) => p.color));
        const nextColor = color || PROJECT_COLORS.find((c) => !used.has(c)) || PROJECT_COLORS[0];
        const project: Project = {
          id: id(),
          userId: db.user.id,
          name: name.trim(),
          description: description.trim(),
          color: nextColor,
          createdAt: new Date().toISOString(),
          archived: false,
          hourlyRate,
        };
        commit({
          ...db,
          projects: [project, ...db.projects],
          user: { ...db.user, lastProjectId: project.id },
        });
        return project;
      },
      updateProject(projectId, patch) {
        commit({
          ...db,
          projects: db.projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
        });
      },
      deleteProject(projectId) {
        commit({
          ...db,
          projects: db.projects.filter((p) => p.id !== projectId),
          sessions: db.sessions.filter((s) => s.projectId !== projectId),
          user: db.user
            ? {
                ...db.user,
                lastProjectId: db.user.lastProjectId === projectId ? null : db.user.lastProjectId,
              }
            : db.user,
        });
      },
      startTimer(projectId) {
        if (!db.user) return;
        if (db.sessions.some((s) => !s.endTime)) return;
        const pid = projectId || selectedProject?.id;
        if (!pid) return;
        const now = new Date().toISOString();
        const session: TimeSession = {
          id: id(),
          userId: db.user.id,
          projectId: pid,
          startTime: now,
          endTime: null,
          duration: null,
          note: "",
          createdAt: now,
          updatedAt: now,
        };
        commit({
          ...db,
          sessions: [session, ...db.sessions],
          user: { ...db.user, lastProjectId: pid },
        });
      },
      stopTimer(note = "") {
        const active = db.sessions.find((s) => !s.endTime);
        if (!active) return null;
        const endTime = new Date().toISOString();
        const duration = Math.round(sessionMs({ ...active, endTime }) / 1000);
        const updated: TimeSession = {
          ...active,
          endTime,
          duration,
          note: note.trim(),
          updatedAt: endTime,
        };
        commit({
          ...db,
          sessions: db.sessions.map((s) => (s.id === active.id ? updated : s)),
        });
        return updated;
      },
      addSession({ projectId, startTime, endTime, note = "" }) {
        if (!db.user) throw new Error("Not signed in");
        const now = new Date().toISOString();
        const duration = Math.round(
          Math.max(0, new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000,
        );
        const session: TimeSession = {
          id: id(),
          userId: db.user.id,
          projectId,
          startTime,
          endTime,
          duration,
          note: note.trim(),
          createdAt: now,
          updatedAt: now,
        };
        commit({ ...db, sessions: [session, ...db.sessions] });
        return session;
      },
      updateSession(sessionId, patch) {
        commit({
          ...db,
          sessions: db.sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const next = { ...s, ...patch, updatedAt: new Date().toISOString() };
            if (next.endTime) {
              next.duration = Math.round(sessionMs(next) / 1000);
            }
            return next;
          }),
        });
      },
      deleteSession(sessionId) {
        commit({ ...db, sessions: db.sessions.filter((s) => s.id !== sessionId) });
      },
    };
  }, [db, ready, unlocked]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 250);
    const onVis = () => tick();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
    };
  }, [active]);
  return now;
}
