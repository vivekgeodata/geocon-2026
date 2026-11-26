import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FOCAL_THEMES } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Focal Themes & Sub-themes",
  description:
    "Explore all 9 focal themes and sub-themes of GEOCON-2026 across solid earth, marine geology, geophysics, ocean-climate, polar, and atmospheric sciences.",
};

export default function ThemesPage() {
  return (
    <div>
      <PageHeader
        kicker="Scientific Programme"
        title="Focal Themes & Sub-themes"
        subtitle="GEOCON-2026 invites original research contributions across nine interdisciplinary themes spanning Earth, Ocean, Polar, and Atmospheric Sciences."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        {FOCAL_THEMES.map((theme) => (
          <article
            key={theme.number}
            id={`theme-${theme.number}`}
            className="scroll-mt-24 bg-ice rounded-3xl p-6 sm:p-8 border border-ice-border shadow-soft flex flex-col sm:flex-row items-start gap-5 sm:gap-7"
          >
            <div
              className={`w-14 h-14 rounded-full shrink-0 flex items-center justify-center font-heading font-extrabold text-2xl text-white shadow-md ${
                theme.accent === "teal" ? "bg-teal" : "bg-navy"
              }`}
            >
              {theme.number}
            </div>

            <div className="space-y-3 flex-1">
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-navy">
                {theme.title}
              </h2>
              <ul className="space-y-2 text-slate-700 text-sm sm:text-base">
                {theme.subThemes.map((sub) => (
                  <li key={sub} className="flex items-start gap-2.5">
                    <span
                      className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                        theme.accent === "teal" ? "bg-teal" : "bg-navy"
                      }`}
                    />
                    <span>{sub}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}

        <div className="bg-navy text-white rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mt-10">
          <div>
            <p className="text-xs font-heading font-bold tracking-[0.2em] uppercase text-gold">
              Ready to Contribute?
            </p>
            <h3 className="text-2xl font-heading font-extrabold mt-1">
              Submit Your Abstract Online
            </h3>
            <p className="text-sm text-slate-300 mt-1">
              Prepare an abstract of ~300 words and upload it directly through your participant dashboard.
            </p>
          </div>
          <Link
            href="/call-for-abstracts"
            className="inline-flex items-center gap-2 rounded-full bg-gold text-navy px-6 py-3 font-heading font-bold text-sm hover:bg-gold-light transition shrink-0"
          >
            Submission Guidelines <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
