import React from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProgrammeScheduleClient } from "@/components/programme/ProgrammeScheduleClient";

export const metadata: Metadata = {
  title: "Programme & Schedule",
  description:
    "Day-wise scientific programme, plenary talks, invited lectures, oral sessions, and poster presentations for GEOCON-2026 (17–19 December 2026 at CUSAT, Kochi).",
};

export default function ProgrammePage() {
  return (
    <div>
      <PageHeader
        kicker="Scientific Schedule"
        title="Programme & Schedule"
        subtitle="Day-wise session timings, plenary addresses, technical tracks, and poster presentations for GEOCON-2026."
      />
      <ProgrammeScheduleClient />
    </div>
  );
}
