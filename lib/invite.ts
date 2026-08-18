import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { displayInviteCode, normalizeInviteCode } from "./invite-format";

export { displayInviteCode, normalizeInviteCode };

const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const PERIOD_MS = 14 * 24 * 60 * 60 * 1000;

function inviteSecret() {
  const secret = process.env.INVITE_SECRET;
  if (!secret) throw new Error("INVITE_SECRET is not set");
  return secret;
}

function periodAt(t = Date.now()) {
  return Math.floor(t / PERIOD_MS);
}

function hmacChars(nonce: string, period: number) {
  const digest = createHmac("sha256", inviteSecret()).update(`${nonce}:${period}`).digest();
  let out = "";
  for (let i = 0; i < 4; i++) out += ALPH[digest[i] % ALPH.length];
  return out;
}

function randomNonce() {
  let value = "";
  for (let i = 0; i < 4; i++) value += ALPH[randomInt(ALPH.length)];
  return value;
}

export function formatInviteCode(nonce: string, sig: string) {
  return `${nonce}-${sig}`;
}

export function createInviteCode() {
  const nonce = randomNonce();
  const sig = hmacChars(nonce, periodAt());
  return formatInviteCode(nonce, sig);
}

export function verifyInviteCode(input: string) {
  const raw = normalizeInviteCode(input);
  if (raw.length !== 8) return false;
  const nonce = raw.slice(0, 4);
  const sig = raw.slice(4);
  const current = periodAt();
  return safeEqual(sig, hmacChars(nonce, current)) || safeEqual(sig, hmacChars(nonce, current - 1));
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function adminKeyConfigured() {
  return Boolean(process.env.ADMIN_KEY);
}

export function verifyAdminKey(key: string) {
  const expected = process.env.ADMIN_KEY;
  if (!expected) return false;
  const left = Buffer.from(key);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
