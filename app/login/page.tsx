"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PinPad } from "@/components/PinPad";
import { firstName } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function LoginPage() {
  const { user, users, unlock, switchUser, startCreateAccount } = useStore();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [picking, setPicking] = useState(false);

  const onComplete = useCallback(
    async (pin: string) => {
      setBusy(true);
      const result = await unlock(pin);
      setBusy(false);
      if (result.ok) {
        router.replace("/");
        return;
      }
      setError(result.error ?? "Wrong PIN");
      setNonce((n) => n + 1);
    },
    [unlock, router],
  );

  if (picking || !user) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
        <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>
        <h1 className="mt-16 text-center text-3xl font-medium tracking-tight">Who’s using this?</h1>
        <div className="mt-10 flex w-full flex-col gap-2">
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                switchUser(u.id);
                setPicking(false);
                setError(null);
              }}
              className="h-14 rounded-full bg-card text-base font-medium"
            >
              {u.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            startCreateAccount();
            router.replace("/onboarding");
          }}
          className="mt-8 text-sm text-muted"
        >
          Create a new account with an invite
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>
      <h1 className="mt-16 text-center text-3xl font-medium tracking-tight">
        Welcome back, {firstName(user.name)}
      </h1>
      <p className="mt-3 mb-10 text-center text-muted">Enter your 4-digit PIN</p>
      <PinPad key={nonce} onComplete={onComplete} disabled={busy} error={error} />
      {error ? <p className="mt-6 text-center text-sm text-muted">{error}</p> : null}
      <button type="button" onClick={() => setPicking(true)} className="mt-10 text-sm text-muted">
        Not you? Switch account
      </button>
    </div>
  );
}
