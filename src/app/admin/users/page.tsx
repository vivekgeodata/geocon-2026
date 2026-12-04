import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { UsersClient } from "@/components/admin/UsersClient";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (!hasPermission(admin.role, "users:read")) {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            Account &amp; Credential Management
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1">
            Participant User Accounts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Search users, inspect verification &amp; lockout state, trigger OTP resets, issue temporary passwords, revoke sessions, or manage account access.
          </p>
        </div>

        <UsersClient adminRole={admin.role} />
      </main>
    </div>
  );
}
