"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import { isAdminRole, type UserRole } from "@/config/roles";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface NavUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/golden-jubilee", label: "Golden Jubilee" },
  { href: "/committees", label: "Committees" },
  { href: "/themes", label: "Themes" },
  { href: "/call-for-abstracts", label: "Call for Abstracts" },
  { href: "/registration", label: "Registration Fees" },
  { href: "/important-dates", label: "Dates & Venue" },
];

const MORE_LINKS = [
  { href: "/programme", label: "Programme" },
  { href: "/faq", label: "FAQ" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [user, setUser] = useState<NavUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 bg-navy/95 backdrop-blur-md border-b border-white/10 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 lg:h-[72px]">
          <Link href="/" className="flex items-center shrink-0 min-h-[44px]">
            <BrandLogo
              variant="geocon-white"
              size="xs"
              onDark
              priority
              displayWidth={150}
              displayHeight={28}
              className="lg:hidden"
            />
            <BrandLogo
              variant="geocon-white"
              size="sm"
              onDark
              priority
              displayWidth={180}
              displayHeight={33}
              className="hidden lg:inline-flex"
            />
            <span className="sr-only">GEOCON-2026</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-1">
            {PRIMARY_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-2 rounded-lg text-xs 2xl:text-[13px] font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-white/10 text-gold font-semibold"
                      : "text-slate-200 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div
              className="relative"
              onMouseEnter={() => setMoreOpen(true)}
              onMouseLeave={() => setMoreOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/5 transition"
              >
                Info <ChevronDown className="w-4 h-4" />
              </button>
              {moreOpen && (
                <div className="absolute right-0 mt-1 w-56 rounded-xl bg-white shadow-xl border border-ice-border py-2 text-navy z-50">
                  {MORE_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className="block px-4 py-2 text-sm font-medium hover:bg-ice transition"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Auth CTA */}
          <div className="hidden xl:flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <Link
                  href={isAdminRole(user.role) ? "/admin" : "/dashboard"}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold text-navy font-heading font-bold text-xs uppercase tracking-wider hover:bg-gold-light transition"
                >
                  {isAdminRole(user.role) ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <LayoutDashboard className="w-4 h-4" />
                  )}
                  {isAdminRole(user.role) ? "Admin Portal" : "Dashboard"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-white/25 text-slate-200 text-xs font-semibold hover:bg-white/10 transition"
                >
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-full border border-white/30 text-white font-heading font-semibold text-xs uppercase tracking-wider hover:bg-white/10 transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-full bg-gold-gradient text-navy font-heading font-bold text-xs uppercase tracking-wider transition shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="xl:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-white hover:bg-white/10 transition"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-navy-dark border-t border-white/10 px-4 pb-6 pt-3 space-y-3 max-h-[calc(100dvh-3.5rem)] overflow-y-auto pb-safe">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {[...PRIMARY_LINKS, ...MORE_LINKS].map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`min-h-[44px] flex items-center px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active ? "bg-white/10 text-gold font-semibold" : "text-slate-200 hover:bg-white/5"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5">
            {user ? (
              <>
                <Link
                  href={isAdminRole(user.role) ? "/admin" : "/dashboard"}
                  onClick={() => setMobileOpen(false)}
                  className="btn-touch px-4 py-2.5 rounded-full bg-gold text-navy text-sm"
                >
                  {isAdminRole(user.role) ? "Admin Portal" : "Dashboard"}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-touch px-4 py-2.5 rounded-full border border-white/25 text-white text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-touch px-4 py-2.5 rounded-full border border-white/30 text-white text-sm"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-touch px-4 py-2.5 rounded-full bg-gold text-navy text-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
