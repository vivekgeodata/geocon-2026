"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Database,
  ExternalLink,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { ROLE_LABELS, isSuperAdminRole, type UserRole } from "@/config/roles";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { apiFetch } from "@/lib/fetch-client";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  superOnly?: boolean;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Registrations", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/admins", label: "Admins", icon: ShieldAlert, superOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/data", label: "Data & Backup", icon: Database, superOnly: true },
  { href: "/admin/audit", label: "Audit Log", icon: History },
];

export function AdminNav({
  adminEmail,
  adminRole = "ADMIN",
}: {
  adminEmail: string;
  adminRole?: UserRole;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSuper = isSuperAdminRole(adminRole);
  const visibleItems = ADMIN_NAV_ITEMS.filter((item) => !item.superOnly || isSuper);

  const isItemActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 bg-navy text-white border-b border-gold/30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/admin" className="flex items-center gap-2 shrink-0">
            <BrandLogo variant="geocon-white" onDark size="xs" />
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-gold/20 border border-gold/40 px-2 py-0.5 text-[10px] font-heading font-bold text-gold uppercase tracking-wider whitespace-nowrap">
              <ShieldCheck className="w-3 h-3 shrink-0" /> {ROLE_LABELS[adminRole] || "Admin"}
            </span>
          </Link>

          <nav className="hidden xl:flex items-center gap-1 min-w-0">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-heading font-semibold transition whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-teal text-white shadow-sm"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={adminEmail}
            className="hidden 2xl:inline text-xs text-slate-300 truncate max-w-[160px]"
          >
            {adminEmail}
          </span>
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/25 px-2.5 py-1.5 text-xs text-slate-100 hover:bg-white/10 transition whitespace-nowrap"
          >
            Site <ExternalLink className="w-3 h-3" />
          </Link>
          <Link
            href="/change-password"
            title="Change password"
            aria-label="Change password"
            className="hidden sm:inline-flex items-center justify-center rounded-full border border-white/25 px-2.5 py-1.5 text-xs text-slate-100 hover:bg-white/10 transition"
          >
            <KeyRound className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-red-500/80 px-3 py-1.5 text-xs font-heading font-semibold transition whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle admin navigation"
            className="xl:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden border-t border-white/10 bg-navy-dark/95 px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-white/10">
            <span className="truncate">{adminEmail}</span>
            <span className="rounded-full bg-gold/20 border border-gold/40 px-2.5 py-0.5 text-[10px] font-bold text-gold uppercase">
              {ROLE_LABELS[adminRole] || "Admin"}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-heading font-semibold transition ${
                    active ? "bg-teal text-white" : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-2 text-xs text-slate-100 hover:bg-white/10"
            >
              Public Site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/change-password"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-2 text-xs text-slate-100 hover:bg-white/10"
            >
              <KeyRound className="w-3.5 h-3.5" /> Password
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-600/80 hover:bg-red-600 px-3.5 py-2 text-xs font-semibold text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
