"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LayoutDashboard, LogOut, Settings, ShieldCheck } from "lucide-react";

export function AdminNav({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <header className="bg-navy text-white border-b border-white/10 shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/admin" className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-gold" />
            <span className="font-heading font-extrabold text-lg sm:text-xl">
              GEOCON<span className="text-gold">-2026</span>
              <span className="ml-2 text-[11px] uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-full text-gold">
                Admin
              </span>
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-2">
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                pathname === "/admin"
                  ? "bg-white/15 text-gold"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Registrations
            </Link>
            <Link
              href="/admin/settings"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                pathname === "/admin/settings"
                  ? "bg-white/15 text-gold"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              <Settings className="w-4 h-4" />
              Settings &amp; QR
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-xs text-slate-300">{adminEmail}</span>
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-200 hover:text-gold transition"
          >
            Public Site <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-heading font-bold hover:bg-white/10 transition"
          >
            <LogOut className="w-3.5 h-3.5 text-gold" /> Logout
          </button>
        </div>
      </div>

      {/* Mobile Admin Nav */}
      <div className="sm:hidden border-t border-white/10 px-4 py-2 flex gap-2">
        <Link
          href="/admin"
          className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold ${
            pathname === "/admin" ? "bg-white/15 text-gold" : "text-slate-200"
          }`}
        >
          Registrations
        </Link>
        <Link
          href="/admin/settings"
          className={`flex-1 text-center py-1.5 rounded-lg text-xs font-bold ${
            pathname === "/admin/settings" ? "bg-white/15 text-gold" : "text-slate-200"
          }`}
        >
          Settings &amp; QR
        </Link>
      </div>
    </header>
  );
}
