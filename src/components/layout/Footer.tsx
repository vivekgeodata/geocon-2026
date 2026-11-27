import React from "react";
import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { ShineLogo } from "@/components/ui/ShineLogo";
import { InstitutionalLogos } from "./InstitutionalLogos";

export function Footer() {
  return (
    <footer className="mt-auto">
      {/* Kochi Sunset Scenic Divider matching Brochure Page 8 */}
      <div className="relative h-36 sm:h-48 w-full overflow-hidden">
        <img
          src="/images/kochi-sunset.jpg"
          alt="Fort Kochi sunset with Chinese fishing nets"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-navy/20 to-navy" />
      </div>

      {/* Main Deep Navy Footer */}
      <div className="bg-navy text-white pt-6 pb-10 sm:pb-12 pb-safe">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 sm:gap-8 items-start">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <ShineLogo size={68} src="/images/brand/logo-160.png" subtleGlow />
                <div className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight">
                  {SITE_CONFIG.brandLeft}
                  <span className="text-gold-gradient">{SITE_CONFIG.brandRight}</span>
                </div>
              </div>
              <p className="text-slate-300 text-sm">{SITE_CONFIG.fullName}</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                {SITE_CONFIG.tagline}
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-heading font-bold tracking-[0.2em] uppercase text-gold">
                Contact
              </p>
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}`}
                className="inline-flex items-center gap-2 min-h-[44px] text-sm sm:text-base font-heading font-bold text-white hover:text-gold transition wrap-anywhere"
              >
                <Mail className="w-4 h-4 text-gold shrink-0" />
                {SITE_CONFIG.contactEmail}
              </a>
              <p className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                <MapPin className="w-4 h-4 text-teal-light shrink-0 mt-0.5" />
                <span>{SITE_CONFIG.address}</span>
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-heading font-bold tracking-[0.2em] uppercase text-gold">
                Quick Links
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm text-slate-300">
                <Link href="/about" className="hover:text-gold transition">
                  About Us
                </Link>
                <Link href="/themes" className="hover:text-gold transition">
                  Focal Themes
                </Link>
                <Link href="/call-for-abstracts" className="hover:text-gold transition">
                  Call for Abstracts
                </Link>
                <Link href="/registration" className="hover:text-gold transition">
                  Registration Fees
                </Link>
                <Link href="/important-dates" className="hover:text-gold transition">
                  Dates &amp; Venue
                </Link>
                <Link href="/committees" className="hover:text-gold transition">
                  Committees
                </Link>
                <Link href="/faq" className="hover:text-gold transition">
                  FAQ
                </Link>
                <Link href="/login" className="hover:text-gold transition">
                  Participant Login
                </Link>
                <Link href="/admin/login" className="hover:text-gold transition">
                  Admin Portal
                </Link>
              </div>
            </div>
          </div>

          <InstitutionalLogos compact />

          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} {SITE_CONFIG.shortName} &middot;{" "}
              CUSAT, NCPOR, INCOIS &amp; NCESS
            </p>
            <p>
              {SITE_CONFIG.heroHeadline} ({SITE_CONFIG.jubileeYearsSpan})
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
