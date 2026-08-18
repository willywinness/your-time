"use client";

import { useEffect, useState } from "react";
import { Delete } from "lucide-react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"] as const;

export function PinPad({
  onComplete,
  disabled,
  error,
}: {
  onComplete: (pin: string) => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!error) return;
    setShake(true);
    setPin("");
    const t = window.setTimeout(() => setShake(false), 420);
    return () => window.clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (pin.length !== 4 || disabled) return;
    const value = pin;
    setPin("");
    onComplete(value);
  }, [pin, disabled, onComplete]);

  function press(key: string) {
    if (disabled) return;
    if (navigator.vibrate) navigator.vibrate(8);
    if (key === "del") {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (!key) return;
    setPin((p) => (p.length < 4 ? p + key : p));
  }

  return (
    <div className="flex w-full max-w-xs flex-col items-center">
      <div className={`mb-8 flex gap-4 ${shake ? "animate-shake" : ""}`}>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-3.5 w-3.5 rounded-full transition-colors ${
              i < pin.length ? "bg-ink" : "bg-line"
            }`}
          />
        ))}
      </div>
      <div className="grid w-full grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === "" ? (
            <span key={i} />
          ) : (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => press(key)}
              className="flex h-[72px] items-center justify-center rounded-full bg-card text-[28px] font-medium text-ink transition active:scale-95 active:bg-line disabled:opacity-40"
            >
              {key === "del" ? <Delete className="h-6 w-6" strokeWidth={1.6} /> : key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
