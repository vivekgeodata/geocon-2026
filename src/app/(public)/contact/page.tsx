import React from "react";
import type { Metadata } from "next";
import { Mail, MapPin, Building2 } from "lucide-react";
import { CONFERENCE_INFO } from "@/data/conference";
import { PageHeader } from "@/components/layout/PageHeader";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the GEOCON-2026 Conference Secretariat at Department of Marine Geology and Geophysics, CUSAT, Kochi.",
};

export default function ContactPage() {
  return (
    <div>
      <PageHeader
        kicker="Conference Secretariat"
        title="Contact Us"
        subtitle="Reach out to the GEOCON-2026 Organising Secretariat for abstract, registration, or travel inquiries."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-navy text-white rounded-3xl p-8 space-y-6 shadow-card">
            <div>
              <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
                Official Correspondence
              </p>
              <h2 className="text-2xl font-heading font-extrabold mt-1">
                GEOCON<span className="text-gold">-2026</span> Secretariat
              </h2>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Email
                  </div>
                  <a
                    href={`mailto:${CONFERENCE_INFO.email}`}
                    className="text-base font-heading font-bold text-white hover:text-gold transition"
                  >
                    {CONFERENCE_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Organising Department
                  </div>
                  <p className="text-slate-200 mt-0.5">
                    Department of Marine Geology and Geophysics, School of Marine Sciences |
                    CUSAT-NCPOR Centre for Polar Sciences
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gold shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Address
                  </div>
                  <p className="text-slate-200 mt-0.5 leading-relaxed">
                    {CONFERENCE_INFO.address}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl p-8 border border-ice-border shadow-card space-y-5">
            <div>
              <h2 className="text-2xl font-heading font-extrabold text-navy">
                Send an Inquiry
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Messages submitted here are delivered directly to{" "}
                <span className="font-semibold text-teal">{CONFERENCE_INFO.email}</span>.
              </p>
            </div>
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
