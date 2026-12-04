"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Download, KeyRound, Loader2, LogOut } from "lucide-react";
import { isAdminRole } from "@/config/roles";
import type { ParticipationTypeValue } from "@/config/site";
import { getLockedMessageForType, isRegistrationLocked } from "@/lib/registration";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StatusStepper } from "@/components/dashboard/StatusStepper";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { RegistrationTypeCard } from "@/components/dashboard/RegistrationTypeCard";
import { AbstractForm, type AbstractRecord } from "@/components/dashboard/AbstractForm";
import { PaymentSection } from "@/components/dashboard/PaymentSection";
import { PosterGuidelinesCard } from "@/components/posters/PosterGuidelinesCard";

interface DashboardPayload {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    institution: string;
    category: string;
    cityCountry: string;
    role: string;
    participationType: ParticipationTypeValue | null;
    feeDue: number | null;
    isVerified: boolean;
    registrationCode: string | null;
    lockedAt: string | null;
  };
  abstract: AbstractRecord | null;
  payment: {
    id: string;
    amount: number;
    transactionId: string;
    paidDate: string;
    status: string;
    adminRemark: string | null;
    reviewedAt: string | null;
  } | null;
  settings: {
    qrImageUrl: string;
    deadline: string;
    registrationOpen: boolean;
    registrationDeadline: string | null;
    importantDates: {
      abstractDeadlineLabel: string;
      venueAddress?: string;
      paymentInstructions: string;
    };
  };
  expectedFee: number;
  deadlinePassed: boolean;
  delegateAvailability: { open: boolean; reason?: string };
}

function parseTypeHint(raw: string | null): ParticipationTypeValue | null {
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (upper === "DELEGATE" || upper === "NO_ABSTRACT" || upper === "NO-ABSTRACT") {
    return "DELEGATE";
  }
  if (upper === "ABSTRACT" || upper === "WITH_ABSTRACT") {
    return "ABSTRACT";
  }
  return null;
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const preselectAttemptedRef = useRef(false);

  const queryTypeHint = parseTypeHint(searchParams.get("type"));

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/user/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as DashboardPayload & { code?: string };
      if (res.status === 403 && json?.code === "MUST_CHANGE_PASSWORD") {
        router.replace("/change-password");
        return;
      }
      if (isAdminRole(json.user?.role)) {
        router.replace("/admin");
        return;
      }
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Honor ?type=delegate|abstract pre-selection on first dashboard visit when undecided
  useEffect(() => {
    if (!data || preselectAttemptedRef.current) return;
    const storedHint =
      typeof window !== "undefined"
        ? parseTypeHint(sessionStorage.getItem("geocon_preferred_type"))
        : null;
    const hint = queryTypeHint || storedHint;
    if (!hint || data.user.participationType !== null || data.abstract) {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("geocon_preferred_type");
      }
      return;
    }
    preselectAttemptedRef.current = true;
    fetch("/api/user/registration-type", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participationType: hint }),
    })
      .then((res) => {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("geocon_preferred_type");
        }
        if (res.ok) return loadDashboard();
      })
      .catch(() => undefined);
  }, [data, queryTypeHint, loadDashboard]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen flex flex-col bg-ice-soft">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-20">
          <div className="flex items-center gap-3 text-navy font-heading font-bold">
            <Loader2 className="w-6 h-6 animate-spin text-teal" />
            Loading your GEOCON-2026 dashboard...
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isApproved = data.payment?.status === "APPROVED";
  const registrationLocked = isRegistrationLocked({
    participationType: data.user.participationType,
    lockedAt: data.user.lockedAt,
    hasAbstract: Boolean(data.abstract),
    paymentStatus: data.payment?.status,
  });
  const paymentLockedCategory =
    Boolean(data.payment) && data.payment?.status !== "REJECTED";
  const isDelegate =
    data.user.participationType === "DELEGATE" && !data.abstract;
  const isAbstractPath = data.user.participationType === "ABSTRACT";

  return (
    <div className="min-h-[100dvh] flex flex-col bg-ice-soft">
      <Navbar />

      <section className="bg-navy text-white py-7 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 min-w-0">
            <BrandLogo variant="geocon" size="sm" surface="dark" className="self-start sm:self-center shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
                Participant Dashboard
              </p>
              <h1 className="text-xl sm:text-3xl font-heading font-extrabold mt-1 break-words">
                Welcome, {data.user.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {isDelegate
                  ? data.settings.registrationDeadline
                    ? `Delegate Registration Deadline: ${new Date(
                        data.settings.registrationDeadline
                      ).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}`
                    : "Registration Without Abstract Open"
                  : `Abstract Deadline: ${data.settings.importantDates.abstractDeadlineLabel}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              href="/change-password"
              className="btn-touch rounded-full border border-white/25 px-3.5 py-2 text-xs text-white hover:bg-white/10"
            >
              <KeyRound className="w-3.5 h-3.5 text-teal-light shrink-0" /> Change Password
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-touch rounded-full border border-white/25 px-4 py-2 text-xs text-white hover:bg-white/10"
            >
              <LogOut className="w-4 h-4 text-gold shrink-0" /> Sign Out
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 sm:space-y-8">
        {/* Prominent Approved Banner + Confirmation PDF Download */}
        {isApproved && (
          <div className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-4 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-emerald-600 text-white px-3 py-0.5 text-xs font-heading font-bold tracking-wider uppercase">
                  Status: Approved
                </span>
                <h2 className="text-xl font-heading font-extrabold text-navy">
                  Registration Confirmed — ID: {data.user.registrationCode || "GEOCON26"}
                </h2>
                <p className="text-sm text-emerald-900">
                  Your fees payment has been verified by the Local Organising Committee. Download your
                  official acknowledgement PDF below.
                </p>
              </div>
            </div>

            <a
              href="/api/user/confirmation-pdf"
              className="btn-touch w-full sm:w-auto rounded-full bg-navy text-white px-5 sm:px-6 py-3 text-sm hover:bg-navy-light shrink-0 shadow-md"
            >
              <Download className="w-4 h-4 text-gold shrink-0" />
              <span className="sm:hidden">Download Confirmation PDF</span>
              <span className="hidden sm:inline">Download Acknowledgement PDF</span>
            </a>
          </div>
        )}

        {/* Submission Locked Waiting Card (when submitted & under review) */}
        {registrationLocked && !isApproved && (
          <div className="bg-emerald-50 border-2 border-emerald-400 rounded-3xl p-4 sm:p-6 shadow-soft flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-navy text-gold px-3 py-0.5 text-[11px] font-heading font-bold uppercase tracking-wider">
                Registration Submitted &amp; Locked
              </span>
              <p className="text-sm sm:text-base font-semibold text-navy leading-relaxed">
                {getLockedMessageForType(
                  data.user.participationType,
                  Boolean(data.abstract)
                )}
              </p>
            </div>
          </div>
        )}

        {/* Participation Path Chooser / Indicator */}
        <RegistrationTypeCard
          participationType={data.user.participationType}
          hasAbstract={Boolean(data.abstract)}
          locked={registrationLocked || isApproved}
          delegateAvailability={data.delegateAvailability}
          expectedFee={data.expectedFee}
          preferredTypeHint={queryTypeHint}
          onSelected={loadDashboard}
        />

        {/* Progress Bar & Stepper */}
        <StatusStepper
          participationType={data.user.participationType}
          hasAbstract={Boolean(data.abstract)}
          paymentStatus={data.payment?.status}
          adminRemark={data.payment?.adminRemark}
        />

        {/* Poster Presentation Guidelines Card (shown when submitted abstract is POSTER) */}
        {data.abstract?.mode === "POSTER" && (
          <PosterGuidelinesCard variant="compact" />
        )}

        {/* Profile Details */}
        <ProfileCard
          user={data.user}
          paymentLockedCategory={paymentLockedCategory}
          registrationLocked={registrationLocked}
          onUpdated={loadDashboard}
        />

        {/* Abstract Form (only shown when ABSTRACT path selected) */}
        {isAbstractPath && (
          <AbstractForm
            profile={{
              userId: data.user.id,
              name: data.user.name,
              email: data.user.email,
              institution: data.user.institution,
              cityCountry: data.user.cityCountry,
            }}
            abstract={data.abstract}
            locked={registrationLocked || isApproved}
            deadlineIso={data.settings.deadline}
            onSaved={loadDashboard}
          />
        )}

        {/* Payment Details Form (shown once path is chosen) */}
        {data.user.participationType && (
          <PaymentSection
            registrationCode={data.user.registrationCode}
            category={data.user.category}
            participationType={data.user.participationType}
            delegateAvailability={data.delegateAvailability}
            expectedFee={data.expectedFee}
            paymentInstructions={data.settings.importantDates.paymentInstructions}
            hasAbstract={Boolean(data.abstract)}
            registrationLocked={registrationLocked}
            payment={data.payment}
            onSubmitted={loadDashboard}
          />
        )}
      </main>

      <Footer venueAddress={data.settings.importantDates.venueAddress} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-ice-soft">
          <Loader2 className="w-6 h-6 animate-spin text-teal" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
