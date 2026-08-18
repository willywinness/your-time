import { LOCATIONS } from "./constants";
import type { Project, TimeSession, User } from "./types";

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function formatTimer(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function formatHoursMinutes(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h === 0 && m === 0) return "0m";
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatHoursDecimal(ms: number) {
  if (ms <= 0) return "";
  const h = ms / 3_600_000;
  const rounded = Math.round(h * 10) / 10;
  return `${rounded}h`;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

export function greeting(name: string) {
  const h = new Date().getHours();
  const n = firstName(name);
  if (h < 5) return `Good night, ${n}`;
  if (h < 12) return `Good morning, ${n}`;
  if (h < 18) return `Good afternoon, ${n}`;
  return `Good evening, ${n}`;
}

export function localDateKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseLocalDate(key: string) {
  const [y, m, day] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
}

export function formatDateHeading(key: string) {
  const today = localDateKey(new Date());
  const yest = localDateKey(new Date(Date.now() - 86_400_000));
  if (key === today) return "Today";
  if (key === yest) return "Yesterday";
  return parseLocalDate(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatLongDate(d: Date) {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function startOfDay(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function startOfWeek(d = new Date()) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

export function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function startOfYear(d = new Date()) {
  return new Date(d.getFullYear(), 0, 1);
}

export function endOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

export function sessionMs(s: TimeSession, now = Date.now()) {
  const end = s.endTime ? new Date(s.endTime).getTime() : now;
  return Math.max(0, end - new Date(s.startTime).getTime());
}

export function formatMoney(amount: number, currency = "KR") {
  const rounded = Math.round(Math.max(0, amount));
  return `${rounded.toLocaleString("nb-NO")} ${currency}`;
}

export function earningsFromMs(ms: number, hourlyRate: number) {
  if (!hourlyRate) return 0;
  return (Math.max(0, ms) / 3_600_000) * hourlyRate;
}

export function hourlyRateFor(
  project: Pick<Project, "hourlyRate"> | undefined | null,
  user: Pick<User, "hourlyRate"> | null,
) {
  if (project?.hourlyRate != null && project.hourlyRate > 0) return project.hourlyRate;
  return user?.hourlyRate ?? 0;
}

export function toDatetimeLocal(iso: string) {
  const d = new Date(iso);
  return `${localDateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocal(value: string) {
  return new Date(value).toISOString();
}

export function locationLabel(id?: string | null) {
  return LOCATIONS.find((item) => item.id === id)?.label ?? "";
}

export function weekdayLabels() {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
}
