"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Lock,
  Mail,
  Pencil,
  RotateCcw,
  Save,
  Search,
  StickyNote,
  Trash2,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";
import { StepUpModal } from "@/components/admin/StepUpModal";
import {
  StructuredAbstractForm,
  type AbstractRecordInput,
} from "@/components/dashboard/StructuredAbstractForm";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge, deriveRegistrationStage } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import {
  CATEGORY_LABELS,
  PARTICIPATION_TYPE_META,
  type ParticipationTypeValue,
} from "@/config/site";
import {
  formatAffiliationsLines,
  formatAuthorsWithSuperscripts,
} from "@/lib/abstract-format";
import { apiFetch } from "@/lib/fetch-client";

interface StatsData {
  totalUsers: number;
  verifiedUsers: number;
  disabledUsers: number;
  softDeletedUsers: number;
  totalAbstracts: number;
  byParticipationType: {
    ABSTRACT: number;
    DELEGATE: number;
    UNDECIDED: number;
  };
  approvedByType: {
    ABSTRACT: number;
    DELEGATE: number;
  };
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
  participationType: ParticipationTypeValue | null;
  adminNote: string | null;
  feeDue: number | null;
  expectedFee: number;
  currentCategoryFee: number;
  amountMismatch: boolean;
  isVerified: boolean;
  disabledAt: string | null;
  deletedAt: string | null;
  lockedAt: string | null;
  lastLoginAt: string | null;
  registrationCode: string | null;
  receivedEmailSentAt: string | null;
  latestInvitation?: {
    sentAt: string;
    toEmail: string;
    segment: string;
  } | null;
  createdAt: string;
  abstract: (AbstractRecordInput & {
    id: string;
    submittedAt: string;
    wordCount: number;
  }) | null;
  payment: {
    id: string;
    amount: number;
    transactionId: string;
    paidDate: string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    adminRemark: string | null;
    reviewedAt: string | null;
    reviewedBy: string | null;
  } | null;
}

export function RegistrationsClient() {
  const { showToast } = useToast();

  const [stats, setStats] = useState<StatsData | null>(null);
  const [rows, setRows] = useState<RegistrationRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Table Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [pathFilter, setPathFilter] = useState("ALL");
  const [invitationFilter, setInvitationFilter] = useState("ALL");
  const [deletedView, setDeletedView] = useState<"ACTIVE" | "ONLY_DELETED">("ACTIVE");

  // Single-recipient Invitation Resend confirmation modal
  const [resendInvOpen, setResendInvOpen] = useState(false);
  const [resendInvNote, setResendInvNote] = useState("");
  const [resendingInv, setResendingInv] = useState(false);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionModal, setBulkActionModal] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [bulkRemark, setBulkRemark] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  // Volume Export Controls
  const [volStatus, setVolStatus] = useState<"APPROVED" | "ALL">("APPROVED");
  const [volMode, setVolMode] = useState<"ALL" | "ORAL" | "POSTER">("ALL");
  const [volSort, setVolSort] = useState<"regId" | "title" | "correspondingAuthor">("regId");
  const [volMeta, setVolMeta] = useState<{
    total: number;
    partSize: number;
    parts: number;
  } | null>(null);
  const [downloadingPdfKey, setDownloadingPdfKey] = useState<string | null>(null);

  // Inspection Modal
  const [selected, setSelected] = useState<RegistrationRow | null>(null);
  const [editingAbstract, setEditingAbstract] = useState(false);
  const [editingRecord, setEditingRecord] = useState(false);
  const [remark, setRemark] = useState("");
  const [copiedTx, setCopiedTx] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Edit Record Form State
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editInstitution, setEditInstitution] = useState("");
  const [editCategory, setEditCategory] = useState("FACULTY_SCIENTIST");
  const [editCityCountry, setEditCityCountry] = useState("");
  const [editPath, setEditPath] = useState<ParticipationTypeValue | "">("");
  const [editNote, setEditNote] = useState("");
  const [includePaymentEdit, setIncludePaymentEdit] = useState(false);
  const [editTxId, setEditTxId] = useState("");
  const [editPaidDate, setEditPaidDate] = useState("");
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editPayStatus, setEditPayStatus] = useState<"PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [editPayRemark, setEditPayRemark] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);

  // Step-Up Auth
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpLabel, setStepUpLabel] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const handleDownloadPdf = async (url: string, fallbackName: string, key: string) => {
    setDownloadingPdfKey(key);
    try {
      const res = await fetch(url, { cache: "no-store", credentials: "include" });
      if (!res.ok) {
        let msg = "Unable to generate PDF.";
        try {
          const j = await res.json();
          if (j?.error) msg = j.error;
        } catch {
          // ignore non-json
        }
        showToast(msg, "error");
        return;
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fallbackName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      showToast("PDF downloaded successfully.", "success");
    } catch {
      showToast("Network error while generating PDF.", "error");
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
      // ignore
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
        participationType: pathFilter,
        invitationStatus: invitationFilter,
        onlyDeleted: deletedView === "ONLY_DELETED" ? "1" : "0",
        search,
      });
      const res = await fetch(`/api/admin/registrations?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setRows(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, modeFilter, pathFilter, invitationFilter, deletedView, search]);

  const handleResendSingleInvitation = async () => {
    if (!selected) return;
    setResendingInv(true);
    try {
      const res = await apiFetch("/api/admin/invitations/resend-single", {
        method: "POST",
        body: JSON.stringify({
          userId: selected.id,
          customNote: resendInvNote,
          confirm: true,
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Send Conference Invitation to ${selected.email}`);
        setPendingRetry(() => async () => {
          await handleResendSingleInvitation();
        });
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Unable to send invitation.", "error");
        return;
      }
      showToast(json.message || "Invitation sent.", "success");
      setResendInvOpen(false);
      setResendInvNote("");
      await Promise.all([reloadSelected(selected.id), fetchRows()]);
    } catch {
      showToast("Network error while sending invitation.", "error");
    } finally {
      setResendingInv(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRows();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchRows]);

  const syncEditFormFromRow = (row: RegistrationRow) => {
    setEditName(row.name);
    setEditPhone(row.phone);
    setEditInstitution(row.institution);
    setEditCategory(row.category);
    setEditCityCountry(row.cityCountry || "");
    setEditPath(row.participationType || "");
    setEditNote(row.adminNote || "");
    if (row.payment) {
      setIncludePaymentEdit(true);
      setEditTxId(row.payment.transactionId);
      setEditPaidDate(row.payment.paidDate.slice(0, 10));
      setEditAmount(row.payment.amount);
      setEditPayStatus(row.payment.status);
      setEditPayRemark(row.payment.adminRemark || "");
    } else {
      setIncludePaymentEdit(false);
      setEditTxId("");
      setEditPaidDate(new Date().toISOString().slice(0, 10));
      setEditAmount(row.expectedFee);
      setEditPayStatus("PENDING");
      setEditPayRemark("");
    }
  };

  const openDetail = (row: RegistrationRow) => {
    setSelected(row);
    setEditingAbstract(false);
    setEditingRecord(false);
    setRemark(row.payment?.adminRemark || "");
    setCopiedTx(false);
    syncEditFormFromRow(row);
  };

  const reloadSelected = async (userId: string) => {
    const detailRes = await fetch(`/api/admin/registrations/${encodeURIComponent(userId)}`, {
      cache: "no-store",
    });
    if (detailRes.ok) {
      const d = await detailRes.json();
      if (d.user) {
        const merged: RegistrationRow = {
          ...d.user,
          expectedFee: d.expectedFee,
          currentCategoryFee: d.currentCategoryFee,
          amountMismatch: d.amountMismatch,
        };
        setSelected(merged);
        syncEditFormFromRow(merged);
      }
    }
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

  const handleReview = async (action: "APPROVED" | "REJECTED" | "PENDING") => {
    if (!selected) return;
    if (action === "REJECTED" && remark.trim().length < 3) {
      showToast("Please enter a rejection remark before rejecting.", "error");
      return;
    }

    setReviewing(true);
    try {
      const res = await apiFetch(
        `/api/admin/registrations/${encodeURIComponent(selected.id)}/review`,
        {
          method: "POST",
          body: JSON.stringify({ action, adminRemark: remark }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to submit review", "error");
        return;
      }

      showToast(data.message || `Registration updated to ${action}.`, "success");
      await Promise.all([reloadSelected(selected.id), fetchStats(), fetchRows()]);
    } catch {
      showToast("Network error while saving review.", "error");
    } finally {
      setReviewing(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingRecord(true);
    try {
      const payload: Record<string, unknown> = {
        name: editName,
        phone: editPhone,
        institution: editInstitution,
        category: editCategory,
        cityCountry: editCityCountry,
        participationType: editPath || null,
        adminNote: editNote.trim() || null,
      };
      if (includePaymentEdit) {
        payload.payment = {
          transactionId: editTxId,
          paidDate: editPaidDate,
          amount: editAmount,
          status: editPayStatus,
          adminRemark: editPayRemark.trim() || null,
        };
      }

      const res = await apiFetch(
        `/api/admin/registrations/${encodeURIComponent(selected.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Unable to save registration record", "error");
        return;
      }
      showToast("Registration record updated.", "success");
      setEditingRecord(false);
      await Promise.all([reloadSelected(selected.id), fetchStats(), fetchRows()]);
    } catch {
      showToast("Network error while saving record.", "error");
    } finally {
      setSavingRecord(false);
    }
  };

  const handleRowAction = async (
    action: "UNLOCK" | "RELOCK" | "RESEND_DECISION_EMAIL" | "SOFT_DELETE" | "RESTORE",
    label: string
  ) => {
    if (!selected) return;
    setActionBusy(true);
    try {
      const res = await apiFetch(
        `/api/admin/registrations/${encodeURIComponent(selected.id)}`,
        {
          method: "POST",
          body: JSON.stringify({ action }),
        }
      );
      const data = await res.json();
      if (res.status === 403 && data.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(label);
        setPendingRetry(() => () => handleRowAction(action, label));
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(data.error || "Action failed", "error");
        return;
      }
      showToast(data.message || "Action completed.", "success");
      if (action === "SOFT_DELETE") {
        setSelected(null);
      } else {
        await reloadSelected(selected.id);
      }
      await Promise.all([fetchStats(), fetchRows()]);
    } catch {
      showToast("Network error performing action.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const runBulkReview = async () => {
    if (!bulkActionModal || selectedIds.length === 0) return;
    if (bulkActionModal === "REJECTED" && bulkRemark.trim().length < 3) {
      showToast("Please provide a rejection remark.", "error");
      return;
    }
    setBulkBusy(true);
    try {
      const res = await apiFetch("/api/admin/registrations/bulk", {
        method: "POST",
        body: JSON.stringify({
          userIds: selectedIds,
          action: bulkActionModal,
          adminRemark: bulkRemark,
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Bulk ${bulkActionModal.toLowerCase()} ${selectedIds.length} registrations`);
        setPendingRetry(() => runBulkReview);
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(data.error || "Bulk action failed", "error");
        return;
      }
      showToast(data.message || "Bulk review completed.", "success");
      setBulkActionModal(null);
      setBulkRemark("");
      setSelectedIds([]);
      await Promise.all([fetchStats(), fetchRows()]);
    } catch {
      showToast("Network error during bulk review.", "error");
    } finally {
      setBulkBusy(false);
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allPageSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));
  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(rows.map((r) => r.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...rows.map((r) => r.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const buildExportUrl = (format: "csv" | "xlsx") => {
    const qs = new URLSearchParams({
      format,
      status: statusFilter,
      category: categoryFilter,
      mode: modeFilter,
      participationType: pathFilter,
      ...(selectedIds.length > 0 ? { ids: selectedIds.join(",") } : {}),
    });
    return `/api/admin/export?${qs.toString()}`;
  };

  return (
    <div className="space-y-8">
      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          {
            label: "Active Participants",
            value: stats?.totalUsers ?? "—",
            sub: stats ? `${stats.verifiedUsers} verified · ${stats.softDeletedUsers} deleted` : "",
            tone: "bg-white border-ice-border text-navy",
          },
          {
            label: "Abstract Path",
            value: stats?.byParticipationType?.ABSTRACT ?? "—",
            sub: stats ? `${stats.totalAbstracts} abstracts submitted` : "",
            tone: "bg-white border-ice-border text-teal",
          },
          {
            label: "Delegate (No Abstract)",
            value: stats?.byParticipationType?.DELEGATE ?? "—",
            sub: stats ? `${stats.approvedByType.DELEGATE} approved` : "",
            tone: "bg-sky-50/70 border-sky-200 text-navy",
          },
          {
            label: "Pending Review",
            value: stats?.pendingVerifications ?? "—",
            sub: "Abstract + Delegate queue",
            tone: "bg-amber-50 border-gold text-amber-900",
          },
          {
            label: "Approved",
            value: stats?.approved ?? "—",
            sub: stats ? `${stats.approvedByType.ABSTRACT} Abs · ${stats.approvedByType.DELEGATE} Del` : "",
            tone: "bg-emerald-50 border-emerald-300 text-emerald-900",
          },
          {
            label: "Rejected",
            value: stats?.rejected ?? "—",
            sub: "Needs resubmission",
            tone: "bg-red-50 border-red-300 text-red-900",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-2xl border p-4 sm:p-5 shadow-soft ${card.tone}`}
          >
            <div className="text-[11px] font-heading font-bold uppercase tracking-wider opacity-75">
              {card.label}
            </div>
            <div className="text-2xl sm:text-3xl font-heading font-extrabold mt-1">
              {card.value}
            </div>
            {card.sub && <div className="text-[11px] opacity-80 mt-1">{card.sub}</div>}
          </div>
        ))}
      </div>

      {/* Category Totals & Filtered Export Actions */}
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
            href={buildExportUrl("csv")}
            className="btn-touch h-11 whitespace-nowrap rounded-full bg-ice border border-ice-border px-3.5 sm:px-4 text-xs text-navy hover:bg-ice-border/50"
          >
            <Download className="w-3.5 h-3.5 text-teal shrink-0" />
            {selectedIds.length > 0 ? `Export ${selectedIds.length} CSV` : "Export CSV"}
          </a>
          <a
            href={buildExportUrl("xlsx")}
            className="btn-touch h-11 whitespace-nowrap rounded-full bg-navy text-white px-3.5 sm:px-4 text-xs hover:bg-navy-light"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>
              {selectedIds.length > 0
                ? `Export ${selectedIds.length} (.xlsx)`
                : "Export Excel (.xlsx)"}
            </span>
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
              Includes abstract submissions only (Oral &amp; Poster). Delegate-only registrants are automatically excluded from the abstracts volume.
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
                disabled={downloadingPdfKey !== null || volMeta?.total === 0}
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
                className="btn-touch col-span-2 h-11 whitespace-nowrap w-full rounded-full bg-gold text-navy px-4 text-xs hover:bg-gold-light disabled:opacity-60"
              >
                {downloadingPdfKey === "vol-single" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Download className="w-3.5 h-3.5 shrink-0" />
                )}
                {downloadingPdfKey === "vol-single"
                  ? "Generating PDF..."
                  : volMeta?.total === 0
                    ? "No Matching Abstracts"
                    : "Download Volume PDF"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filters, Search & Bulk Actions */}
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="p-5 border-b border-ice-border space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email, TX ID, reg ID, title..."
                className="w-full rounded-xl border border-ice-border pl-9 pr-3 py-2 text-sm focus:border-teal focus:outline-none"
              />
            </div>

            <select
              value={pathFilter}
              onChange={(e) => {
                setPathFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
            >
              <option value="ALL">All Participation Paths</option>
              <option value="ABSTRACT">With Abstract</option>
              <option value="DELEGATE">Delegate (No Abstract)</option>
              <option value="UNDECIDED">Path Not Chosen</option>
            </select>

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
              <option value="PAYMENT_PENDING">Abstract / Payment Pending</option>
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
              <option value="ALL">All Modes</option>
              <option value="ORAL">Oral Only</option>
              <option value="POSTER">Poster Only</option>
            </select>

            <select
              value={invitationFilter}
              onChange={(e) => {
                setInvitationFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-ice-border px-3 py-2 text-sm bg-white focus:border-teal focus:outline-none"
            >
              <option value="ALL">Invitation: All</option>
              <option value="SENT">Invitation: Sent</option>
              <option value="NOT_SENT">Invitation: Not Sent</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeletedView("ACTIVE");
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 font-heading font-bold ${
                  deletedView === "ACTIVE"
                    ? "bg-navy text-white"
                    : "bg-ice text-navy hover:bg-ice-border/50"
                }`}
              >
                Active Registrations
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeletedView("ONLY_DELETED");
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 font-heading font-bold ${
                  deletedView === "ONLY_DELETED"
                    ? "bg-red-600 text-white"
                    : "bg-ice text-slate-600 hover:bg-ice-border/50"
                }`}
              >
                Soft-Deleted ({stats?.softDeletedUsers ?? 0})
              </button>
            </div>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 bg-ice-soft border border-teal/40 rounded-full px-3.5 py-1.5">
                <span className="font-heading font-bold text-navy">
                  {selectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBulkRemark("");
                    setBulkActionModal("APPROVED");
                  }}
                  className="rounded-full bg-emerald-600 text-white px-3 py-1 font-bold hover:bg-emerald-700"
                >
                  Bulk Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkRemark("");
                    setBulkActionModal("REJECTED");
                  }}
                  className="rounded-full bg-red-600 text-white px-3 py-1 font-bold hover:bg-red-700"
                >
                  Bulk Reject
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-slate-600 hover:text-navy font-semibold px-2"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-ice-border">
          {loading ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
              Loading registrations...
            </div>
          ) : rows.length === 0 ? (
            <div className="px-4 py-10 text-center text-slate-500 text-sm">
              No registrations match current filters.
            </div>
          ) : (
            rows.map((row) => {
              const stage = deriveRegistrationStage(
                Boolean(row.abstract),
                row.payment?.status,
                row.participationType
              );
              return (
                <div key={row.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-start gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleSelectRow(row.id)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-teal"
                      />
                      <span className="min-w-0">
                        <div className="font-heading font-bold text-navy text-sm truncate">
                          {row.name}
                        </div>
                        <div className="text-xs text-slate-500 wrap-anywhere">{row.email}</div>
                      </span>
                    </label>
                    <StatusBadge stage={stage} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pl-6">
                    <span className="rounded-full bg-ice px-2 py-0.5 font-semibold text-navy">
                      {row.participationType === "DELEGATE"
                        ? "Delegate (No Abstract)"
                        : row.abstract
                          ? `Abstract (${row.abstract.mode})`
                          : "Undecided"}
                    </span>
                    {row.payment ? (
                      <span className="font-mono font-semibold text-navy">
                        INR {row.payment.amount} · {row.payment.transactionId}
                      </span>
                    ) : (
                      <span className="text-slate-400">Due INR {row.expectedFee}</span>
                    )}
                  </div>

                  <div className="pl-6 flex items-center justify-between gap-2">
                    {row.amountMismatch ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" /> Fee Mismatch
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => openDetail(row)}
                      className="inline-flex items-center gap-1 rounded-full bg-navy text-white px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-ice-soft border-b border-ice-border text-[11px] font-heading font-bold uppercase tracking-wider text-navy">
              <tr>
                <th className="pl-5 pr-2 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleSelectAllPage}
                    aria-label="Select all on page"
                    className="h-4 w-4 rounded border-slate-300 text-teal"
                  />
                </th>
                <th className="px-4 py-3.5">Participant</th>
                <th className="px-4 py-3.5">Path &amp; Category</th>
                <th className="px-4 py-3.5">Abstract</th>
                <th className="px-4 py-3.5">Fee / Transaction ID</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    <Loader2 className="w-5 h-5 animate-spin inline mr-2 text-teal" />
                    Loading registrations...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    No registrations match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const stage = deriveRegistrationStage(
                    Boolean(row.abstract),
                    row.payment?.status,
                    row.participationType
                  );

                  return (
                    <tr
                      key={row.id}
                      onClick={() => openDetail(row)}
                      className="hover:bg-ice-soft/70 cursor-pointer transition"
                    >
                      <td
                        className="pl-5 pr-2 py-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(row.id)}
                          onChange={() => toggleSelectRow(row.id)}
                          className="h-4 w-4 rounded border-slate-300 text-teal"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 font-heading font-bold text-navy">
                          <span>{row.name}</span>
                          {row.adminNote && (
                            <span title="Has internal secretariat note">
                              <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                            </span>
                          )}
                          {row.disabledAt && (
                            <span title="Account disabled">
                              <Ban className="w-3.5 h-3.5 text-red-600" />
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{row.email}</div>
                        {row.registrationCode && (
                          <div className="text-[11px] font-mono font-bold text-emerald-700 mt-0.5">
                            {row.registrationCode}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-heading font-bold uppercase ${
                              row.participationType === "DELEGATE"
                                ? "bg-sky-100 text-navy"
                                : row.participationType === "ABSTRACT"
                                  ? "bg-teal/15 text-teal-dark"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {row.participationType === "DELEGATE"
                              ? "Delegate"
                              : row.participationType === "ABSTRACT"
                                ? "Abstract"
                                : "Undecided"}
                          </span>
                          <span className="font-semibold text-teal text-xs">
                            {CATEGORY_LABELS[row.category] || row.category}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                          {row.institution}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {row.participationType === "DELEGATE" && !row.abstract ? (
                          <span className="text-xs text-slate-400 italic">
                            Not required (Delegate)
                          </span>
                        ) : row.abstract ? (
                          <div>
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="inline-block rounded-full bg-navy/10 text-navy px-2 py-0.5 text-[10px] font-heading font-bold uppercase">
                                {row.abstract.mode}
                              </span>
                              <span
                                title={row.abstract.focalTheme || "nil"}
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-heading font-bold ${
                                  row.abstract.focalTheme
                                    ? "bg-teal/10 text-teal-dark"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {row.abstract.focalTheme
                                  ? row.abstract.focalTheme.split(":")[0]
                                  : "Theme: nil"}
                              </span>
                            </div>
                            <div className="text-xs text-slate-700 font-medium mt-1 line-clamp-1 max-w-[200px]">
                              {row.abstract.title}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not submitted</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {row.payment ? (
                          <div className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <strong className="text-navy">INR {row.payment.amount}/-</strong>
                              {row.amountMismatch && (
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
                      <td className="px-4 py-4">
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

      {/* Inspection & Full Secretariat Control Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Registration — ${selected.name}` : "Review"}
        maxWidthClass="max-w-4xl"
      >
        {selected && (
          <div className="space-y-6">
            {/* Top Bar Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-ice-soft rounded-2xl p-3.5 border border-ice-border">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusBadge
                  stage={deriveRegistrationStage(
                    Boolean(selected.abstract),
                    selected.payment?.status,
                    selected.participationType
                  )}
                />
                {selected.lockedAt ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 font-bold">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 font-semibold">
                    <Unlock className="w-3 h-3" /> Editable
                  </span>
                )}
                {selected.registrationCode && (
                  <span className="font-mono font-bold text-navy px-2">
                    {selected.registrationCode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/users/${selected.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-ice-border bg-white hover:bg-ice px-3 py-1.5 text-xs font-heading font-bold text-navy"
                >
                  Account &amp; Credentials <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => setEditingRecord((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-navy text-white hover:bg-teal px-3.5 py-1.5 text-xs font-heading font-bold transition"
                >
                  <Pencil className="w-3 h-3" />
                  {editingRecord ? "Close Record Editor" : "Edit Record & Note"}
                </button>
              </div>
            </div>

            {/* Record Editor (Profile, Path, Internal Note, Payment Override) */}
            {editingRecord ? (
              <form
                onSubmit={handleSaveRecord}
                className="bg-white rounded-2xl border border-teal/40 p-5 space-y-4"
              >
                <h4 className="font-heading font-extrabold text-navy text-sm uppercase tracking-wider">
                  Edit Registration &amp; Internal Secretariat Note
                </h4>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-navy mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Phone</label>
                    <input
                      type="text"
                      required
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Institution</label>
                    <input
                      type="text"
                      required
                      value={editInstitution}
                      onChange={(e) => setEditInstitution(e.target.value)}
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">City / Country</label>
                    <input
                      type="text"
                      required
                      value={editCityCountry}
                      onChange={(e) => setEditCityCountry(e.target.value)}
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm bg-white"
                    >
                      {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-navy mb-1">Participation Path</label>
                    <select
                      value={editPath}
                      onChange={(e) =>
                        setEditPath(e.target.value as ParticipationTypeValue | "")
                      }
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Not Selected</option>
                      <option value="ABSTRACT">Abstract (Oral / Poster)</option>
                      <option value="DELEGATE">Delegate (No Abstract)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Internal Secretariat Note (Admin-only, never visible to participant)
                  </label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Internal remarks for organizing team..."
                    className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                  />
                </div>

                <div className="pt-2 border-t border-ice-border space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includePaymentEdit}
                      onChange={(e) => setIncludePaymentEdit(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-teal"
                    />
                    {selected.payment
                      ? "Modify Payment Record"
                      : "Enter Payment Record on Participant's Behalf"}
                  </label>

                  {includePaymentEdit && (
                    <div className="grid sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block font-bold text-navy mb-1">Transaction ID</label>
                        <input
                          type="text"
                          required
                          value={editTxId}
                          onChange={(e) => setEditTxId(e.target.value.toUpperCase())}
                          className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-navy mb-1">Paid Date</label>
                        <input
                          type="date"
                          required
                          value={editPaidDate}
                          onChange={(e) => setEditPaidDate(e.target.value)}
                          className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-navy mb-1">Amount (INR)</label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={editAmount}
                          onChange={(e) => setEditAmount(Number(e.target.value) || 0)}
                          className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-navy mb-1">Payment Status</label>
                        <select
                          value={editPayStatus}
                          onChange={(e) =>
                            setEditPayStatus(
                              e.target.value as "PENDING" | "APPROVED" | "REJECTED"
                            )
                          }
                          className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm bg-white"
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="APPROVED">APPROVED</option>
                          <option value="REJECTED">REJECTED</option>
                        </select>
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block font-bold text-navy mb-1">
                          Payment Remark (Visible on Rejection/Approval)
                        </label>
                        <input
                          type="text"
                          value={editPayRemark}
                          onChange={(e) => setEditPayRemark(e.target.value)}
                          className="w-full rounded-xl border border-ice-border px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingRecord(false)}
                    className="btn-touch rounded-full border border-ice-border px-4 py-2 text-xs text-navy"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingRecord}
                    className="btn-touch rounded-full bg-navy text-white px-5 py-2 text-xs hover:bg-navy-light disabled:opacity-60"
                  >
                    {savingRecord ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5 text-gold" />
                    )}
                    Save Registration Record
                  </button>
                </div>
              </form>
            ) : (
              /* Read-Only Summary Card */
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-ice-soft rounded-2xl p-4 border border-ice-border">
                <div>
                  <div className="font-bold uppercase text-slate-400">Participant</div>
                  <div className="font-bold text-navy text-sm mt-0.5">{selected.name}</div>
                  <div className="text-slate-600">{selected.email}</div>
                  <div className="text-slate-600">{selected.phone}</div>
                </div>
                <div>
                  <div className="font-bold uppercase text-slate-400">Path &amp; Affiliation</div>
                  <div className="font-bold text-teal mt-0.5">
                    {selected.participationType
                      ? PARTICIPATION_TYPE_META[selected.participationType].shortLabel
                      : "Path Not Chosen"}{" "}
                    · {CATEGORY_LABELS[selected.category] || selected.category}
                  </div>
                  <div className="text-slate-700">{selected.institution}</div>
                  <div className="text-slate-500">{selected.cityCountry || "India"}</div>
                </div>
                <div>
                  <div className="font-bold uppercase text-slate-400">Secretariat Note</div>
                  <div className="text-slate-700 mt-1">
                    {selected.adminNote || "No internal note."}
                  </div>
                  <div className="mt-2 pt-2 border-t border-ice-border flex flex-wrap items-center gap-1.5">
                    {selected.latestInvitation ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-heading font-bold">
                        <Mail className="w-3 h-3 shrink-0" />
                        Invitation sent on{" "}
                        {new Date(selected.latestInvitation.sentAt).toLocaleDateString("en-IN", {
                          dateStyle: "medium",
                        })}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-[10px] font-heading font-semibold">
                        Invitation not yet sent
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Abstract Block (supports Secretariat Edit OR Entry when missing) */}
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

                <div className="flex flex-wrap items-center gap-2">
                  {selected.abstract && (
                    <span className="text-xs font-bold text-teal">
                      {selected.abstract.mode} &middot; {selected.abstract.wordCount} words
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingAbstract((v) => !v)}
                    className="btn-touch h-9 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-ice-border bg-ice hover:bg-navy hover:text-white text-navy px-3.5 text-xs font-heading font-bold transition"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    {editingAbstract
                      ? "Close Editor"
                      : selected.abstract
                        ? "Edit Abstract"
                        : "Enter Abstract (Secretariat)"}
                  </button>
                  {selected.abstract && (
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
                  )}
                </div>
              </div>

              {editingAbstract ? (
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
                      await Promise.all([reloadSelected(selected.id), fetchStats(), fetchRows()]);
                    }}
                  />
                </div>
              ) : selected.abstract ? (
                <div className="space-y-2 text-sm">
                  <div className="font-heading font-bold text-navy text-base">
                    {selected.abstract.title}
                  </div>
                  <div className="text-xs text-slate-700">
                    <strong>Focal Theme:</strong>{" "}
                    {selected.abstract.focalTheme || "nil"}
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
                    <strong>Corresponding Author Email:</strong>{" "}
                    {selected.abstract.correspondingEmail}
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
              ) : (
                <p className="text-xs text-slate-500">
                  {selected.participationType === "DELEGATE"
                    ? "Registered as Delegate (No Abstract). Use 'Enter Abstract (Secretariat)' above only if converting to an abstract participant."
                    : "No abstract submitted yet."}
                </p>
              )}
            </div>

            {/* Payment Verification + Review Actions + Lock/Resend/Soft-Delete Controls */}
            <div className="bg-white rounded-2xl border border-ice-border p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-heading font-extrabold text-navy text-sm uppercase tracking-wider">
                  Payment Verification &amp; Review Actions
                </h4>
                {selected.payment && selected.amountMismatch && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-400 px-3 py-1 text-xs font-heading font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    Fee Mismatch: Paid INR {selected.payment.amount}/- vs Expected INR{" "}
                    {selected.expectedFee}/-
                  </span>
                )}
              </div>

              {selected.payment ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-ice rounded-2xl p-4 border border-ice-border">
                    <div>
                      <div className="text-slate-500 uppercase font-bold text-[10px]">
                        Fee Due (Snapshot)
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
                          selected.amountMismatch ? "text-amber-700" : "text-emerald-700"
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
                      <div className="font-mono font-bold text-navy text-sm break-all mt-0.5">
                        {selected.payment.transactionId}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyTxId(selected.payment!.transactionId)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ice border border-ice-border hover:bg-navy hover:text-white text-navy px-4 py-2 text-xs font-heading font-bold transition"
                    >
                      {copiedTx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied TX ID
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-teal" /> Copy Transaction ID
                        </>
                      )}
                    </button>

                    {(selected.payment.status === "APPROVED" ||
                      selected.payment.status === "REJECTED") && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() =>
                          handleRowAction("RESEND_DECISION_EMAIL", "Resend Decision Email")
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-ice border border-ice-border hover:bg-teal hover:text-white text-navy px-4 py-2 text-xs font-heading font-bold transition"
                      >
                        <Mail className="w-3.5 h-3.5" /> Resend Decision Email
                      </button>
                    )}

                    {selected.payment.status === "APPROVED" &&
                      !selected.deletedAt &&
                      !selected.disabledAt && (
                        <button
                          type="button"
                          onClick={() => {
                            setResendInvNote("");
                            setResendInvOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-gold/25 border border-gold hover:bg-gold text-navy px-4 py-2 text-xs font-heading font-bold transition"
                        >
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          {selected.latestInvitation
                            ? "Send invitation again"
                            : "Send Conference Invitation"}
                        </button>
                      )}
                  </div>

                  {/* Admin Remark & Decision Buttons */}
                  <div className="space-y-3 pt-2 border-t border-ice-border">
                    <label className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
                      Decision Remark (required when rejecting; optional when approving)
                    </label>
                    <textarea
                      rows={2}
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="e.g. UTR verified against bank statement / Transaction ID not found..."
                      className="w-full rounded-xl border border-ice-border px-4 py-2.5 text-sm focus:border-teal focus:outline-none"
                    />

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReview("APPROVED")}
                        className="btn-touch rounded-full bg-emerald-600 text-white px-5 py-2.5 text-xs sm:text-sm hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {reviewing ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        Approve Registration
                      </button>
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReview("REJECTED")}
                        className="btn-touch rounded-full bg-red-600 text-white px-5 py-2.5 text-xs sm:text-sm hover:bg-red-700 disabled:opacity-60"
                      >
                        <XCircle className="w-4 h-4 shrink-0" /> Reject Payment
                      </button>
                      <button
                        type="button"
                        disabled={reviewing}
                        onClick={() => handleReview("PENDING")}
                        className="btn-touch rounded-full border border-ice-border bg-white text-navy px-4 py-2.5 text-xs hover:bg-ice"
                      >
                        Reset to Pending
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Participant has not submitted payment details yet. Expected fee: INR{" "}
                  {selected.expectedFee}/-. Use &ldquo;Edit Record &amp; Note&rdquo; above to
                  enter payment details manually if needed.
                </p>
              )}

              {/* Administrative Lock & Archive Bar */}
              <div className="pt-3 border-t border-ice-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap gap-2">
                  {selected.lockedAt ? (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleRowAction("UNLOCK", "Unlock Registration")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-3.5 py-1.5 font-bold"
                    >
                      <Unlock className="w-3.5 h-3.5" /> Unlock for Editing
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleRowAction("RELOCK", "Relock Registration")}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ice-border bg-ice hover:bg-ice-border/50 text-navy px-3.5 py-1.5 font-bold"
                    >
                      <Lock className="w-3.5 h-3.5" /> Lock Submission
                    </button>
                  )}
                </div>

                {selected.deletedAt ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleRowAction("RESTORE", "Restore Registration")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-teal text-white px-4 py-1.5 font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restore Registration
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleRowAction("SOFT_DELETE", "Soft-Delete Registration")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-3.5 py-1.5 font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Soft-Delete Registration
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Approve / Reject Confirmation Modal */}
      <Modal
        open={Boolean(bulkActionModal)}
        onClose={() => setBulkActionModal(null)}
        title={
          bulkActionModal === "APPROVED"
            ? `Bulk Approve ${selectedIds.length} Registrations`
            : `Bulk Reject ${selectedIds.length} Registrations`
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <p className="text-xs text-slate-600 leading-relaxed">
            {bulkActionModal === "APPROVED"
              ? `This will approve payment verification and send confirmation emails to the ${selectedIds.length} selected registration(s) that have submitted payment details.`
              : `This will reject payment verification, unlock registrations for correction, and email remarks to the ${selectedIds.length} selected registration(s).`}
          </p>

          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              {bulkActionModal === "REJECTED"
                ? "Rejection Remark (Required, applied to all selected)"
                : "Optional Secretariat Remark"}
            </label>
            <textarea
              rows={2}
              value={bulkRemark}
              onChange={(e) => setBulkRemark(e.target.value)}
              placeholder={
                bulkActionModal === "REJECTED"
                  ? "e.g. Transaction ID could not be reconciled with bank statement..."
                  : "Optional verification note..."
              }
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBulkActionModal(null)}
              className="btn-touch rounded-full border border-ice-border px-5 py-2 text-xs text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={runBulkReview}
              className={`btn-touch rounded-full text-white px-5 py-2 text-xs ${
                bulkActionModal === "APPROVED"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {bulkBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : bulkActionModal === "APPROVED" ? (
                "Confirm Bulk Approve"
              ) : (
                "Confirm Bulk Reject"
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Confirm Individual Invitation Send / Resend Modal */}
      <Modal
        open={resendInvOpen && Boolean(selected)}
        onClose={() => setResendInvOpen(false)}
        title={
          selected?.latestInvitation
            ? "Send Conference Invitation Again"
            : "Send Conference Invitation"
        }
        maxWidthClass="max-w-md"
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <p className="text-xs text-slate-600 leading-relaxed">
              This will send the Conference Invitation email with{" "}
              <strong>GEOCON-2026_Schedule.pdf</strong> attached to{" "}
              <strong className="text-navy">{selected.email}</strong> (
              {selected.registrationCode || selected.id}).
            </p>
            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Optional Additional Note (Plain text, max 1,000 chars)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={resendInvNote}
                onChange={(e) => setResendInvNote(e.target.value)}
                placeholder="Optional note from Local Organising Committee..."
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-xs sm:text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResendInvOpen(false)}
                className="btn-touch h-10 whitespace-nowrap rounded-full border border-ice-border px-5 text-xs text-navy"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resendingInv}
                onClick={handleResendSingleInvitation}
                className="btn-touch h-10 whitespace-nowrap rounded-full bg-gold text-navy px-5 text-xs font-heading font-extrabold hover:bg-gold-light disabled:opacity-60"
              >
                {resendingInv ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                )}
                Confirm &amp; Send
              </button>
            </div>
          </div>
        )}
      </Modal>

      <StepUpModal
        open={stepUpOpen}
        actionLabel={stepUpLabel}
        onCancel={() => {
          setStepUpOpen(false);
          setPendingRetry(null);
        }}
        onVerified={async () => {
          setStepUpOpen(false);
          const fn = pendingRetry;
          setPendingRetry(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
