"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PinPad } from "@/components/PinPad";
import { firstName } from "@/lib/format";
import { useStore } from "@/lib/store";

export default function LoginPage() {
  const { user, unlock } = useStore();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nonce, setNonce] = useState(0);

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

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>
      <h1 className="mt-16 text-center text-3xl font-medium tracking-tight">
        Welcome back{user ? `, ${firstName(user.name)}` : ""}
      </h1>
      <p className="mt-3 mb-10 text-center text-muted">Enter your 4-digit PIN</p>
      <PinPad key={nonce} onComplete={onComplete} disabled={busy} error={error} />
      {error ? <p className="mt-6 text-center text-sm text-muted">{error}</p> : null}
    </div>
  );
}
