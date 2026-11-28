"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pencil,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import { CATEGORY_LABELS } from "@/data/conference";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
} from "@/lib/abstract-format";
import { StructuredAbstractForm } from "@/components/dashboard/StructuredAbstractForm";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge, deriveRegistrationStage } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  totalAbstracts: number;
  pendingVerifications: number;
  approved: number;
  rejected: number;
  byCategory: Record<string, number>;
}

interface RegistrationRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  institution: string;
  category: string;
  cityCountry: string;
  isVerified: boolean;
  registrationCode: string | null;
  expectedFee: number;
  createdAt: string;
  abstract: {
    id: string;
    title: string;
    authors: unknown;
    affiliations: unknown;
    keywords: string[];
    legacyAuthorsText?: string | null;
    correspondingEmail: string;
    mode: string;
    body: string;
    wordCount: number;
    submittedAt: string;
    editedByAdminAt?: string | null;
  } | null;
  payment: {
    id: string;
    amount: number;
    transactionId: string;
    paidDate: string;
    status: string;
    adminRemark: string | null;
    reviewedAt: string | null;
    reviewedBy: string | null;
  } | null;
}

export function RegistrationsClient() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [editingAbstract, setEditingAbstract] = useState(false);
  const [remark, setRemark] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [copiedTx, setCopiedTx] = useState(false);

  // Abstract Volume PDF Export controls
  const [volStatus, setVolStatus] = useState<"APPROVED" | "ALL">("APPROVED");
  const [volMode, setVolMode] = useState<"ALL" | "ORAL" | "POSTER">("ALL");
  const [volSort, setVolSort] = useState<"regId" | "title" | "correspondingAuthor">("regId");
  const [volMeta, setVolMeta] = useState<{ total: number; parts: number; partSize: number } | null>(null);
  const [downloadingPdfKey, setDownloadingPdfKey] = useState<string | null>(null);

  const handleDownloadPdf = async (
    url: string,
    fallbackFilename: string,
    key: string
  ) => {
    if (downloadingPdfKey) return;
    setDownloadingPdfKey(key);
    try {
      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        let errMsg = "Unable to export PDF.";
        try {
          const errJson = await res.json();
          if (errJson?.error) errMsg = errJson.error;
        } catch {
          // ignore non-JSON error body
        }
        showToast(errMsg, "error");
        return;
      }

      const blob = await res.blob();
      const disp = res.headers.get("Content-Disposition") || "";
      const match = disp.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] || fallbackFilename;

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      showToast(`Downloaded ${filename}`, "success");
    } catch {
      showToast("Network error while exporting PDF.", "error");
    } finally {
      setDownloadingPdfKey(null);
    }
  };

  const fetchVolumeMeta = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        countOnly: "1",
        status: volStatus,
        mode: volMode,
      });
      const res = await fetch(`/api/admin/abstracts/download?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) setVolMeta(await res.json());
    } catch {
      // ignore count fetch error
    }
  }, [volStatus, volMode]);

  useEffect(() => {
    fetchVolumeMeta();
  }, [fetchVolumeMeta]);

  const fetchStats = useCallback(async () => {
    const res = await fetch("/api/admin/stats", { cache: "no-store" });
    if (res.ok) {
      setStats(await res.json());
    }
  }, []);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "10",
        status: statusFilter,
        category: categoryFilter,
        mode: modeFilter,
        search,
      });
      const res = await fetch(`/api/admin/registrations?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setRows(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, modeFilter, search]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRows();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchRows]);

  const openDetail = (row: RegistrationRow) => {
    setSelected(row);
    setEditingAbstract(false);
    setRemark(row.payment?.adminRemark || "");
    setCopiedTx(false);
  };

  const handleCopyTxId = async (txId: string) => {
    try {
      await navigator.clipboard.writeText(txId);
      setCopiedTx(true);
      showToast("Transaction ID copied to clipboard", "success");
      setTimeout(() => setCopiedTx(false), 2000);
    } catch {
      showToast("Unable to copy automatically. Select and copy manually.", "error");
    }
  };

  const handleReview = async (action: "APPROVED" | "REJECTED") => {
    if (!selected) return;
    if (action === "REJECTED" && remark.trim().length < 3) {
      showToast("Please enter a rejection remark before rejecting.", "error");
      return;
    }

    setReviewing(true);
    try {
      const res = await fetch(`/api/admin/registrations/${selected.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, adminRemark: remark }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to submit review", "error");
        return;
      }

      showToast(data.message || `Registration ${action.toLowerCase()}.`, "success");
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              registrationCode: data.registrationCode ?? prev.registrationCode,
              payment: data.payment,
            }
          : null
      );
      await Promise.all([fetchStats(), fetchRows()]);
    } catch {
      showToast("Network error while saving review.", "error");
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: "Total Users",
            value: stats?.totalUsers ?? "—",
            sub: stats ? `${stats.verifiedUsers} verified` : "",
            tone: "bg-white border-ice-border text-navy",
          },
          {
            label: "Abstracts",
            value: stats?.totalAbstracts ?? "—",
            sub: "Submitted",
            tone: "bg-white border-ice-border text-teal",
          },
          {
            label: "Pending Review",
            value: stats?.pendingVerifications ?? "—",
            sub: "Awaiting action",
            tone: "bg-amber-50 border-gold text-amber-900",
          },
          {
            label: "Approved",
            value: stats?.approved ?? "—",
            sub: "Confirmed",
            tone: "bg-emerald-50 border-emerald-300 text-emerald-900",
          },
          {
            label: "Rejected",
            value: stats?.rejected ?? "—",
            sub: "Needs correction",
            tone: "bg-red-50 border-red-300 text-red-900",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl border p-5 shadow-soft ${card.tone}`}
          >
            <div className="text-xs font-heading font-bold uppercase tracking-wider opacity-75">
              {card.label}
            </div>
            <div className="text-3xl font-heading font-extrabold mt-1">{card.value}</div>
            {card.sub && <div className="text-xs opacity-75 mt-1">{card.sub}</div>}
          </div>
        ))}
      </div>

      {/* Category Totals & Export Actions */}
      <div className="bg-white rounded-3xl p-6 border border-ice-border shadow-soft flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-heading font-bold uppercase tracking-wider text-teal">
            <Users className="w-4 h-4" /> Totals by Category
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <span
                key={key}
                className="inline-flex items-center gap-2 rounded-full bg-ice px-3.5 py-1.5 text-xs font-semibold text-navy"
              >
                <span>{label}:</span>
                <strong className="text-teal font-heading">
                  {stats?.byCategory?.[key] ?? 0}
                </strong>
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 shrink-0">
          <a
            href="/api/admin/export?format=csv"
            className="btn-touch h-11 whitespace-nowrap rounded-full bg-ice border border-ice-border px-3.5 sm:px-4 text-xs text-navy hover:bg-ice-border/50"
          >
            <Download className="w-3.5 h-3.5 text-teal shrink-0" />
            Export CSV
          </a>
          <a
            href="/api/admin/export?format=xlsx"
            className="btn-touch h-11 whitespace-nowrap rounded-full bg-navy text-white px-3.5 sm:px-4 text-xs hover:bg-navy-light"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>Export <span className="hidden sm:inline">Excel (</span>.xlsx<span className="hidden sm:inline">)</span></span>
          </a>
          <a
            href="/api/admin/abstracts/download?format=txt&status=ALL"
            className="btn-touch col-span-2 sm:col-span-1 h-11 whitespace-nowrap rounded-full border border-navy/20 px-3.5 sm:px-4 text-xs text-navy hover:bg-ice"
          >
            Abstracts (.txt)
          </a>
        </div>
      </div>

      {/* Typeset Abstract Volume PDF Export Panel */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-ice-border shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-heading font-extrabold text-navy text-sm sm:text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal shrink-0" />
              Typeset Abstract Volume Export (PDF)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              US Letter book-serif layout matching the official sample (Domitian Palatino-series font, GEOCON header, rules &amp; continuous page numbers).
            </p>
          </div>
          {volMeta !== null && (
            <span className="self-start sm:self-auto rounded-full bg-ice text-navy border border-ice-border px-3 py-1 text-xs font-heading font-bold">
              {volMeta.total} {volMeta.total === 1 ? "abstract" : "abstracts"} selected
              {volMeta.parts > 1 ? ` · Split into ${volMeta.parts} parts (${volMeta.partSize}/part)` : ""}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
              Registration Status
            </label>
            <select
              value={volStatus}
              onChange={(e) => setVolStatus(e.target.value as "APPROVED" | "ALL")}
              className="input-touch bg-white text-xs sm:text-sm"
            >
              <option value="APPROVED">Approved Only (Default)</option>
              <option value="ALL">All Submitted Abstracts</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
              Presentation Mode
            </label>
            <select
              value={volMode}
              onChange={(e) => setVolMode(e.target.value as "ALL" | "ORAL" | "POSTER")}
              className="input-touch bg-white text-xs sm:text-sm"
            >
              <option value="ALL">Oral &amp; Poster (Both)</option>
              <option value="ORAL">Oral Only</option>
              <option value="POSTER">Poster Only</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-heading font-bold uppercase text-navy mb-1">
              Sort Order
            </label>
            <select
              value={volSort}
              onChange={(e) =>
                setVolSort(e.target.value as "regId" | "title" | "correspondingAuthor")
              }
              className="input-touch bg-white text-xs sm:text-sm"
            >
              <option value="regId">Registration ID (Default)</option>
              <option value="title">Alphabetical by Title</option>
              <option value="correspondingAuthor">By Corresponding Author</option>
            </select>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            {volMeta && volMeta.parts > 1 ? (
              Array.from({ length: volMeta.parts }).map((_, idx) => {
                const part = idx + 1;
                const qs = new URLSearchParams({
                  format: "pdf",
                  status: volStatus,
                  mode: volMode,
                  sort: volSort,
                  part: String(part),
                });
                const key = `vol-part-${part}`;
                return (
                  <button
                    key={part}
                    type="button"
                    disabled={downloadingPdfKey !== null}
                    onClick={() =>
                      handleDownloadPdf(
                        `/api/admin/abstracts/download?${qs.toString()}`,
                        `GEOCON-2026_Abstract_Volume_Part-${part}.pdf`,
                        key
                      )
                    }
                    className="btn-touch h-11 whitespace-nowrap flex-1 rounded-full bg-gold text-navy px-4 text-xs hover:bg-gold-light disabled:opacity-60"
                  >
                    {downloadingPdfKey === key ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" />
                    )}
                    Part {part}/{volMeta.parts}
                  </button>
                );
              })
            ) : (
              <button
                type="button"
                disabled={downloadingPdfKey !== null}
                onClick={() => {
                  const qs = new URLSearchParams({
                    format: "pdf",
                    status: volStatus,
                    mode: volMode,
                    sort: volSort,
                  });
                  handleDownloadPdf(
                    `/api/admin/abstracts/download?${qs.toString()}`,
                    "GEOCON-2026_Abstract_Volume.pdf",
                    "vol-single"
                  );
                }}
                className={`btn-touch col-span-2 h-11 whitespace-nowrap w-full rounded-full bg-gold text-navy px-4 text-xs hover:bg-gold-light disabled:opacity-60 ${
                  volMeta?.total === 0 ? "opacity-75" : ""
                }`}
              >
                {downloadingPdfKey === "vol-single" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                {downloadingPdfKey === "vol-single"
                  ? "Generating PDF..."
                  : "Download Volume PDF"}
              </button>
            )}
          </div>
        </div>
        {volMeta?.total === 0 && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
            No abstracts match <strong>{volStatus === "APPROVED" ? "Approved Only" : volStatus}</strong>{" "}
            {volMode !== "ALL" ? `(${volMode}) ` : ""}yet. Switch <strong>Registration Status</strong> to{" "}
            <strong>All Submitted Abstracts</strong> to export pending submissions.
          </p>
        )}
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-ice-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, Transaction ID, title..."
              className="w-full rounded-xl border border-ice-border pl-9 pr-3 py-2 text-sm focus:border-teal focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="PAYMENT_SUBMITTED">Payment Details Submitted</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="PAYMENT_PENDING">Abstract Submitted / Payment Pending</option>
            <option value="NOT_SUBMITTED">Not Submitted</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ALL">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
          >
            <option value="ALL">Oral &amp; Poster (All Modes)</option>
            <option value="ORAL">Oral Only</option>
            <option value="POSTER">Poster Only</option>
          </select>
        </div>

        {/* Mobile Card List (< md) */}
        <div className="md:hidden divide-y divide-ice-border">
          {loading ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
              Loading registrations...
            </div>
          ) : rows.length === 0 ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              No registrations match the current filters.
            </div>
          ) : (
            rows.map((row) => {
              const stage = deriveRegistrationStage(
                Boolean(row.abstract),
                row.payment?.status
              );
              const amountMismatch =
                Boolean(row.payment) && row.payment?.amount !== row.expectedFee;

              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openDetail(row)}
                  className="w-full text-left p-4 space-y-2.5 hover:bg-ice-soft/70 active:bg-ice transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-heading font-bold text-navy text-sm truncate">
                        {row.name}
                      </div>
                      <div className="text-xs text-slate-500 wrap-anywhere">{row.email}</div>
                    </div>
                    <StatusBadge stage={stage} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-teal">
                      {CATEGORY_LABELS[row.category] || row.category}
                    </span>
                    {row.payment ? (
                      <span className="font-mono font-semibold text-navy">
                        INR {row.payment.amount}/- · {row.payment.transactionId}
                      </span>
                    ) : (
                      <span className="text-slate-400">Due INR {row.expectedFee}/-</span>
                    )}
                  </div>

                  {amountMismatch && (
                    <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      Fee Mismatch (Due {row.expectedFee})
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ice-soft border-b border-ice-border text-[11px] font-heading font-bold uppercase tracking-wider text-navy">
              <tr>
                <th className="px-5 py-3.5">Participant</th>
                <th className="px-5 py-3.5">Category &amp; Affiliation</th>
                <th className="px-5 py-3.5">Abstract</th>
                <th className="px-5 py-3.5">Fee / Transaction ID</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
                    Loading registrations...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No registrations match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const stage = deriveRegistrationStage(
                    Boolean(row.abstract),
                    row.payment?.status
                  );
                  const amountMismatch =
                    Boolean(row.payment) && row.payment?.amount !== row.expectedFee;

                  return (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row)}
                      className="hover:bg-ice-soft/70 cursor-pointer transition"
                    >
                      <td className="px-5 py-4">
                        <div className="font-heading font-bold text-navy">{row.name}</div>
                        <div className="text-xs text-slate-500">{row.email}</div>
                        {row.registrationCode && (
                          <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                            ID: {row.registrationCode}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-teal text-xs">
                          {CATEGORY_LABELS[row.category] || row.category}
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-1">
                          {row.institution}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {row.abstract ? (
                          <div>
                            <span className="inline-block rounded-full bg-navy/10 text-navy px-2 py-0.5 text-[10px] font-heading font-bold uppercase">
                              {row.abstract.mode}
                            </span>
                            <div className="text-xs text-slate-700 font-medium mt-1 line-clamp-1 max-w-[220px]">
                              {row.abstract.title}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not submitted</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {row.payment ? (
                          <div className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <strong className="text-navy">INR {row.payment.amount}/-</strong>
                              {amountMismatch && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[10px] font-bold">
                                  <AlertTriangle className="w-3 h-3" />
                                  Due {row.expectedFee}
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 font-mono">
                              {row.payment.transactionId}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Pending (Due INR {row.expectedFee}/-)
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge stage={stage} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(row);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-ice hover:bg-navy hover:text-white text-navy px-3.5 py-1.5 text-xs font-heading font-bold transition"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-4 border-t border-ice-border flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-ice-border px-3 py-1.5 font-semibold disabled:opacity-40 hover:bg-ice"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-ice-border px-3 py-1.5 font-semibold disabled:opacity-40 hover:bg-ice"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Participant Detail + Payment Verification Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Registration Review — ${selected.name}` : "Review"}
        maxWidthClass="max-w-4xl"
      >
        {selected && (
          <div className="space-y-6">
            {/* Profile Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-ice-soft rounded-2xl p-4 border border-ice-border">
              <div>
                <div className="font-bold uppercase text-slate-400">Participant</div>
                <div className="font-bold text-navy text-sm mt-0.5">{selected.name}</div>
                <div className="text-slate-600">{selected.email}</div>
                <div className="text-slate-600">{selected.phone}</div>
              </div>
              <div>
                <div className="font-bold uppercase text-slate-400">Affiliation &amp; Category</div>
                <div className="font-bold text-teal mt-0.5">
                  {CATEGORY_LABELS[selected.category] || selected.category}
                </div>
                <div className="text-slate-700">{selected.institution}</div>
                <div className="text-slate-500">{selected.cityCountry || "India"}</div>
              </div>
              <div>
                <div className="font-bold uppercase text-slate-400">Verification &amp; ID</div>
                <div className="mt-1">
                  <StatusBadge
                    stage={deriveRegistrationStage(
                      Boolean(selected.abstract),
                      selected.payment?.status
                    )}
                  />
                </div>
                {selected.registrationCode && (
                  <div className="font-mono font-bold text-navy mt-1.5">
                    {selected.registrationCode}
                  </div>
                )}
              </div>
            </div>

            {/* Abstract Block */}
            <div className="bg-white rounded-2xl border border-ice-border p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-heading font-extrabold text-navy text-sm uppercase tracking-wider">
                    Submitted Abstract
                  </h4>
                  {selected.abstract?.editedByAdminAt && (
                    <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 text-[10px] font-heading font-bold uppercase">
                      Edited by Secretariat
                    </span>
                  )}
                </div>
                {selected.abstract && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-bold text-teal">
                      {selected.abstract.mode} &middot; {selected.abstract.wordCount} words
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingAbstract((v) => !v)}
                      className="btn-touch h-9 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-ice-border bg-ice hover:bg-navy hover:text-white text-navy px-3.5 text-xs font-heading font-bold transition"
                    >
                      <Pencil className="w-3.5 h-3.5 shrink-0" />
                      {editingAbstract ? "Close Editor" : "Edit Abstract"}
                    </button>
                    <button
                      type="button"
                      disabled={downloadingPdfKey !== null}
                      onClick={() =>
                        handleDownloadPdf(
                          `/api/admin/abstracts/download?format=pdf&userId=${encodeURIComponent(selected.id)}`,
                          `${selected.registrationCode || "GEOCON-2026"}_Abstract.pdf`,
                          `modal-${selected.id}`
                        )
                      }
                      className="btn-touch h-9 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-gold text-navy px-3.5 text-xs font-heading font-bold hover:bg-gold-light transition disabled:opacity-60"
                    >
                      {downloadingPdfKey === `modal-${selected.id}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Download className="w-3.5 h-3.5 shrink-0" />
                      )}
                      Download PDF
                    </button>
                  </div>
                )}
              </div>
              {selected.abstract ? (
                editingAbstract ? (
                  <div className="pt-2 border-t border-ice-border">
                    <StructuredAbstractForm
                      formMode="admin"
                      targetUserId={selected.id}
                      profile={{
                        userId: selected.id,
                        name: selected.name,
                        email: selected.email,
                        institution: selected.institution,
                        cityCountry: selected.cityCountry,
                      }}
                      abstract={selected.abstract}
                      submitUrl={`/api/admin/registrations/${encodeURIComponent(selected.id)}/abstract`}
                      submitMethod="PATCH"
                      onCancel={() => setEditingAbstract(false)}
                      onSaved={async () => {
                        setEditingAbstract(false);
                        const detailRes = await fetch(
                          `/api/admin/registrations/${encodeURIComponent(selected.id)}`,
                          { cache: "no-store" }
                        );
                        if (detailRes.ok) {
                          const d = await detailRes.json();
                          if (d.user) {
                            setSelected((prev) =>
                              prev ? { ...prev, abstract: d.user.abstract } : prev
                            );
                          }
                        }
                        await fetchRows();
                      }}
                    />
                  </div>
                ) : (
                  <div className="space-y-2 text-sm">
                  <div className="font-heading font-bold text-navy text-base">
                    {selected.abstract.title}
                  </div>
                  <div className="text-xs text-slate-700">
                    <strong>Authors:</strong>{" "}
                    {formatAuthorsWithSuperscripts(
                      selected.abstract.authors,
                      selected.abstract.legacyAuthorsText
                    )}
                  </div>
                  {formatAffiliationsLines(selected.abstract.affiliations).length > 0 && (
                    <div className="text-xs text-slate-600 space-y-0.5">
                      <strong>Affiliations:</strong>
                      {formatAffiliationsLines(selected.abstract.affiliations).map((line) => (
                        <div key={line} className="pl-2">
                          {line}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 wrap-anywhere">
                    <strong>Corresponding Author Email:</strong> {selected.abstract.correspondingEmail}
                  </div>
                  {selected.abstract.keywords?.length > 0 && (
                    <div className="text-xs text-slate-600">
                      <strong>Keywords:</strong> {selected.abstract.keywords.join(", ")}
                    </div>
                  )}
                  <div className="mt-2 bg-ice-soft rounded-xl p-4 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                    {selected.abstract.body}
                  </div>
                </div>
                )
              ) : (
                <p className="text-xs text-slate-500">No abstract submitted yet.</p>
              )}
            </div>

            {/* Payment Verification Details + Copy Tx ID + Approve/Reject */}
            <div className="bg-white rounded-2xl border border-ice-border p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-heading font-extrabold text-navy text-sm uppercase tracking-wider">
                  Payment Verification Details
                </h4>
                {selected.payment && selected.payment.amount !== selected.expectedFee && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-400 px-3 py-1 text-xs font-heading font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    Amount Mismatch: Paid INR {selected.payment.amount}/- vs Fee Due INR{" "}
                    {selected.expectedFee}/-
                  </span>
                )}
              </div>

              {selected.payment ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-ice rounded-2xl p-4 border border-ice-border">
                    <div>
                      <div className="text-slate-500 uppercase font-bold text-[10px]">
                        Fee Due
                      </div>
                      <div className="font-heading font-extrabold text-navy text-sm mt-0.5">
                        INR {selected.expectedFee}/-
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 uppercase font-bold text-[10px]">
                        Amount Paid
                      </div>
                      <div
                        className={`font-heading font-extrabold text-sm mt-0.5 ${
                          selected.payment.amount !== selected.expectedFee
                            ? "text-amber-700"
                            : "text-emerald-700"
                        }`}
                      >
                        INR {selected.payment.amount}/-
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 uppercase font-bold text-[10px]">
                        Payment Date
                      </div>
                      <div className="font-bold text-navy text-sm mt-0.5">
                        {selected.payment.paidDate.slice(0, 10)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500 uppercase font-bold text-[10px]">
                        Transaction / UTR ID
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono font-bold text-navy text-sm break-all">
                          {selected.payment.transactionId}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => handleCopyTxId(selected.payment!.transactionId)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ice border border-ice-border hover:bg-navy hover:text-white text-navy px-4 py-2 text-xs font-heading font-bold transition"
                    >
                      {copiedTx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied Transaction ID
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-teal" />
                          Copy Transaction ID
                        </>
                      )}
                    </button>
                  </div>

                  {/* Admin Remark & Decision Buttons */}
                  <div className="space-y-3 pt-2 border-t border-ice-border">
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
                      Admin Remark (required when rejecting; optional note when approving)
                    </label>
                    <textarea
                      rows={2}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="e.g. UTR verified against bank statement / Transaction ID not found..."
                      className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
                    />

                    <div className="sticky bottom-0 z-10 bg-white/95 backdrop-blur-sm pt-3 pb-1 border-t border-ice-border grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReview("APPROVED")}
                        className="btn-touch rounded-full bg-emerald-600 text-white px-4 sm:px-6 py-2.5 text-sm hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {reviewing ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span className="sm:hidden">Approve</span>
                        <span className="hidden sm:inline">Approve Registration</span>
                      </button>
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReview("REJECTED")}
                        className="btn-touch rounded-full bg-red-600 text-white px-4 sm:px-6 py-2.5 text-sm hover:bg-red-700 disabled:opacity-60"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span className="sm:hidden">Reject</span>
                        <span className="hidden sm:inline">Reject Payment</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Participant has not submitted payment details yet. Fee due: INR{" "}
                  {selected.expectedFee}/-.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
