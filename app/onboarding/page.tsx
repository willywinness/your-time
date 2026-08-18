"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PinPad } from "@/components/PinPad";
import { useStore } from "@/lib/store";

export default function OnboardingPage() {
  const { setupUser, verifyInvite } = useStore();
  const router = useRouter();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asOwner, setAsOwner] = useState(false);

  const onFirstPin = useCallback((value: string) => {
    setPin(value);
    setError(null);
    setStep(3);
  }, []);

  async function checkInvite() {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    const result = await verifyInvite(code.trim());
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "That invite code isn’t valid.");
      return;
    }
    setAsOwner(Boolean(result.owner));
    setStep(1);
  }

  const onConfirm = useCallback(
    async (value: string) => {
      if (value !== pin) {
        setError("PINs didn’t match. Try again.");
        setStep(2);
        setPin("");
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await setupUser(name, value);
        router.replace("/");
      } catch (err) {
        setBusy(false);
        setError(err instanceof Error ? err.message : "Could not create account.");
        setStep(0);
      }
    },
    [pin, name, setupUser, router],
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>

      {step === 0 ? (
        <div className="mt-16 w-full">
          <h1 className="text-3xl font-medium tracking-tight">Enter your invite</h1>
          <p className="mt-3 text-muted">
            Use the code you were given to create your own account. After that you’ll unlock with a PIN.
          </p>
          <input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && checkInvite()}
            placeholder="7K2M-9Q4D"
            autoCapitalize="characters"
            autoCorrect="off"
            className="mt-8 w-full border-b border-line bg-transparent py-3 text-center text-2xl tracking-[0.12em] uppercase outline-none"
          />
          {error ? <p className="mt-4 text-sm text-muted">{error}</p> : null}
          <button
            type="button"
            disabled={!code.trim() || busy}
            onClick={checkInvite}
            className="mt-10 h-14 w-full rounded-full bg-ink text-base font-medium text-white disabled:opacity-30"
          >
            {busy ? "Checking…" : "Continue"}
          </button>
          <button type="button" onClick={() => router.replace("/welcome")} className="mt-6 w-full text-sm text-muted">
            Back
          </button>
          <p className="mt-6 text-center text-sm text-muted">
            Setting this up yourself? Paste your owner key in the same field.
          </p>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="mt-16 w-full">
          <h1 className="text-3xl font-medium tracking-tight">What’s your name?</h1>
          {asOwner ? (
            <p className="mt-3 text-sm text-muted">You’ll be able to create invites for other people.</p>
          ) : (
            <p className="mt-3 text-sm text-muted">This will be your own account, with your own hours.</p>
          )}
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Willy"
            className="mt-8 w-full border-b border-line bg-transparent py-3 text-2xl outline-none"
          />
          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => setStep(2)}
            className="mt-10 h-14 w-full rounded-full bg-ink text-base font-medium text-white disabled:opacity-30"
          >
            Continue
          </button>
        </div>
      ) : null}

      {step === 2 || step === 3 ? (
        <>
          <h1 className="mt-16 text-center text-3xl font-medium tracking-tight">
            {step === 2 ? "Create a 4-digit PIN" : "Confirm your PIN"}
          </h1>
          <p className="mt-3 mb-10 text-center text-muted">
            {step === 2 ? "You’ll use this to unlock your time." : "Enter the same PIN once more."}
          </p>
          <PinPad
            key={step}
            onComplete={step === 2 ? onFirstPin : onConfirm}
            disabled={busy}
            error={error}
          />
          {error ? <p className="mt-6 text-sm text-muted">{error}</p> : null}
        </>
      ) : null}
    </div>
  );
}
