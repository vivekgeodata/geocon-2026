import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { ABSTRACT_GUIDELINES, CONFERENCE_INFO } from "@/data/conference";
import { getSiteSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Call for Abstracts",
  description:
    "GEOCON-2026 Call for Abstracts format, 5 December 2026 submission deadline, and Technical Committee guidelines.",
};

export default async function CallForAbstractsPage() {
  const settings = await getSiteSettings();
  const deadlineParts = settings.importantDates.abstractDeadlineLabel.split(" ");
  const dayToken = deadlineParts[0] || "5";
  const monthToken = deadlineParts[1] || "DECEMBER";
  const yearToken = deadlineParts[2] || "2026";

  return (
    <div>
      <PageHeader
        kicker="Scientific Submissions"
        title="Call for Abstracts"
        subtitle="Researchers, faculty members, post-docs, scholars, and students are invited to submit abstracts for Oral or Poster presentations."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Format Steps matching Brochure Page 7 */}
          <div className="lg:col-span-8 space-y-6">
            <p className="text-base sm:text-lg text-slate-700">
              Abstracts may be submitted online through your participant dashboard or emailed to{" "}
              <a
                href={`mailto:${CONFERENCE_INFO.email}`}
                className="font-bold text-teal hover:underline"
              >
                {CONFERENCE_INFO.email}
              </a>{" "}
              in the following format:
            </p>

            <div className="space-y-4">
              {ABSTRACT_GUIDELINES.steps.map((item) => (
                <div
                  key={item.step}
                  className="flex items-center gap-4 bg-ice-soft rounded-2xl p-4 sm:p-5 border border-ice-border"
                >
                  <span className="w-10 h-10 rounded-full bg-teal text-white font-heading font-extrabold flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div className="text-sm sm:text-base text-navy">
                    <span className="font-heading font-bold">{item.label}:</span>{" "}
                    <span className="text-slate-700">{item.detail}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-ice rounded-2xl p-6 border-l-4 border-teal text-slate-700 italic text-sm sm:text-base">
              {ABSTRACT_GUIDELINES.technicalNote}
            </div>
          </div>

          {/* Navy Deadline Card matching Brochure Page 7 */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-navy text-white rounded-3xl p-8 text-center shadow-card space-y-3">
              <p className="text-xs font-heading font-bold tracking-[0.25em] uppercase text-slate-300">
                Abstract Deadline
              </p>
              <div className="text-6xl font-heading font-extrabold text-gold-gradient leading-none pt-2">
                {dayToken}
              </div>
              <div className="text-2xl font-heading font-extrabold uppercase tracking-wider">
                {monthToken}
              </div>
              <div className="text-xl font-heading font-bold text-slate-200">{yearToken}</div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-ice-border shadow-soft space-y-3">
              <h3 className="font-heading font-bold text-navy text-base">
                Submit via Participant Portal
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Register an account, verify your email OTP, and submit or edit your abstract
                directly from your dashboard before the deadline.
              </p>
              <Link
                href="/register"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold text-navy px-5 py-3 font-heading font-bold text-sm hover:bg-gold-light transition"
              >
                Register &amp; Submit <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`mailto:${CONFERENCE_INFO.email}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-navy/20 text-navy px-5 py-2.5 font-heading font-semibold text-xs hover:bg-ice transition"
              >
                <Mail className="w-3.5 h-3.5 text-teal" />
                {CONFERENCE_INFO.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
