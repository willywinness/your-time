export const PROJECT_COLORS = [
  "#FF6B4A",
  "#FFB020",
  "#4CD07A",
  "#4DA3FF",
  "#7B8CFF",
  "#FF6BA9",
  "#2FD3C5",
  "#C77DFF",
];

const LEGACY_PROJECT_COLORS = [
  "#1A1A18",
  "#4F6F62",
  "#6B7F6A",
  "#4A6670",
  "#8B6E5A",
  "#9A7B4F",
  "#6A5F7A",
  "#7A5C58",
];

export function migrateProjectColor(color: string) {
  const index = LEGACY_PROJECT_COLORS.indexOf(color);
  if (index >= 0) return PROJECT_COLORS[index];
  return color;
}

export const LOCATIONS = [
  { id: "home", label: "Home" },
  { id: "school", label: "School" },
  { id: "work", label: "Work" },
  { id: "other", label: "Other" },
] as const;

export type LocationId = (typeof LOCATIONS)[number]["id"];

export const MAX_PIN_ATTEMPTS = 5;
export const LOCK_MS = 15 * 60 * 1000;
export const DB_KEY = "time.db.v2";
export const DB_KEY_V1 = "time.db.v1";
export const TRUST_KEY = "time.trusted.v2";
