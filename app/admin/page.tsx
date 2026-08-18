"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "@/lib/store";

type AccountRow = {
  id: string;
  name: string;
  createdAt: string;
  role: "owner" | "member";
};

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return value;
  }
}

export default function AdminPage() {
  const { user, markOwner } = useStore();
  const [owner, setOwner] = useState(false);
  const [checking, setChecking] = useState(true);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [adminKey, setAdminKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AccountRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    const response = await fetch("/api/accounts");
    const json = (await response.json()) as { ok: boolean; accounts?: AccountRow[]; error?: string };
    if (!json.ok || !json.accounts) {
      setOwner(false);
      setError(json.error ?? "Owner access required.");
      return;
    }
    setOwner(true);
    setAccounts(json.accounts);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/status")
      .then((res) => res.json())
      .then(async (json) => {
        if (cancelled) return;
        if (json.owner) {
          setOwner(true);
          markOwner();
          await loadAccounts();
        }
      })
      .catch(() => {
        if (!cancelled) setOwner(false);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAccounts, markOwner]);

  useEffect(() => {
    if (!owner || !user) return;
    const listed = accounts.some((item) => item.id === user.id);
    if (listed) return;
    fetch("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, name: user.name }),
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.ok) loadAccounts();
      })
      .catch(() => undefined);
  }, [owner, user, accounts, loadAccounts]);

  async function unlockOwner() {
    setError(null);
    const response = await fetch("/api/admin/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: adminKey }),
    });
    const json = (await response.json()) as { ok: boolean; error?: string };
    if (!json.ok) {
      setError(json.error ?? "Wrong owner key.");
      return;
    }
    setAdminKey("");
    setOwner(true);
    markOwner();
    await loadAccounts();
  }

  async function createInvite() {
    setInviteBusy(true);
    setError(null);
    const response = await fetch("/api/invite/create", { method: "POST" });
    const json = (await response.json()) as { ok: boolean; display?: string; error?: string };
    setInviteBusy(false);
    if (!json.ok || !json.display) {
      setError(json.error ?? "Could not create invite.");
      return;
    }
    setInvite(json.display);
  }

  async function copyInvite() {
    if (!invite) return;
    await navigator.clipboard.writeText(invite);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusyId(pendingDelete.id);
    setError(null);
    const response = await fetch(`/api/accounts/${pendingDelete.id}`, { method: "DELETE" });
    const json = (await response.json()) as { ok: boolean; error?: string };
    setBusyId(null);
    if (!json.ok) {
      setError(json.error ?? "Could not delete account.");
      return;
    }
    setPendingDelete(null);
    await loadAccounts();
  }

  if (checking) {
    return <div className="min-h-dvh bg-canvas" />;
  }

  if (!owner) {
    return (
      <div className="mx-auto w-full max-w-md px-6 py-8 md:py-12">
        <h1 className="text-3xl font-medium tracking-tight">Admin</h1>
        <p className="mt-3 text-muted">
          Only the owner can see who has an account. You still cannot open anyone else’s hours.
        </p>
        <label className="mt-10 block">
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
          className="mt-4 h-12 w-full rounded-full bg-ink text-sm font-medium text-white"
        >
          Unlock admin
        </button>
        {error ? <p className="mt-4 text-sm text-muted">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-6 py-8 md:py-12">
      <h1 className="text-3xl font-medium tracking-tight">Admin</h1>
      <p className="mt-3 text-muted">
        Names and when they joined. No hours, projects, notes, or PINs — those stay on each person’s device.
      </p>

      <h2 className="mt-10 text-sm font-medium tracking-[0.14em] text-muted uppercase">Accounts</h2>
      <div className="mt-4 flex flex-col gap-2">
        {accounts.length === 0 ? (
          <p className="rounded-3xl bg-card px-5 py-6 text-sm text-muted">No accounts registered yet.</p>
        ) : (
          accounts.map((account) => (
            <div key={account.id} className="rounded-3xl bg-card px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-medium">{account.name}</p>
                  <p className="mt-1 text-sm text-muted">
                    {account.role === "owner" ? "Owner · " : ""}
                    Joined {formatDate(account.createdAt)}
                  </p>
                </div>
                {account.role === "owner" ? (
                  <span className="mt-1 text-sm text-muted">You</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingDelete(account)}
                    className="mt-1 text-sm text-muted"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {pendingDelete ? (
        <div className="mt-4 rounded-3xl bg-card px-5 py-6">
          <p className="text-base font-medium">Delete {pendingDelete.name}?</p>
          <p className="mt-2 text-sm text-muted">
            They will lose access the next time this app checks in. You still won’t see what they tracked.
          </p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="h-11 flex-1 rounded-full bg-canvas text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busyId === pendingDelete.id}
              onClick={confirmDelete}
              className="h-11 flex-1 rounded-full bg-ink text-sm font-medium text-white disabled:opacity-30"
            >
              {busyId === pendingDelete.id ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </div>
      ) : null}

      <h2 className="mt-12 text-sm font-medium tracking-[0.14em] text-muted uppercase">Invites</h2>
      <p className="mt-2 text-sm text-muted">Give someone a code so they can create their own account.</p>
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
      {error ? <p className="mt-4 text-sm text-muted">{error}</p> : null}
    </div>
  );
}
