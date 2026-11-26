import React from "react";
import type { Metadata } from "next";
import { HelpCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions regarding GEOCON-2026 abstract submission and registration.",
};

const FAQS = [
  {
    q: "What is the abstract submission deadline?",
    a: "The abstract submission deadline is 5 December 2026 (unless updated by the Organising Committee on the Important Dates page).",
  },
  {
    q: "What format and length are required for abstracts?",
    a: "Include Title, Author(s) and affiliations, Presenting author's email ID, Preferred mode of presentation (Oral or Poster), and abstract text of about 300 words.",
  },
  {
    q: "Can I edit my abstract after submitting it?",
    a: "Yes. You can update your abstract from your dashboard at any time before the submission deadline, provided your registration has not yet been marked Approved.",
  },
  {
    q: "How do I pay the registration fee?",
    a: "After logging in to your dashboard, view the exact fee for your category, scan the displayed payment QR code (or follow the payment instructions), and upload your Transaction/UTR ID, date, amount, and receipt screenshot/PDF (max 5 MB).",
  },
  {
    q: "What happens if my payment upload is rejected?",
    a: "If a payment verification issue occurs, the admin remark will appear directly on your dashboard and via email, and you can immediately re-upload a corrected receipt.",
  },
  {
    q: "How do I get my registration confirmation certificate?",
    a: "Once the committee approves your payment, your dashboard will display 'Status: Approved' along with your unique Registration ID and a button to download your official PDF confirmation.",
  },
];

export default function FaqPage() {
  return (
    <div>
      <PageHeader
        kicker="Support"
        title="Frequently Asked Questions"
        subtitle="Quick answers about abstracts, category fees, QR payment verification, and participation."
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="bg-ice-soft rounded-2xl p-6 border border-ice-border space-y-2"
          >
            <h2 className="font-heading font-bold text-navy text-base sm:text-lg flex items-start gap-2.5">
              <HelpCircle className="w-5 h-5 text-teal shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed pl-7">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
