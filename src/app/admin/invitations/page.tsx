import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { InvitationsClient } from "@/components/admin/InvitationsClient";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminInvitationsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (!hasPermission(admin.role, "invitations:read")) {
    redirect("/admin");
  }

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-teal">
            Official Participant Dispatch
          </p>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-navy mt-1">
            Conference Invitations
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Send segment-tailored GEOCON-2026 invitation emails with the attached schedule PDF strictly to APPROVED participants.
          </p>
        </div>

        <InvitationsClient
          adminEmail={admin.email}
          canSend={hasPermission(admin.role, "invitations:send")}
        />
      </main>
    </div>
  );
}
