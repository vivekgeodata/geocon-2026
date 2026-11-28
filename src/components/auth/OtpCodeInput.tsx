"use client";

import React, { useRef } from "react";

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleDigit = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const chars = value.padEnd(6, " ").split("");
      chars[index] = " ";
      onChange(chars.join("").replace(/\s/g, ""));
      return;
    }

    if (cleaned.length > 1) {
      const nextOtp = cleaned.slice(0, 6);
      onChange(nextOtp);
      const focusIdx = Math.min(5, nextOtp.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const chars = Array.from({ length: 6 }, (_, i) => value[i] || "");
    chars[index] = cleaned;
    onChange(chars.join(""));
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
      {Array.from({ length: 6 }).map((_, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus && idx === 0}
          disabled={disabled}
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={6}
          aria-label={`Verification digit ${idx + 1}`}
          value={value[idx] || ""}
          onChange={(e) => handleDigit(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={(e) => {
            const pasted = e.clipboardData
              .getData("text")
              .replace(/\D/g, "")
              .slice(0, 6);
            if (pasted) {
              e.preventDefault();
              onChange(pasted);
              inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
            }
          }}
          className="h-12 sm:h-14 w-full rounded-xl border border-ice-border bg-white text-center font-heading font-extrabold text-xl sm:text-2xl text-navy disabled:bg-slate-100 focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
        />
      ))}
    </div>
  );
}
