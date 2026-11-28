import React from "react";
import { getSiteSettings } from "@/lib/settings";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSiteSettings();
  return (
    <div className="min-h-[100dvh] flex flex-col bg-ice-soft">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-7 sm:py-12">
        {children}
      </main>
      <Footer venueAddress={settings.importantDates.venueAddress} />
    </div>
  );
}
