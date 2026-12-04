import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Landmark } from "lucide-react";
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
        subtitle="Register online either as an Abstract Presenter (Oral/Poster) or as a Conference Delegate without an abstract through your participant dashboard."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <section className="space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              Registration Fees
            </h2>
            <p className="text-sm font-semibold text-teal">
              {SITE_CONFIG.feesSameNote}
            </p>
          </div>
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

        <section className="space-y-5">
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
            Payment Details
          </h2>
          <div className="bg-navy text-white rounded-3xl p-6 sm:p-8 border border-gold/40 shadow-card space-y-5">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-heading font-bold uppercase tracking-[0.2em] text-gold-light">
              <Landmark className="w-5 h-5 text-gold shrink-0" />
              Bank Transfer to {SITE_CONFIG.bankDetails.bankName}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-1">
                <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-300">
                  Account Name
                </div>
                <div className="text-base sm:text-lg font-heading font-extrabold text-white">
                  {SITE_CONFIG.bankDetails.accountName}
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-1">
                <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-300">
                  Account Number
                </div>
                <div className="text-base sm:text-lg font-mono font-extrabold text-white tracking-wide">
                  {SITE_CONFIG.bankDetails.accountNumber}
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-1">
                <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-300">
                  IFSC
                </div>
                <div className="text-base sm:text-lg font-mono font-extrabold text-gold-light tracking-wide">
                  {SITE_CONFIG.bankDetails.ifsc}
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {SITE_CONFIG.bankDetails.note}
            </p>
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
                2. Choose Participation Path (Abstract or Delegate)
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Select <strong>Submit an abstract and register</strong> (title, structured affiliations &amp; authors, corresponding author email, Oral/Poster mode, ~{SITE_CONFIG.abstractWordGuidelines.target}-word text, and 3–6 keywords) <em>or</em> choose <strong>Register without abstract</strong> to attend as a Delegate.
              </p>
            </div>
            <div className="bg-ice-soft rounded-2xl p-5 space-y-2 border border-ice-border">
              <Landmark className="w-6 h-6 text-teal" />
              <h4 className="font-heading font-bold text-navy text-sm">
                3. Pay via Bank Transfer &amp; Enter Transaction ID
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed text-justify">
                Transfer your category fees to the PNB bank account above (Account: {SITE_CONFIG.bankDetails.accountNumber}, IFSC: {SITE_CONFIG.bankDetails.ifsc}), then enter your Transaction/UTR ID and payment date in your dashboard. Registration locks upon completion.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
            <Link
              href="/register?type=abstract"
              className="btn-touch w-full sm:w-auto rounded-full bg-gold-gradient text-navy px-6 py-3 text-sm"
            >
              Submit Abstract &amp; Register <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <Link
              href="/register?type=delegate"
              className="btn-touch w-full sm:w-auto rounded-full bg-navy text-white px-6 py-3 text-sm hover:bg-navy-light"
            >
              Register Without Abstract <ArrowRight className="w-4 h-4 shrink-0" />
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
