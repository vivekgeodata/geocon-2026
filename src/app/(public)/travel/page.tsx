import React from "react";
import type { Metadata } from "next";
import { Plane, Train, Hotel, MapPin } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Travel & Accommodation",
  description: "Reaching School of Marine Sciences, CUSAT in Kochi and nearby accommodation guidance.",
};

export default function TravelPage() {
  return (
    <div>
      <PageHeader
        kicker="Visitor Information"
        title="Travel & Accommodation"
        subtitle="Directions to the School of Marine Sciences, Lakeside Campus (CUSAT), Kochi, Keralam."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-ice rounded-3xl p-6 border border-ice-border space-y-3">
            <Plane className="w-7 h-7 text-teal" />
            <h2 className="font-heading font-extrabold text-navy text-lg">By Air</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Cochin International Airport (COK)</strong> is approx. 32 km from the
              Lakeside Campus (around 60–75 minutes by taxi or airport feeder bus + Kochi Metro).
            </p>
          </div>
          <div className="bg-ice rounded-3xl p-6 border border-ice-border space-y-3">
            <Train className="w-7 h-7 text-teal" />
            <h2 className="font-heading font-extrabold text-navy text-lg">By Rail &amp; Metro</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              <strong>Ernakulam Junction (ERS)</strong> is only ~2.5 km away and{" "}
              <strong>Ernakulam Town (ERN)</strong> is ~4.5 km away. Nearest Kochi Metro stations:
              Maharaja&apos;s College / Ernakulam South.
            </p>
          </div>
          <div className="bg-ice rounded-3xl p-6 border border-ice-border space-y-3">
            <Hotel className="w-7 h-7 text-teal" />
            <h2 className="font-heading font-extrabold text-navy text-lg">Accommodation</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hotels across MG Road, Marine Drive, and Ernakulam South are within 5–15 minutes of
              the venue. Limited university guest house rooms may be available on request.
            </p>
          </div>
        </div>

        <div className="bg-navy text-white rounded-3xl p-8 flex items-start gap-4">
          <MapPin className="w-6 h-6 text-gold shrink-0 mt-1" />
          <div>
            <h3 className="font-heading font-extrabold text-lg">Venue Address</h3>
            <p className="text-sm text-slate-200 mt-1 leading-relaxed">
              Department of Marine Geology and Geophysics, School of Marine Sciences, Cochin
              University of Science and Technology (Lakeside Campus), Foreshore Road, Kochi,
              Keralam – 682016.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
