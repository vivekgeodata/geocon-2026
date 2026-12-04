import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowRight, Mail, Phone } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { ABSTRACT_GUIDELINES, CONFERENCE_INFO } from "@/data/conference";
import { getSiteSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";
import { PosterGuidelinesCard } from "@/components/posters/PosterGuidelinesCard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Call for Abstracts",
    description: `${SITE_CONFIG.shortName} Call for Abstracts format, ${settings.importantDates.abstractDeadlineLabel} submission deadline, and online-only submission instructions.`,
  };
}

export default async function CallForAbstractsPage() {
  const settings = await getSiteSettings();
  const deadlineParts = settings.importantDates.abstractDeadlineLabel.trim().split(/\s+/);
  const dayToken = deadlineParts[0] || settings.importantDates.abstractDeadlineLabel;
  const monthToken = deadlineParts.length >= 2 ? deadlineParts[1] : "";
  const yearToken = deadlineParts.length >= 3 ? deadlineParts.slice(2).join(" ") : "";

  return (
    <div>
      <PageHeader
        kicker="Scientific Submissions"
        title="Call for Abstracts"
        subtitle="Faculty members, scientists, post-docs, research scholars, project associates, and students are invited to submit abstracts strictly through the website portal."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="rounded-2xl bg-amber-50 border border-gold p-4 sm:p-5 flex items-start gap-3 text-amber-950">
              <AlertCircle className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
              <div className="text-sm leading-relaxed text-justify">
                <strong className="font-heading font-bold">Website-Only Submission:</strong>{" "}
                {ABSTRACT_GUIDELINES.onlineOnlyNote}
              </div>
            </div>

            <p className="text-base sm:text-lg text-slate-700">
              Prepare your submission for the online dashboard form with the following required
              details:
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

            <div className="bg-ice rounded-2xl p-6 border-l-4 border-teal text-slate-700 italic text-sm sm:text-base text-justify">
              {ABSTRACT_GUIDELINES.technicalNote}
            </div>

            <PosterGuidelinesCard variant="full" />
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="bg-navy text-white rounded-3xl p-8 text-center shadow-card space-y-3">
              <p className="text-xs font-heading font-bold tracking-[0.25em] uppercase text-slate-300">
                Last Date for Abstract Submission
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
                Submit via Website Portal Only
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Register an account, verify your email OTP, and submit your abstract and payment
                details strictly through your dashboard before the deadline. You can edit your
                abstract until you submit your payment details. Once both are submitted, your
                registration is locked and our team will reach you shortly. Other formats are not
                accepted.
              </p>
              <Link
                href="/register?type=abstract"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gold-gradient text-navy px-5 py-3 font-heading font-bold text-sm transition"
              >
                Register &amp; Submit Abstract <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register?type=delegate"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-navy text-white px-5 py-2.5 font-heading font-semibold text-xs hover:bg-navy-light transition"
              >
                Attending Without Abstract? Register as Delegate <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <a
                href={`mailto:${CONFERENCE_INFO.email}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-navy/20 text-navy px-5 py-2.5 font-heading font-semibold text-xs hover:bg-ice transition"
              >
                <Mail className="w-3.5 h-3.5 text-teal" />
                Inquiries: {CONFERENCE_INFO.email}
              </a>
              <div className="rounded-2xl bg-ice-soft border border-ice-border p-3.5 space-y-2">
                <p className="text-[11px] font-heading font-bold uppercase tracking-[0.18em] text-teal">
                  Conference Inquiries
                </p>
                {SITE_CONFIG.inquiries.map((person) => (
                  <div key={person.phone} className="flex items-start gap-2 text-xs text-navy">
                    <Phone className="w-3.5 h-3.5 text-teal shrink-0 mt-0.5" />
                    <div className="leading-snug">
                      <span className="font-bold">{person.role}:</span> {person.name}
                      <br />
                      <a
                        href={`tel:${person.phone.replace(/\s+/g, "")}`}
                        className="font-semibold text-teal hover:underline"
                      >
                        {person.phone}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
