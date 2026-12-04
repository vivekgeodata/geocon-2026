import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { UserDetailClient } from "@/components/admin/UserDetailClient";
import { hasPermission } from "@/config/roles";
import { getAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  if (!hasPermission(admin.role, "users:read")) {
    redirect("/admin");
  }

  const { id } = await params;

  return (
    <div className="min-h-screen bg-ice-soft flex flex-col">
      <AdminNav adminEmail={admin.email} adminRole={admin.role} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <UserDetailClient userId={id} adminRole={admin.role} />
      </main>
    </div>
  );
}
