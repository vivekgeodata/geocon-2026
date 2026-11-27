"use client";

import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calcTimeLeft(targetIso: string): TimeLeft {
  const target = Date.parse(targetIso);
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: false,
  };
}

export function CountdownTimer({
  deadlineIso,
  deadlineLabel,
}: {
  deadlineIso: string;
  deadlineLabel: string;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    setTimeLeft(calcTimeLeft(deadlineIso));
    const timer = setInterval(() => {
      setTimeLeft(calcTimeLeft(deadlineIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadlineIso]);

  const boxes = [
    { label: "Days", value: timeLeft ? timeLeft.days : "--" },
    { label: "Hours", value: timeLeft ? String(timeLeft.hours).padStart(2, "0") : "--" },
    { label: "Minutes", value: timeLeft ? String(timeLeft.minutes).padStart(2, "0") : "--" },
    { label: "Seconds", value: timeLeft ? String(timeLeft.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <div className="bg-white/95 backdrop-blur-md border border-ice-border rounded-3xl p-5 sm:p-8 shadow-card">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-[0.2em] text-teal">
            <Clock className="w-4 h-4" />
            Abstract Submission Countdown
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-navy">
            {timeLeft?.expired
              ? "Abstract Submission Deadline Has Passed"
              : `Deadline: ${deadlineLabel}`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Submit your ~300-word abstract strictly through the website portal before the closing
            date. Other formats are not accepted.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4 w-full lg:w-auto shrink-0">
          {boxes.map((b) => (
            <div
              key={b.label}
              className="bg-navy text-white rounded-xl sm:rounded-2xl px-1.5 py-2.5 sm:px-5 sm:py-4 text-center shadow-md border border-navy-light border-t-2 border-t-gold min-w-0 sm:min-w-[84px]"
            >
              <div className="text-xl sm:text-3xl font-heading font-extrabold text-gold-gradient tabular-nums">
                {b.value}
              </div>
              <div className="text-[9px] sm:text-[11px] font-heading font-semibold uppercase tracking-wide sm:tracking-wider text-slate-300 mt-1">
                {b.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
