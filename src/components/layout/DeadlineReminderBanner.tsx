import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";

export function DeadlineReminderBanner({
  deadlineLabel,
  deadlineIso,
}: {
  deadlineLabel: string;
  deadlineIso: string;
}) {
  const ts = Date.parse(deadlineIso);
  const isPassed = !Number.isNaN(ts) && Date.now() > ts;

  if (isPassed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Abstract submission deadline reminder"
      className="bg-gradient-to-r from-green-700 via-yellow-600 to-amber-500 text-white border-b-2 border-amber-300 shadow-md px-4 sm:px-6 py-3"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center">
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm md:text-base font-heading font-extrabold tracking-wide">
          <span className="inline-flex items-center gap-1 rounded-full bg-white text-green-700 px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider shadow-sm">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 animate-pulse" />
            Deadline Extended
          </span>
          <span className="drop-shadow-sm">
            Abstract submission closes on <strong className="underline decoration-amber-200 underline-offset-2">{deadlineLabel} 23:59hrs</strong>!
          </span>
        </span>
        <Link
          href="/register?type=abstract"
          className="inline-flex items-center gap-1.5 rounded-full bg-white text-amber-700 hover:bg-amber-50 px-4 py-1.5 text-xs sm:text-sm font-heading font-extrabold shadow-sm transition whitespace-nowrap"
        >
          Submit Abstract Now <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
