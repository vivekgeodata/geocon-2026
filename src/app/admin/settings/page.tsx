import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const settings = await getSiteSettings();

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            Conference Configuration
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1">
            Site Settings, Fees &amp; Payment Details
          </h1>
        </div>

        <SettingsClient initial={settings} adminRole={admin.role} />
      </main>
    </div>
  );
}
