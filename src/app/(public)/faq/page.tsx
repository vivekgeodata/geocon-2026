import React from "react";
import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { POSTER_SPEC } from "@/config/poster";
import { SITE_CONFIG } from "@/config/site";
import { getSiteSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";
import { PosterGuidelinesCard } from "@/components/posters/PosterGuidelinesCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Frequently asked questions regarding ${SITE_CONFIG.shortName} abstract submission and registration.`,
};

export default async function FaqPage() {
  const settings = await getSiteSettings();
  const deadlineLabel = settings.importantDates.abstractDeadlineLabel;

  const faqs = [
    {
      q: "What is the abstract submission deadline?",
      a: `The abstract submission deadline is ${deadlineLabel} (unless updated by the Local Organising Committee on the Important Dates page).`,
    },
    {
      q: "Can I register and attend without submitting an abstract?",
      a: `Yes. After creating and verifying your account, select "Register without abstract" (Delegate path) on your dashboard, pay the category fee via bank transfer, and enter your Transaction/UTR ID. ${SITE_CONFIG.feesSameNote}`,
    },
    {
      q: "What format and dimensions are required for Poster presentations?",
      a: `${POSTER_SPEC.primaryInstruction} Dimensions: ${POSTER_SPEC.dimensionsLabel}, ${POSTER_SPEC.orientationLabel}. Fonts: ${POSTER_SPEC.fontLabel}.`,
    },
    {
      q: "How and in what format must abstracts be submitted?",
      a: `All abstracts must be submitted strictly through the official website portal (Title, separate structured Affiliations and Authors linked by number, Corresponding author's email ID, Oral/Poster mode, ~${SITE_CONFIG.abstractWordGuidelines.target}-word abstract text, and 3 to 6 keywords). Submissions via email or any other format are not accepted.`,
    },
    {
      q: "Can I make changes after submitting my abstract and payment details?",
      a: "You can edit your abstract until you submit your payment details. Once both are submitted, your registration is locked and our team will reach you shortly unless a payment issue is flagged for resubmission.",
    },
    {
      q: "How do I pay the registration fees?",
      a: "After logging in to your dashboard, view the exact fees for your category, transfer the amount to the official GEOCON 2026 Punjab National Bank account (Account No: 4273000109034898, IFSC: PUNB0427300), and enter your Transaction/UTR ID (8–30 alphanumeric characters) along with the payment date.",
    },
    {
      q: "What happens if my payment verification is rejected?",
      a: "If a payment verification issue occurs, the admin remark will appear directly on your dashboard and via email, and you can immediately edit and resubmit your transaction details.",
    },
    {
      q: "How do I get my registration confirmation certificate?",
      a: "Once the committee approves your payment, your dashboard progress reaches 100% (Approved) along with your unique Registration ID and a button to download your official PDF confirmation.",
    },
    {
      q: "Why haven't I received my OTP or confirmation email?",
      a: SITE_CONFIG.spamNotice,
    },
  ];

  return (
    <div>
      <PageHeader
        kicker="Support"
        title="Frequently Asked Questions"
        subtitle="Quick answers about abstracts, category fees, bank payment verification, and participation."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
        {faqs.map((item) => (
          <div
            key={item.q}
            className="bg-ice-soft rounded-2xl p-6 border border-ice-border space-y-2"
          >
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-start gap-2.5">
              <HelpCircle className="w-5 h-5 text-teal shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed pl-7 text-justify">{item.a}</p>
          </div>
        ))}

        <div className="pt-4">
          <PosterGuidelinesCard variant="compact" />
        </div>
      </div>
    </div>
  );
}
