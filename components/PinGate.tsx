"use client";

import { useCallback, useEffect, useState } from "react";

const FAMILY_PIN = process.env.NEXT_PUBLIC_FAMILY_PIN?.trim() || "1234";
export const UNLOCK_KEY = "family-pantry-unlocked";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];

export default function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [digits, setDigits] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const unlock = useCallback(() => {
    try {
      window.localStorage.setItem(UNLOCK_KEY, "yes");
    } catch {
      // Private browsing may block storage; unlocking this visit still works.
    }
    onUnlock();
  }, [onUnlock]);

  useEffect(() => {
    if (digits.length !== 4) return;
    setChecking(true);
    const timer = window.setTimeout(() => {
      if (digits === FAMILY_PIN) {
        unlock();
      } else {
        setError("That PIN didn't match. Please try again.");
        setDigits("");
        setChecking(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [digits, unlock]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (checking) return;
      if (/^[0-9]$/.test(event.key)) {
        setError(null);
        setDigits((current) => (current.length < 4 ? current + event.key : current));
      } else if (event.key === "Backspace") {
        setDigits((current) => current.slice(0, -1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [checking]);

  const press = (key: string) => {
    if (checking) return;
    setError(null);
    if (key === "clear") {
      setDigits("");
      return;
    }
    if (key === "back") {
      setDigits((current) => current.slice(0, -1));
      return;
    }
    setDigits((current) => (current.length < 4 ? current + key : current));
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-cream px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-line bg-white shadow-card">
            <svg viewBox="0 0 24 24" className="h-8 w-8 text-brand-green" fill="none" aria-hidden="true">
              <path
                d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="mt-5 font-display text-[34px] font-bold leading-tight text-ink">
            Welcome home.
          </h1>
          <p className="mt-2 text-[18px] text-muted">
            Enter the 4-digit family PIN to see the pantry.
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-center justify-center gap-4" aria-label="PIN entry">
            {[0, 1, 2, 3].map((index) => (
              <span
                key={index}
                className={`h-4 w-4 rounded-full border-2 transition ${
                  digits.length > index
                    ? "border-brand-green bg-brand-green"
                    : "border-[#C9C4BA] bg-white"
                }`}
              />
            ))}
          </div>

          <p
            className={`mt-4 min-h-[48px] text-center text-[16px] font-semibold ${
              error ? "text-brand-red" : "text-muted"
            }`}
            role="status"
            aria-live="polite"
          >
            {checking ? "Checking…" : error ?? "Ask another family member if you don't know it."}
          </p>

          <div className="mt-2 grid grid-cols-3 gap-3">
            {KEYS.map((key) => {
              const isDigit = /^[0-9]$/.test(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => press(key)}
                  disabled={checking}
                  aria-label={key === "clear" ? "Clear" : key === "back" ? "Delete last digit" : key}
                  className={`flex h-[68px] items-center justify-center rounded-2xl border text-[26px] font-bold transition disabled:opacity-50 ${
                    isDigit
                      ? "border-line bg-cream text-ink hover:bg-stone active:scale-[0.98]"
                      : "border-transparent bg-white text-[16px] font-semibold text-muted hover:bg-stone"
                  }`}
                >
                  {key === "clear" ? (
                    "Clear"
                  ) : key === "back" ? (
                    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden="true">
                      <path
                        d="M9 5h11a1 1 0 011 1v12a1 1 0 01-1 1H9l-6-7 6-7zM12 9l6 6M18 9l-6 6"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    key
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-6 text-center text-[15px] leading-relaxed text-muted">
          You only need to do this once on each phone or tablet.
        </p>
      </div>
    </main>
  );
}
