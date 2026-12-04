import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { DataManagerClient } from "@/components/admin/DataManagerClient";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminDataPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (!hasPermission(admin.role, "data:cleanup")) {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            Database Operations &amp; Safety
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1">
            Data Backup, Health Checks &amp; Safe Cleanup
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Download sanitized full database exports, review consistency anomalies, and run audited cleanup of expired tokens or stale unverified accounts.
          </p>
        </div>

        <DataManagerClient />
      </main>
    </div>
  );
}
