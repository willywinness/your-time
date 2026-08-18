"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { PinPad } from "@/components/PinPad";
import { useStore } from "@/lib/store";

export default function OnboardingPage() {
  const { setupUser } = useStore();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onFirstPin = useCallback((value: string) => {
    setPin(value);
    setError(null);
    setStep(3);
  }, []);

  const onConfirm = useCallback(
    async (value: string) => {
      if (value !== pin) {
        setError("PINs didn’t match. Try again.");
        setStep(2);
        setPin("");
        return;
      }
      setBusy(true);
      await setupUser(name, value);
      router.replace("/");
    },
    [pin, name, setupUser, router],
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>

      {step === 1 ? (
        <div className="mt-16 w-full">
          <h1 className="text-3xl font-medium tracking-tight">What’s your name?</h1>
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
      ) : (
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
      )}
    </div>
  );
}
