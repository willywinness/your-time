"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

export default function WelcomePage() {
  const { users } = useStore();
  const hasLocalAccount = users.length > 0;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center px-6 py-16">
      <p className="text-[13px] font-medium tracking-[0.22em]">YT</p>
      <h1 className="mt-16 text-center text-3xl font-medium tracking-tight">your time</h1>
      <p className="mt-3 text-center text-muted">
        {hasLocalAccount
          ? "Unlock the account on this device, or create another one with an invite."
          : "Choose how you want to start."}
      </p>

      <div className="mt-12 flex w-full flex-col gap-3">
        <Link
          href="/login"
          className="flex h-14 items-center justify-center rounded-full bg-ink text-base font-medium text-white"
        >
          Log in with PIN
        </Link>
        <Link
          href="/onboarding"
          className="flex h-14 items-center justify-center rounded-full bg-card text-base font-medium"
        >
          I have an invite code
        </Link>
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        {hasLocalAccount
          ? "PIN unlocks your hours on this phone. An invite creates a separate account."
          : "You need an invite to create an account. After that, you only use your PIN."}
      </p>
    </div>
  );
}
