import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, QrCode, FileCheck2 } from "lucide-react";
import { CATEGORY_LABELS, SITE_CONFIG } from "@/config/site";
import { getSiteSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Registration & Fees",
  description: `${SITE_CONFIG.shortName} registration fee structure across ${CATEGORY_LABELS.FACULTY_SCIENTIST}, ${CATEGORY_LABELS.POST_DOC}, ${CATEGORY_LABELS.RESEARCH_SCHOLAR}, and ${CATEGORY_LABELS.STUDENT}.`,
};

export default async function RegistrationPage() {
  const settings = await getSiteSettings();
  const { fees } = settings;

  const feeRows = [
    { key: "FACULTY_SCIENTIST" as const, amount: fees.FACULTY_SCIENTIST },
    { key: "POST_DOC" as const, amount: fees.POST_DOC },
    { key: "RESEARCH_SCHOLAR" as const, amount: fees.RESEARCH_SCHOLAR },
    { key: "STUDENT" as const, amount: fees.STUDENT },
  ];

  return (
    <div>
      <PageHeader
        kicker="Participation & Fees Structure"
        title="Registration Fees"
        subtitle="Complete your registration online by submitting your abstract and entering your payment transaction details through your participant dashboard."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <section className="space-y-5">
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
            Registration Fees
          </h2>
          <div className="space-y-3.5">
            {feeRows.map((row) => (
              <div
                key={row.key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-ice rounded-2xl px-6 py-5 border border-ice-border"
              >
                <span className="text-base sm:text-lg font-semibold text-navy">
                  {CATEGORY_LABELS[row.key]}
                </span>
                <span className="text-xl sm:text-2xl font-heading font-extrabold text-teal">
                  INR {row.amount}/-
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-3xl p-8 border border-ice-border shadow-card space-y-6">
          <h3 className="text-xl font-heading font-extrabold text-navy">
            Online Registration Workflow
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-ice-soft rounded-2xl p-5 space-y-2 border border-ice-border">
              <CheckCircle2 className="w-6 h-6 text-teal" />
              <h4 className="font-heading font-bold text-navy text-sm">
                1. Account &amp; OTP Verification
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Create an account with your category and verify your email using the 6-digit OTP.
              </p>
            </div>
            <div className="bg-ice-soft rounded-2xl p-5 space-y-2 border border-ice-border">
              <FileCheck2 className="w-6 h-6 text-teal" />
              <h4 className="font-heading font-bold text-navy text-sm">
                2. Submit Your Abstract
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Submit strictly through the website portal (title, structured affiliations &amp;
                authors, corresponding author email, Oral/Poster mode, ~{SITE_CONFIG.abstractWordGuidelines.target}-word text, and 3–6 keywords).
                You can edit your abstract until you submit your payment details. Once both are
                submitted, your registration is locked and our team will reach you shortly.
              </p>
            </div>
            <div className="bg-ice-soft rounded-2xl p-5 space-y-2 border border-ice-border">
              <QrCode className="w-6 h-6 text-teal" />
              <h4 className="font-heading font-bold text-navy text-sm">
                3. Pay via QR &amp; Enter Transaction ID
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Pay your category fees using the dashboard QR code, then enter your Transaction/UTR
                ID and payment date for verification.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="btn-touch w-full sm:w-auto rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm"
            >
              Create Participant Account <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <Link
              href="/login"
              className="btn-touch w-full sm:w-auto rounded-full border border-navy/20 text-navy px-6 py-3 text-sm hover:bg-ice"
            >
              Already Registered? Log In
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
