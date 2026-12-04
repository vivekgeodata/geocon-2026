import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { Calendar, MapPin, BellRing, CheckSquare, Compass, Plane, Train, Navigation } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { ABOUT_KOCHI } from "@/data/conference";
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

  const delegateDeadlineDisplay = settings.registrationDeadline
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(settings.registrationDeadline))
    : importantDates.registrationDeadline;

  const dateItems = [
    {
      icon: Calendar,
      title: "Last Date for Abstract Submission (Abstract Presenters)",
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
      title: settings.registrationOpen
        ? "Last Date for Delegate Registration (Without Abstract)"
        : "Delegate Registration (Without Abstract)",
      value: settings.registrationOpen ? delegateDeadlineDisplay : "Currently Closed",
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
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed text-justify">
              <NoBreakUniversity text={importantDates.venueAddress} />
            </p>
            <p className="text-xs text-slate-500 leading-relaxed text-justify">
              Located on the scenic Cochin backwaters along Foreshore Road, Ernakulam, with easy
              access to Ernakulam Junction railway station, Kochi Metro, and Cochin International
              Airport.
            </p>
          </div>
        </section>

        {/* About Kochi Section */}
        <section className="bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5 order-2 lg:order-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-[0.2em] text-teal">
                    <Compass className="w-4 h-4 shrink-0" />
                    {ABOUT_KOCHI.subtitle}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy">
                    {ABOUT_KOCHI.title}
                  </h2>
                </div>

                <div className="space-y-3.5 text-slate-700 text-sm sm:text-base leading-relaxed text-justify">
                  {ABOUT_KOCHI.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <p className="text-xs font-heading font-bold uppercase tracking-wider text-navy mb-2.5">
                  Connectivity &amp; Transit
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {ABOUT_KOCHI.connectivity.map((item) => {
                    const ModeIcon =
                      item.mode === "Air" ? Plane : item.mode === "Rail" ? Train : Navigation;
                    return (
                      <div
                        key={item.mode}
                        className="rounded-2xl bg-ice-soft border border-ice-border p-3.5 space-y-1.5"
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs font-heading font-extrabold uppercase tracking-wider text-teal">
                          <ModeIcon className="w-3.5 h-3.5 shrink-0" />
                          {item.mode}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[280px] sm:min-h-[380px] lg:min-h-full order-1 lg:order-2 bg-ice-soft">
              <Image
                src={ABOUT_KOCHI.imageSrc}
                alt={ABOUT_KOCHI.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-center"
                quality={85}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
