import React from "react";
import type { Metadata } from "next";
import { Calendar, MapPin, BellRing, CheckSquare } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { PageHeader } from "@/components/layout/PageHeader";
import { NoBreakUniversity } from "@/components/ui/NoBreakUniversity";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Important Dates & Venue",
  description:
    "Key deadlines, conference dates, and venue details for GEOCON-2026 at School of Marine Sciences, CUSAT, Kochi.",
};

export default async function ImportantDatesPage() {
  const settings = await getSiteSettings();
  const { importantDates } = settings;

  const dateItems = [
    {
      icon: Calendar,
      title: "Last Date for Abstract Submission",
      value: importantDates.abstractDeadlineLabel,
      highlight: true,
    },
    {
      icon: BellRing,
      title: "Acceptance of Abstract",
      value: importantDates.acceptanceNotification,
      highlight: false,
    },
    {
      icon: CheckSquare,
      title: "Last Date for Registration",
      value: importantDates.registrationDeadline,
      highlight: false,
    },
    {
      icon: Calendar,
      title: "Conference Dates",
      value: importantDates.conferenceDates,
      highlight: true,
    },
  ];

  return (
    <div>
      <PageHeader
        kicker="Schedule & Location"
        title="Important Dates & Venue"
        subtitle="Key milestones and venue information for GEOCON-2026 in Kochi, Keralam."
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {dateItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`rounded-3xl p-7 border shadow-soft ${
                  item.highlight
                    ? "bg-navy text-white border-navy"
                    : "bg-ice text-navy border-ice-border"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      item.highlight ? "bg-gold/20 text-gold" : "bg-white text-teal"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p
                      className={`text-xs font-heading font-bold uppercase tracking-wider ${
                        item.highlight ? "text-gold" : "text-teal"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-1.5 text-xl font-heading font-extrabold">{item.value}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Venue Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden">
          <div className="lg:col-span-6 h-64 lg:h-full">
            <img
              src="/images/marine-sciences-campus.jpeg"
              alt={importantDates.venueName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-[0.2em] text-teal">
              <MapPin className="w-4 h-4" />
              Conference Venue
            </div>
            <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
              {importantDates.venueName}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              <NoBreakUniversity text={importantDates.venueAddress} />
            </p>
            <p className="text-xs text-slate-500">
              Located on the scenic Cochin backwaters along Foreshore Road, Ernakulam, with easy
              access to Ernakulam Junction railway station, Kochi Metro, and Cochin International
              Airport.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
