"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

export default function SettingsPage() {
  const { user, users, logout, updateName, updatePay, switchUser, startCreateAccount } = useStore();
  const [name, setName] = useState(user?.name ?? "");
  const [rate, setRate] = useState(user?.hourlyRate ? String(user.hourlyRate) : "");
  const [currency, setCurrency] = useState(user?.currency ?? "KR");
  const [saved, setSaved] = useState<"name" | "pay" | null>(null);
  const [owner, setOwner] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/status")
      .then((res) => res.json())
      .then((json) => setOwner(Boolean(json.owner)))
      .catch(() => setOwner(false));
  }, []);

  function saveName() {
    if (!name.trim()) return;
    updateName(name);
    setSaved("name");
  }

  function savePay() {
    const parsed = Number(rate.replace(",", "."));
    updatePay(Number.isFinite(parsed) ? parsed : 0, currency);
    setSaved("pay");
  }

  async function unlockOwner() {
    setAdminError(null);
    const response = await fetch("/api/admin/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: adminKey }),
    });
    const json = (await response.json()) as { ok: boolean; error?: string };
    if (!json.ok) {
      setAdminError(json.error ?? "Wrong owner key.");
      return;
    }
    setOwner(true);
    setAdminKey("");
  }

  async function createInvite() {
    setInviteBusy(true);
    setAdminError(null);
    const response = await fetch("/api/invite/create", { method: "POST" });
    const json = (await response.json()) as { ok: boolean; display?: string; error?: string };
    setInviteBusy(false);
    if (!json.ok || !json.display) {
      setAdminError(json.error ?? "Could not create invite.");
      return;
    }
    setInvite(json.display);
  }

  async function copyInvite() {
    if (!invite) return;
    await navigator.clipboard.writeText(invite);
  }

  return (
    <div className="mx-auto w-full max-w-md px-6 py-8 md:py-12">
      <h1 className="text-3xl font-medium tracking-tight">Profile</h1>
      <p className="mt-2 text-sm text-muted">your time</p>

      <label className="mt-10 block">
        <span className="mb-2 block text-sm text-muted">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
        />
      </label>
      <button
        type="button"
        onClick={saveName}
        className="mt-4 h-12 w-full rounded-full bg-ink text-sm font-medium text-white"
      >
        {saved === "name" ? "Saved" : "Save name"}
      </button>

      <h2 className="mt-12 text-sm font-medium tracking-[0.14em] text-muted uppercase">
        Pay
      </h2>
      <p className="mt-2 text-sm text-muted">
        Used to calculate what you’ve earned from tracked time.
      </p>
      <div className="mt-4 flex gap-3">
        <label className="flex-1">
          <span className="mb-2 block text-sm text-muted">Hourly rate</span>
          <input
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="250"
            className="w-full rounded-2xl bg-card px-4 py-3 outline-none tabular-nums"
          />
        </label>
        <label className="w-24">
          <span className="mb-2 block text-sm text-muted">Currency</span>
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            className="w-full rounded-2xl bg-card px-4 py-3 text-center uppercase outline-none"
          />
        </label>
      </div>
      <button
        type="button"
        onClick={savePay}
        className="mt-4 h-12 w-full rounded-full bg-ink text-sm font-medium text-white"
      >
        {saved === "pay" ? "Saved" : "Save rate"}
      </button>

      <h2 className="mt-12 text-sm font-medium tracking-[0.14em] text-muted uppercase">
        Invites
      </h2>
      <p className="mt-2 text-sm text-muted">
        Create a code for someone else. They get their own account — not yours.
      </p>

      {owner ? (
        <>
          {invite ? (
            <div className="mt-5 rounded-3xl bg-card px-5 py-6 text-center">
              <p className="text-sm text-muted">Invite code</p>
              <p className="mt-2 text-3xl font-medium tracking-[0.18em]">{invite}</p>
              <p className="mt-3 text-sm text-muted">Works for about 14 days.</p>
              <button
                type="button"
                onClick={copyInvite}
                className="mt-4 h-11 rounded-full bg-ink px-5 text-sm font-medium text-white"
              >
                Copy code
              </button>
            </div>
          ) : null}
          <button
            type="button"
            onClick={createInvite}
            disabled={inviteBusy}
            className="mt-4 h-12 w-full rounded-full bg-ink text-sm font-medium text-white disabled:opacity-30"
          >
            {inviteBusy ? "Creating…" : invite ? "Create another code" : "Create invite code"}
          </button>
        </>
      ) : (
        <>
          <label className="mt-4 block">
            <span className="mb-2 block text-sm text-muted">Owner key</span>
            <input
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Only you have this"
              className="w-full rounded-2xl bg-card px-4 py-3 outline-none"
            />
          </label>
          <button
            type="button"
            onClick={unlockOwner}
            className="mt-4 h-12 w-full rounded-full bg-card text-sm font-medium"
          >
            Unlock invites
          </button>
        </>
      )}
      {adminError ? <p className="mt-3 text-sm text-muted">{adminError}</p> : null}

      {users.length > 1 ? (
        <>
          <h2 className="mt-12 text-sm font-medium tracking-[0.14em] text-muted uppercase">
            Accounts on this device
          </h2>
          <div className="mt-4 flex flex-col gap-2">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  if (u.id !== user?.id) switchUser(u.id);
                }}
                className="flex h-12 items-center justify-between rounded-full bg-card px-4 text-sm"
              >
                <span>{u.name}</span>
                {u.id === user?.id ? <span className="text-muted">Current</span> : <span className="text-muted">Switch</span>}
              </button>
            ))}
          </div>
        </>
      ) : null}

      <button
        type="button"
        onClick={() => {
          startCreateAccount();
          window.location.href = "/onboarding";
        }}
        className="mt-6 h-12 w-full rounded-full bg-card text-sm font-medium"
      >
        Add another account
      </button>

      <p className="mt-10 text-sm text-muted">
        your time stays unlocked on this device until you log out.
      </p>
      <button
        type="button"
        onClick={logout}
        className="mt-6 h-12 w-full rounded-full bg-card text-sm font-medium"
      >
        Log out
      </button>
    </div>
  );
}
