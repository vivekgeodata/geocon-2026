import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { RegistrationsClient } from "@/components/admin/RegistrationsClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            Secretariat Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1">
            Registrations &amp; Abstracts Management
          </h1>
        </div>

        <RegistrationsClient />
      </main>
    </div>
  );
}
