"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LayoutDashboard, LogOut, Settings, ShieldCheck } from "lucide-react";
import { ShineLogo } from "@/components/ui/ShineLogo";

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <ShineLogo size={36} src="/images/brand/logo-96.png" subtleGlow className="shrink-0" />
            <ShieldCheck className="w-4 h-4 text-gold shrink-0 hidden sm:inline" />
            <span className="font-heading font-extrabold text-base sm:text-xl whitespace-nowrap">
              GEOCON<span className="text-gold">-2026</span>
              <span className="ml-1.5 sm:ml-2 text-[10px] sm:text-[11px] uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-full text-gold">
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
            className="btn-touch rounded-full border border-white/25 px-3.5 py-1.5 text-xs hover:bg-white/10 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-gold shrink-0" /> Logout
          </button>
        </div>
      </div>

      {/* Mobile Admin Nav */}
      <div className="sm:hidden border-t border-white/10 px-4 py-2 grid grid-cols-2 gap-2">
        <Link
          href="/admin"
          className={`min-h-[44px] flex items-center justify-center rounded-xl text-xs font-bold whitespace-nowrap ${
            pathname === "/admin" ? "bg-white/15 text-gold" : "text-slate-200 hover:bg-white/5"
          }`}
        >
          Registrations
        </Link>
        <Link
          href="/admin/settings"
          className={`min-h-[44px] flex items-center justify-center rounded-xl text-xs font-bold whitespace-nowrap ${
            pathname === "/admin/settings" ? "bg-white/15 text-gold" : "text-slate-200 hover:bg-white/5"
          }`}
        >
          Settings &amp; QR
        </Link>
      </div>
    </header>
  );
}
