import React from "react";
import type { Metadata } from "next";
import { CalendarDays, Clock, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Programme & Schedule",
  description: "Tentative scientific programme overview for GEOCON-2026.",
};

const TENTATIVE_SESSIONS = [
  {
    day: "Day 1",
    title: "Inaugural & Golden Jubilee Commemoration",
    items: [
      "Participant Registration & Kit Collection",
      "Golden Jubilee Inaugural Ceremony (50 Years of Marine Geology at CUSAT)",
      "Keynote Lectures: Earth, Ocean & Climate Frontiers",
      "Technical Sessions I & II + Poster Viewing",
    ],
  },
  {
    day: "Day 2",
    title: "Technical Symposia & Polar Frontiers",
    items: [
      "Plenary Lectures: Marine Geohazards, Resources & Polar Sciences",
      "Parallel Oral & Poster Sessions (Themes 1–9)",
      "Alumni & Industry-Academia Interaction Conclave",
      "Cultural Evening & Golden Jubilee Dinner",
    ],
  },
  {
    day: "Day 3",
    title: "Synthesis, Young Researcher Awards & Valedictory",
    items: [
      "Parallel Technical Sessions & Panel Discussions",
      "Best Oral & Best Poster Award Evaluations",
      "Valedictory Session & Conference Recommendations",
    ],
  },
];

export default function ProgrammePage() {
  return (
    <div>
      <PageHeader
        kicker="Scientific Schedule"
        title="Programme & Schedule"
        subtitle="Tentative structure of the Golden Jubilee conference. Detailed session timings and speaker schedules will be published after abstract review."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14 space-y-5 sm:space-y-6">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start sm:items-center gap-3 text-sm text-amber-900">
          <Sparkles className="w-5 h-5 text-gold shrink-0 mt-0.5 sm:mt-0" />
          <span className="text-justify">
            This is a tentative programme outline. Final scientific sessions and presentation slots
            will be decided by the Technical Committee.
          </span>
        </div>

        <div className="space-y-4 sm:space-y-5">
          {TENTATIVE_SESSIONS.map((block) => (
            <div
              key={block.day}
              className="bg-white rounded-3xl p-5 sm:p-7 border border-ice-border shadow-soft space-y-4"
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-gold px-4 py-1 text-xs font-heading font-bold uppercase tracking-wider">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {block.day}
                </span>
                <h2 className="text-xl font-heading font-extrabold text-navy">
                  {block.title}
                </h2>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                {block.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 bg-ice-soft rounded-xl px-4 py-3"
                  >
                    <Clock className="w-4 h-4 text-teal shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
