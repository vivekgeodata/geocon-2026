import React from "react";
import { getSiteSettings } from "@/lib/settings";
import { DeadlineReminderBanner } from "@/components/layout/DeadlineReminderBanner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettings();
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <DeadlineReminderBanner
        deadlineLabel={settings.importantDates.abstractDeadlineLabel}
        deadlineIso={settings.deadline}
      />
      <main className="flex-1">{children}</main>
      <Footer venueAddress={settings.importantDates.venueAddress} />
    </div>
  );
}
