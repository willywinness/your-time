import { type LocationId } from "./constants";

export type User = {
  id: string;
  name: string;
  pinHash: string;
  pinSalt: string;
  createdAt: string;
  lastProjectId: string | null;
  lastLocation: LocationId;
  pinAttempts: number;
  pinLockedUntil: string | null;
  hourlyRate: number;
  currency: string;
  isOwner: boolean;
};

export type Project = {
  id: string;
  userId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  archived: boolean;
  hourlyRate: number | null;
};

export type TimeSession = {
  id: string;
  userId: string;
  projectId: string;
  startTime: string;
  endTime: string | null;
  duration: number | null;
  note: string;
  location: LocationId;
  createdAt: string;
  updatedAt: string;
};

export type DB = {
  users: User[];
  currentUserId: string | null;
  data: Record<string, { projects: Project[]; sessions: TimeSession[] }>;
};
