import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type Account = {
  id: string;
  name: string;
  createdAt: string;
  role: "owner" | "member";
};

type StoreFile = { accounts: Account[]; revoked: string[] };

const EMPTY: StoreFile = { accounts: [], revoked: [] };
const BLOB_KEY = "your-time-accounts.json";
const FILE = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  process.env.VERCEL ? "your-time-accounts.json" : "data/accounts.json",
);

function normalize(raw: unknown): StoreFile {
  if (!raw || typeof raw !== "object") return EMPTY;
  const parsed = raw as { accounts?: Account[]; revoked?: string[] } | Account[];
  if (Array.isArray(parsed)) return { accounts: parsed, revoked: [] };
  return {
    accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
    revoked: Array.isArray(parsed.revoked) ? parsed.revoked : [],
  };
}

async function readFileStore(): Promise<StoreFile> {
  try {
    const raw = await readFile(FILE, "utf8");
    return normalize(JSON.parse(raw));
  } catch {
    return { ...EMPTY, accounts: [], revoked: [] };
  }
}

async function writeFileStore(store: StoreFile) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(store, null, 2));
}

async function readBlobStore(): Promise<StoreFile | null> {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return null;
  try {
    const { get } = await import("@vercel/blob");
    const result = await get(BLOB_KEY, { access: "private", useCache: false });
    if (!result?.stream) return null;
    const text = await new Response(result.stream).text();
    return normalize(JSON.parse(text));
  } catch {
    return null;
  }
}

async function writeBlobStore(store: StoreFile) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return;
  const { put } = await import("@vercel/blob");
  await put(BLOB_KEY, JSON.stringify(store), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

async function loadStore(): Promise<StoreFile> {
  const fromBlob = await readBlobStore();
  if (fromBlob) {
    await writeFileStore(fromBlob);
    return fromBlob;
  }
  return readFileStore();
}

async function saveStore(store: StoreFile) {
  await writeFileStore(store);
  await writeBlobStore(store);
}

export async function listAccounts() {
  const store = await loadStore();
  return store.accounts;
}

export async function isAccountActive(id: string) {
  const store = await loadStore();
  return !store.revoked.includes(id);
}

export async function registerAccount(input: { id: string; name: string; role: "owner" | "member" }) {
  const store = await loadStore();
  if (store.revoked.includes(input.id)) {
    throw new Error("This account was deleted.");
  }
  const existing = store.accounts.find((item) => item.id === input.id);
  if (existing) {
    const nextName = input.name.trim();
    if (nextName && nextName !== existing.name) {
      existing.name = nextName;
      await saveStore(store);
    }
    return existing;
  }
  const next: Account = {
    id: input.id,
    name: input.name.trim(),
    createdAt: new Date().toISOString(),
    role: input.role,
  };
  store.accounts = [...store.accounts, next];
  await saveStore(store);
  return next;
}

export async function deleteAccount(id: string) {
  const store = await loadStore();
  const target = store.accounts.find((item) => item.id === id);
  if (target?.role === "owner") {
    return { ok: false as const, error: "The owner account can’t be deleted." };
  }
  if (!target && store.revoked.includes(id)) {
    return { ok: true as const };
  }
  if (!target) {
    return { ok: false as const, error: "Account not found." };
  }
  store.accounts = store.accounts.filter((item) => item.id !== id);
  if (!store.revoked.includes(id)) store.revoked.push(id);
  await saveStore(store);
  return { ok: true as const };
}

export function publicAccount(account: Account) {
  return {
    id: account.id,
    name: account.name,
    createdAt: account.createdAt,
    role: account.role,
  };
}
