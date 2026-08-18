"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DB_KEY, DB_KEY_V1, LOCK_MS, MAX_PIN_ATTEMPTS, PROJECT_COLORS, TRUST_KEY, migrateProjectColor, type LocationId } from "./constants";
import { hashPin, randomSalt, verifyPin } from "./pin";
import type { DB, Project, TimeSession, User } from "./types";
import { sessionMs } from "./format";

const emptyDb = (): DB => ({ users: [], currentUserId: null, data: {} });

function loadTrust(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const v2 = localStorage.getItem(TRUST_KEY);
    if (v2) return JSON.parse(v2);
    if (localStorage.getItem("time.trusted") === "1") return {};
  } catch {
    /* ignore */
  }
  return {};
}

function persistTrust(trust: Record<string, boolean>) {
  localStorage.setItem(TRUST_KEY, JSON.stringify(trust));
}

function migrateV1(): DB | null {
  const raw = localStorage.getItem(DB_KEY_V1);
  if (!raw) return null;
  try {
    const old = JSON.parse(raw) as {
      user?: User;
      projects?: Project[];
      sessions?: TimeSession[];
    };
    if (!old.user) return null;
    const id = old.user.id;
    return {
      users: [{ ...old.user, hourlyRate: old.user.hourlyRate ?? 0, currency: old.user.currency || "KR", lastLocation: "home", isOwner: Boolean(old.user.isOwner) }],
      currentUserId: id,
      data: {
        [id]: {
          projects: (old.projects ?? []).map((p) => ({ ...p, color: migrateProjectColor(p.color) })),
          sessions: (old.sessions ?? []).map((s) => ({ ...s, location: s.location || "home" })),
        },
      },
    };
  } catch {
    return null;
  }
}

function loadDb(): DB {
  if (typeof window === "undefined") return emptyDb();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = { ...emptyDb(), ...JSON.parse(raw) } as DB;
      parsed.users = (parsed.users ?? []).map((user) => ({
        ...user,
        hourlyRate: user.hourlyRate ?? 0,
        currency: user.currency || "KR",
        lastLocation: user.lastLocation || "home",
        isOwner: Boolean(user.isOwner),
      }));
      parsed.data = parsed.data ?? {};
      for (const userId of Object.keys(parsed.data)) {
        const bucket = parsed.data[userId];
        parsed.data[userId] = {
          projects: (bucket.projects ?? []).map((p) => ({
            ...p,
            color: migrateProjectColor(p.color),
            hourlyRate: p.hourlyRate ?? null,
          })),
          sessions: (bucket.sessions ?? []).map((s) => ({
            ...s,
            location: s.location || "home",
          })),
        };
      }
      return parsed;
    }
    const migrated = migrateV1();
    if (migrated) {
      localStorage.setItem(DB_KEY, JSON.stringify(migrated));
      const trust = { [migrated.currentUserId!]: localStorage.getItem("time.trusted") === "1" };
      persistTrust(trust);
      return migrated;
    }
  } catch {
    /* ignore */
  }
  return emptyDb();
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
  users: User[];
  user: User | null;
  projects: Project[];
  activeProjects: Project[];
  sessions: TimeSession[];
  activeSession: TimeSession | null;
  selectedProject: Project | null;
  setupUser: (name: string, pin: string) => Promise<void>;
  verifyInvite: (code: string) => Promise<{ ok: boolean; error?: string; owner?: boolean }>;
  unlock: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  switchUser: (userId: string) => void;
  startCreateAccount: () => void;
  markOwner: () => void;
  removeUser: (userId: string) => void;
  updateName: (name: string) => void;
  updatePay: (hourlyRate: number, currency: string) => void;
  selectProject: (projectId: string) => void;
  setLocation: (location: LocationId) => void;
  createProject: (input: { name: string; description?: string; color?: string; hourlyRate?: number | null }) => Project;
  updateProject: (
    projectId: string,
    patch: Partial<Pick<Project, "name" | "description" | "color" | "archived" | "hourlyRate">>,
  ) => void;
  deleteProject: (projectId: string) => void;
  startTimer: (projectId?: string, location?: LocationId) => void;
  stopTimer: (note?: string) => TimeSession | null;
  addSession: (input: {
    projectId: string;
    startTime: string;
    endTime: string;
    note?: string;
    location?: LocationId;
  }) => TimeSession;
  updateSession: (
    sessionId: string,
    patch: Partial<Pick<TimeSession, "projectId" | "startTime" | "endTime" | "note" | "location">>,
  ) => void;
  deleteSession: (sessionId: string) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(emptyDb);
  const [ready, setReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [trust, setTrust] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loaded = loadDb();
    const loadedTrust = loadTrust();
    setDb(loaded);
    setTrust(loadedTrust);
    setUnlocked(Boolean(loaded.currentUserId && loadedTrust[loaded.currentUserId]));
    setReady(true);

    let cancelled = false;
    (async () => {
      let next = loaded;
      let trustNext = loadedTrust;
      for (const account of loaded.users) {
        try {
          const response = await fetch(`/api/accounts/check?id=${encodeURIComponent(account.id)}`);
          const json = (await response.json()) as { ok?: boolean; active?: boolean };
          if (!json.ok || json.active !== false) continue;
          next = {
            ...next,
            users: next.users.filter((item) => item.id !== account.id),
            currentUserId: next.currentUserId === account.id ? next.users.find((item) => item.id !== account.id)?.id ?? null : next.currentUserId,
            data: Object.fromEntries(Object.entries(next.data).filter(([key]) => key !== account.id)),
          };
          const { [account.id]: _dropped, ...rest } = trustNext;
          trustNext = rest;
        } catch {
          /* ignore */
        }
      }
      if (cancelled || next === loaded) return;
      persist(next);
      persistTrust(trustNext);
      setDb(next);
      setTrust(trustNext);
      setUnlocked(Boolean(next.currentUserId && trustNext[next.currentUserId]));
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const commit = (next: DB) => {
    persist(next);
    setDb(next);
  };

  const setUserTrusted = (userId: string, value: boolean) => {
    setTrust((prev) => {
      const next = { ...prev, [userId]: value };
      if (!value) delete next[userId];
      persistTrust(next);
      return next;
    });
    setUnlocked(value);
  };

  const value = useMemo<Store>(() => {
    const user = db.users.find((u) => u.id === db.currentUserId) ?? null;
    const bucket = user ? db.data[user.id] ?? { projects: [], sessions: [] } : { projects: [], sessions: [] };
    const projects = bucket.projects;
    const sessions = bucket.sessions;
    const activeSession = sessions.find((s) => !s.endTime) ?? null;
    const activeProjects = projects.filter((p) => !p.archived);
    const selectedProject =
      activeProjects.find((p) => p.id === user?.lastProjectId) ?? activeProjects[0] ?? null;

    function patchCurrent(nextUser: User, nextBucket = bucket) {
      commit({
        ...db,
        users: db.users.map((u) => (u.id === nextUser.id ? nextUser : u)),
        currentUserId: nextUser.id,
        data: { ...db.data, [nextUser.id]: nextBucket },
      });
    }

    function dropUser(userId: string) {
      const remaining = db.users.filter((item) => item.id !== userId);
      const { [userId]: _removed, ...rest } = db.data;
      commit({
        ...db,
        users: remaining,
        currentUserId: db.currentUserId === userId ? remaining[0]?.id ?? null : db.currentUserId,
        data: rest,
      });
      setTrust((prev) => {
        const next = { ...prev };
        delete next[userId];
        persistTrust(next);
        return next;
      });
      if (db.currentUserId === userId) setUnlocked(false);
    }

    return {
      ready,
      unlocked,
      db,
      users: db.users,
      user,
      projects,
      activeProjects,
      sessions,
      activeSession,
      selectedProject,
      async verifyInvite(code) {
        const response = await fetch("/api/invite/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const json = (await response.json()) as { ok: boolean; error?: string; owner?: boolean };
        return json;
      },
      async setupUser(name, pin) {
        const salt = randomSalt();
        const pinHash = await hashPin(pin, salt);
        const userId = id();
        const response = await fetch("/api/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: userId, name: name.trim() }),
        });
        const json = (await response.json()) as {
          ok: boolean;
          error?: string;
          account?: { role?: "owner" | "member" };
        };
        if (!response.ok || !json.ok) {
          throw new Error(json.error ?? "Could not create account.");
        }
        const nextUser: User = {
          id: userId,
          name: name.trim(),
          pinHash,
          pinSalt: salt,
          createdAt: new Date().toISOString(),
          lastProjectId: null,
          lastLocation: "home",
          pinAttempts: 0,
          pinLockedUntil: null,
          hourlyRate: 0,
          currency: "KR",
          isOwner: json.account?.role === "owner",
        };
        commit({
          ...db,
          users: [...db.users, nextUser],
          currentUserId: userId,
          data: { ...db.data, [userId]: { projects: [], sessions: [] } },
        });
        setUserTrusted(userId, true);
      },
      async unlock(pin) {
        if (!user) return { ok: false, error: "No profile found" };
        if (user.pinLockedUntil && Date.now() < new Date(user.pinLockedUntil).getTime()) {
          const mins = Math.ceil((new Date(user.pinLockedUntil).getTime() - Date.now()) / 60000);
          return { ok: false, error: `Too many attempts. Try again in ${mins} min.` };
        }
        const ok = await verifyPin(pin, user.pinSalt, user.pinHash);
        if (!ok) {
          const attempts = user.pinAttempts + 1;
          const locked = attempts >= MAX_PIN_ATTEMPTS;
          patchCurrent({
            ...user,
            pinAttempts: locked ? 0 : attempts,
            pinLockedUntil: locked ? new Date(Date.now() + LOCK_MS).toISOString() : user.pinLockedUntil,
          });
          const left = MAX_PIN_ATTEMPTS - attempts;
          return {
            ok: false,
            error: locked
              ? "Too many attempts. Try again in 15 min."
              : `Wrong PIN. ${left} ${left === 1 ? "try" : "tries"} left.`,
          };
        }
        try {
          const response = await fetch(`/api/accounts/check?id=${encodeURIComponent(user.id)}`);
          const json = (await response.json()) as { ok?: boolean; active?: boolean };
          if (json.ok && json.active === false) {
            dropUser(user.id);
            return { ok: false, error: "This account was removed." };
          }
        } catch {
          /* still allow local unlock if the check is unreachable */
        }
        patchCurrent({ ...user, pinAttempts: 0, pinLockedUntil: null });
        setUserTrusted(user.id, true);
        return { ok: true };
      },
      logout() {
        if (user) setUserTrusted(user.id, false);
        else setUnlocked(false);
      },
      switchUser(userId) {
        if (user) setUserTrusted(user.id, false);
        commit({ ...db, currentUserId: userId });
        setUnlocked(false);
      },
      startCreateAccount() {
        if (user) setUserTrusted(user.id, false);
        commit({ ...db, currentUserId: null });
        setUnlocked(false);
      },
      markOwner() {
        if (!user || user.isOwner) return;
        patchCurrent({ ...user, isOwner: true });
      },
      removeUser(userId) {
        dropUser(userId);
      },
      updateName(name) {
        if (!user) return;
        patchCurrent({ ...user, name: name.trim() });
      },
      updatePay(hourlyRate, currency) {
        if (!user) return;
        patchCurrent({
          ...user,
          hourlyRate: Math.max(0, hourlyRate),
          currency: currency.trim() || "KR",
        });
      },
      selectProject(projectId) {
        if (!user) return;
        patchCurrent({ ...user, lastProjectId: projectId });
      },
      setLocation(location) {
        if (!user) return;
        const active = sessions.find((s) => !s.endTime);
        patchCurrent(
          { ...user, lastLocation: location },
          {
            projects,
            sessions: active
              ? sessions.map((s) => (s.id === active.id ? { ...s, location } : s))
              : sessions,
          },
        );
      },
      createProject({ name, description = "", color, hourlyRate = null }) {
        if (!user) throw new Error("Not signed in");
        const used = new Set(projects.map((p) => p.color));
        const nextColor = color || PROJECT_COLORS.find((c) => !used.has(c)) || PROJECT_COLORS[0];
        const project: Project = {
          id: id(),
          userId: user.id,
          name: name.trim(),
          description: description.trim(),
          color: nextColor,
          createdAt: new Date().toISOString(),
          archived: false,
          hourlyRate,
        };
        patchCurrent(
          { ...user, lastProjectId: project.id },
          { projects: [project, ...projects], sessions },
        );
        return project;
      },
      updateProject(projectId, patch) {
        if (!user) return;
        patchCurrent(user, {
          projects: projects.map((p) => (p.id === projectId ? { ...p, ...patch } : p)),
          sessions,
        });
      },
      deleteProject(projectId) {
        if (!user) return;
        patchCurrent(
          {
            ...user,
            lastProjectId: user.lastProjectId === projectId ? null : user.lastProjectId,
          },
          {
            projects: projects.filter((p) => p.id !== projectId),
            sessions: sessions.filter((s) => s.projectId !== projectId),
          },
        );
      },
      startTimer(projectId, location) {
        if (!user) return;
        if (sessions.some((s) => !s.endTime)) return;
        const pid = projectId || selectedProject?.id;
        if (!pid) return;
        const now = new Date().toISOString();
        const place = location || user.lastLocation || "home";
        const session: TimeSession = {
          id: id(),
          userId: user.id,
          projectId: pid,
          startTime: now,
          endTime: null,
          duration: null,
          note: "",
          location: place,
          createdAt: now,
          updatedAt: now,
        };
        patchCurrent(
          { ...user, lastProjectId: pid, lastLocation: place },
          { projects, sessions: [session, ...sessions] },
        );
      },
      stopTimer(note = "") {
        const active = sessions.find((s) => !s.endTime);
        if (!active || !user) return null;
        const endTime = new Date().toISOString();
        const duration = Math.round(sessionMs({ ...active, endTime }) / 1000);
        const updated: TimeSession = {
          ...active,
          endTime,
          duration,
          note: note.trim(),
          updatedAt: endTime,
        };
        patchCurrent(user, {
          projects,
          sessions: sessions.map((s) => (s.id === active.id ? updated : s)),
        });
        return updated;
      },
      addSession({ projectId, startTime, endTime, note = "", location }) {
        if (!user) throw new Error("Not signed in");
        const now = new Date().toISOString();
        const duration = Math.round(
          Math.max(0, new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000,
        );
        const place = location || user.lastLocation || "home";
        const session: TimeSession = {
          id: id(),
          userId: user.id,
          projectId,
          startTime,
          endTime,
          duration,
          note: note.trim(),
          location: place,
          createdAt: now,
          updatedAt: now,
        };
        patchCurrent(
          { ...user, lastLocation: place },
          { projects, sessions: [session, ...sessions] },
        );
        return session;
      },
      updateSession(sessionId, patch) {
        if (!user) return;
        patchCurrent(user, {
          projects,
          sessions: sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const next = { ...s, ...patch, updatedAt: new Date().toISOString() };
            if (next.endTime) next.duration = Math.round(sessionMs(next) / 1000);
            return next;
          }),
        });
      },
      deleteSession(sessionId) {
        if (!user) return;
        patchCurrent(user, {
          projects,
          sessions: sessions.filter((s) => s.id !== sessionId),
        });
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
