"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Loader2, LogOut } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { StatusStepper } from "@/components/dashboard/StatusStepper";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { AbstractForm } from "@/components/dashboard/AbstractForm";
import { PaymentSection } from "@/components/dashboard/PaymentSection";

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
    isVerified: boolean;
    registrationCode: string | null;
  };
  abstract: {
    id: string;
    title: string;
    authors: string;
    presentingEmail: string;
    mode: string;
    body: string;
    wordCount: number;
    submittedAt: string;
    updatedAt: string;
  } | null;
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
    importantDates: {
      abstractDeadlineLabel: string;
      paymentInstructions: string;
    };
  };
  expectedFee: number;
  deadlinePassed: boolean;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/user/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      if (json.user?.role === "ADMIN") {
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
  const paymentLockedCategory =
    Boolean(data.payment) && data.payment?.status !== "REJECTED";

  return (
    <div className="min-h-screen flex flex-col bg-ice-soft">
      <Navbar />

      <section className="bg-navy text-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-heading font-bold tracking-[0.22em] uppercase text-gold">
              Participant Dashboard
            </p>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold mt-1">
              Welcome, {data.user.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Abstract Deadline: {data.settings.importantDates.abstractDeadlineLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-xs font-heading font-bold text-white hover:bg-white/10 transition"
          >
            <LogOut className="w-4 h-4 text-gold" /> Sign Out
          </button>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Prominent Approved Banner + Confirmation PDF Download */}
        {isApproved && (
          <div className="bg-emerald-50 border-2 border-emerald-500 rounded-3xl p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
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
                  Your fee payment has been verified by the Organising Committee. Download your
                  official acknowledgement PDF below.
                </p>
              </div>
            </div>

            <a
              href="/api/user/confirmation-pdf"
              className="inline-flex items-center gap-2 rounded-full bg-navy text-white px-6 py-3.5 text-sm font-heading font-bold hover:bg-navy-light transition shrink-0 shadow-md"
            >
              <Download className="w-4 h-4 text-gold" />
              Download Acknowledgement PDF
            </a>
          </div>
        )}

        <StatusStepper
          hasAbstract={Boolean(data.abstract)}
          paymentStatus={data.payment?.status}
          adminRemark={data.payment?.adminRemark}
        />

        <ProfileCard
          user={data.user}
          paymentLockedCategory={paymentLockedCategory}
          onUpdated={loadDashboard}
        />

        <AbstractForm
          initialAbstract={data.abstract}
          defaultEmail={data.user.email}
          deadlinePassed={data.deadlinePassed}
          isApproved={isApproved}
          onSaved={loadDashboard}
        />

        <PaymentSection
          category={data.user.category}
          expectedFee={data.expectedFee}
          qrImageUrl={data.settings.qrImageUrl}
          paymentInstructions={data.settings.importantDates.paymentInstructions}
          hasAbstract={Boolean(data.abstract)}
          payment={data.payment}
          onSubmitted={loadDashboard}
        />
      </main>

      <Footer />
    </div>
  );
}
