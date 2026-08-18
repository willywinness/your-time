"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";

export default function SettingsPage() {
  const { user, logout, updateName, updatePay } = useStore();
  const [name, setName] = useState(user?.name ?? "");
  const [rate, setRate] = useState(user?.hourlyRate ? String(user.hourlyRate) : "");
  const [currency, setCurrency] = useState(user?.currency ?? "KR");
  const [saved, setSaved] = useState<"name" | "pay" | null>(null);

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
