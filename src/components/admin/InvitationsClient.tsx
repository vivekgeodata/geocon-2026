"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  Mail,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  TestTube2,
  Users,
  XCircle,
} from "lucide-react";
import { StepUpModal } from "@/components/admin/StepUpModal";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  INVITATION_PLACEHOLDERS,
  INVITATION_SEGMENTS,
  INVITATION_SEGMENT_META,
  type InvitationSegment,
} from "@/config/invitations";
import { CATEGORY_LABELS } from "@/config/site";
import { apiFetch } from "@/lib/fetch-client";

interface AttachmentMeta {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sizeLabel: string;
  modifiedAt: string | null;
  pageCount: number | null;
  sha256: string | null;
}

interface LimitsInfo {
  batchSize: number;
  batchDelayMs: number;
  dailyLimit: number;
  sentLast24Hours: number;
  remainingDailyQuota: number;
}

interface SegmentRecipient {
  userId: string;
  registrationId: string;
  registrationCode: string | null;
  name: string;
  email: string;
  category: string;
  abstractTitle: string | null;
  mode: string | null;
  alreadySentAt: string | null;
}

interface SegmentSummary {
  segment: InvitationSegment;
  eligibleCount: number;
  alreadyInvitedCount: number;
  remainingCount: number;
  excludedTotalCount: number;
  otherSegmentApprovedCount: number;
  excludedReasons: Array<{ code: string; label: string; count: number }>;
  recipients: SegmentRecipient[];
}

interface CampaignSummary {
  id: string;
  segment: InvitationSegment;
  type: string;
  subject: string;
  customNote: string | null;
  status: "DRAFT" | "SENDING" | "COMPLETED" | "PARTIAL" | "CANCELLED";
  totalCount: number;
  attachmentName: string;
  attachmentBytes: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  createdBy: { name: string; email: string };
  counts: {
    pending: number;
    sending: number;
    sent: number;
    failed: number;
    skipped: number;
  };
}

interface CampaignRecipientDetail {
  id: string;
  registrationId: string;
  userId: string;
  registrationCode: string | null;
  name: string;
  toEmail: string;
  abstractTitle: string | null;
  status: "PENDING" | "SENDING" | "SENT" | "FAILED" | "SKIPPED";
  attempts: number;
  lastError: string | null;
  claimedAt: string | null;
  sentAt: string | null;
}

interface CampaignDetailPayload {
  campaign: CampaignSummary & { attachmentSha256: string };
  counts: CampaignSummary["counts"];
  recipients: CampaignRecipientDetail[];
}

interface PreviewPayload {
  subject: string;
  html: string;
  text: string;
  warnings: string[];
  sampleRecipient: {
    name: string;
    regId: string;
    category: string;
    abstractTitle?: string | null;
  };
}

export function InvitationsClient({
  adminEmail,
  canSend,
}: {
  adminEmail: string;
  canSend: boolean;
}) {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [attachment, setAttachment] = useState<AttachmentMeta | null>(null);
  const [limits, setLimits] = useState<LimitsInfo | null>(null);
  const [segments, setSegments] = useState<Record<InvitationSegment, SegmentSummary> | null>(
    null
  );
  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);

  // Per-segment editable form & selection state
  const [subjects, setSubjects] = useState<Record<InvitationSegment, string>>({
    POSTER: INVITATION_SEGMENT_META.POSTER.defaultSubject,
    ORAL: INVITATION_SEGMENT_META.ORAL.defaultSubject,
    DELEGATE: INVITATION_SEGMENT_META.DELEGATE.defaultSubject,
  });
  const [notes, setNotes] = useState<Record<InvitationSegment, string>>({
    POSTER: "",
    ORAL: "",
    DELEGATE: "",
  });
  const [includeResent, setIncludeResent] = useState<Record<InvitationSegment, boolean>>({
    POSTER: false,
    ORAL: false,
    DELEGATE: false,
  });
  const [searchBySeg, setSearchBySeg] = useState<Record<InvitationSegment, string>>({
    POSTER: "",
    ORAL: "",
    DELEGATE: "",
  });
  const [selectedIdsBySeg, setSelectedIdsBySeg] = useState<
    Record<InvitationSegment, string[]>
  >({
    POSTER: [],
    ORAL: [],
    DELEGATE: [],
  });
  const [expandedExclusions, setExpandedExclusions] = useState<
    Record<InvitationSegment, boolean>
  >({
    POSTER: false,
    ORAL: false,
    DELEGATE: false,
  });
  const [expandedRecipients, setExpandedRecipients] = useState<
    Record<InvitationSegment, boolean>
  >({
    POSTER: true,
    ORAL: true,
    DELEGATE: true,
  });

  // Modals & runners
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<PreviewPayload | null>(null);
  const [previewSegment, setPreviewSegment] = useState<InvitationSegment>("POSTER");
  const [previewTab, setPreviewTab] = useState<"html" | "text">("html");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");

  const [sendConfirmSeg, setSendConfirmSeg] = useState<InvitationSegment | null>(null);
  const [sendAllModalOpen, setSendAllModalOpen] = useState(false);
  const [sendAllError, setSendAllError] = useState<string | null>(null);
  const [typedConfirm, setTypedConfirm] = useState("");
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [testSendingSeg, setTestSendingSeg] = useState<InvitationSegment | null>(null);

  // Batch runner state
  const [runningCampaignId, setRunningCampaignId] = useState<string | null>(null);
  const [runnerPausedMessage, setRunnerPausedMessage] = useState<string | null>(null);
  const stopRunnerRef = useRef(false);

  // Campaign Detail modal
  const [detailData, setDetailData] = useState<CampaignDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Step-Up Auth
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepUpLabel, setStepUpLabel] = useState("");
  const [pendingRetry, setPendingRetry] = useState<(() => Promise<void>) | null>(null);

  const loadData = useCallback(async (syncSelection = false) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/invitations", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setAttachment(json.attachment || null);
      setLimits(json.limits || null);
      setSegments(json.segments || null);
      setCampaigns(json.campaigns || []);

      if (json.segments) {
        setSelectedIdsBySeg((prev) => {
          const next = { ...prev };
          for (const seg of INVITATION_SEGMENTS) {
            const list: SegmentRecipient[] = json.segments[seg]?.recipients || [];
            if (syncSelection || prev[seg].length === 0) {
              next[seg] = list.filter((r) => !r.alreadySentAt).map((r) => r.userId);
            } else {
              const validSet = new Set(list.map((r) => r.userId));
              next[seg] = prev[seg].filter((id) => validSet.has(id));
            }
          }
          return next;
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  useEffect(() => {
    return () => {
      stopRunnerRef.current = true;
    };
  }, []);

  const openPreview = async (seg: InvitationSegment) => {
    setPreviewSegment(seg);
    setPreviewOpen(true);
    setPreviewLoading(true);
    setPreviewData(null);
    try {
      const selectedForSeg = selectedIdsBySeg[seg];
      const res = await apiFetch("/api/admin/invitations/preview", {
        method: "POST",
        body: JSON.stringify({
          segment: seg,
          subject: subjects[seg],
          customNote: notes[seg],
          sampleUserId: selectedForSeg[0] || segments?.[seg]?.recipients[0]?.userId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Unable to render email preview.", "error");
        return;
      }
      setPreviewData(json);
    } catch {
      showToast("Network error while rendering preview.", "error");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSendTest = async (seg: InvitationSegment) => {
    setTestSendingSeg(seg);
    try {
      const res = await apiFetch("/api/admin/invitations/test-send", {
        method: "POST",
        body: JSON.stringify({
          segment: seg,
          subject: subjects[seg],
          customNote: notes[seg],
        }),
      });
      const json = await res.json();
      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Send [TEST] ${seg} invitation to ${adminEmail}`);
        setPendingRetry(() => async () => {
          await handleSendTest(seg);
        });
        setStepUpOpen(true);
        return;
      }
      if (!res.ok) {
        showToast(json.error || "Test send failed.", "error");
        return;
      }
      showToast(json.message || `Test email sent to ${adminEmail}.`, "success");
    } catch {
      showToast("Network error while sending test email.", "error");
    } finally {
      setTestSendingSeg(null);
    }
  };

  const runCampaignBatches = async (
    campaignId: string,
    opts?: { silentSuccessToast?: boolean }
  ): Promise<"DONE" | "PAUSED" | "ERROR"> => {
    stopRunnerRef.current = false;
    setRunningCampaignId(campaignId);
    setRunnerPausedMessage(null);
    let outcome: "DONE" | "PAUSED" | "ERROR" = "PAUSED";

    try {
      while (!stopRunnerRef.current) {
        const res = await apiFetch(`/api/admin/email-campaigns/${campaignId}/process`, {
          method: "POST",
          body: JSON.stringify({}),
        });
        const json = await res.json();

        if (!res.ok) {
          setRunnerPausedMessage(json.error || "Batch processing stopped due to an error.");
          showToast(json.error || "Batch processing paused.", "error");
          outcome = "ERROR";
          break;
        }

        await loadData(false);

        if (json.dailyLimitReached) {
          const msg =
            json.message ||
            "Daily sending limit reached. Campaign paused — click Resume tomorrow.";
          setRunnerPausedMessage(msg);
          showToast(msg, "info");
          outcome = "PAUSED";
          break;
        }

        if (json.done) {
          outcome = "DONE";
          if (json.status === "PARTIAL") {
            setRunnerPausedMessage(
              `Batch finished with ${json.counts?.failed ?? json.batchFailed ?? "some"} failed delivery/deliveries. Open Campaign History Details to inspect the exact SMTP error or Retry Failed.`
            );
          }
          if (!opts?.silentSuccessToast) {
            showToast(
              json.status === "PARTIAL"
                ? "Campaign finished with some failed deliveries. Check Campaign History Details below."
                : "Invitation campaign completed successfully.",
              json.status === "PARTIAL" ? "info" : "success"
            );
          }
          break;
        }
      }
    } catch {
      setRunnerPausedMessage("Connection interrupted while processing batches. Click Resume to continue.");
      showToast("Connection interrupted. Click Resume to continue sending.", "error");
      outcome = "ERROR";
    } finally {
      setRunningCampaignId(null);
      await loadData(false);
    }
    return outcome;
  };

  const runCampaignQueue = async (campaignIds: string[]) => {
    for (let i = 0; i < campaignIds.length; i++) {
      const outcome = await runCampaignBatches(campaignIds[i], {
        silentSuccessToast: i < campaignIds.length - 1,
      });
      if (outcome !== "DONE") {
        break;
      }
    }
  };

  const handleConfirmSendAll = async (confirmOverride?: string) => {
    const confirmCode = (confirmOverride ?? typedConfirm).trim().toUpperCase();
    if (confirmCode !== "SEND") {
      setSendAllError('Please type "SEND" to confirm dispatching emails.');
      return;
    }

    setCreatingCampaign(true);
    setSendAllError(null);
    try {
      const res = await apiFetch("/api/admin/invitations/send-all", {
        method: "POST",
        body: JSON.stringify({
          subjects,
          includeAlreadySent: false,
          confirmText: confirmCode,
        }),
      });
      const json = await res.json();

      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setSendAllModalOpen(false);
        setStepUpLabel("Send all approved participant invitations");
        setPendingRetry(() => async () => {
          await handleConfirmSendAll(confirmCode);
        });
        setStepUpOpen(true);
        return;
      }

      if (!res.ok) {
        const errMsg = json.error || "Unable to start all-segment dispatch.";
        setSendAllError(errMsg);
        setSendAllModalOpen(true);
        showToast(errMsg, "error");
        return;
      }

      setSendAllModalOpen(false);
      setSendAllError(null);
      setTypedConfirm("");
      showToast(json.message || "Dispatch started for all approved applicants.", "success");
      await loadData(false);
      if (Array.isArray(json.campaignIds) && json.campaignIds.length > 0) {
        await runCampaignQueue(json.campaignIds);
      }
    } catch {
      const errMsg = "Network error while starting bulk dispatch.";
      setSendAllError(errMsg);
      setSendAllModalOpen(true);
      showToast(errMsg, "error");
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleConfirmSendCampaign = async () => {
    if (!sendConfirmSeg) return;
    const seg = sendConfirmSeg;
    const recipientIds = getEffectiveSelectedIds(seg);
    if (recipientIds.length === 0) {
      showToast("No recipients selected for sending.", "error");
      return;
    }

    setCreatingCampaign(true);
    try {
      const res = await apiFetch("/api/admin/invitations", {
        method: "POST",
        body: JSON.stringify({
          segment: seg,
          subject: subjects[seg],
          customNote: notes[seg],
          recipientUserIds: recipientIds,
          includeAlreadySent: includeResent[seg],
          confirmText: typedConfirm.trim(),
        }),
      });
      const json = await res.json();

      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(`Send ${seg} invitations (${recipientIds.length} recipients)`);
        setPendingRetry(() => async () => {
          await handleConfirmSendCampaign();
        });
        setStepUpOpen(true);
        return;
      }

      if (!res.ok) {
        showToast(json.error || "Unable to create invitation campaign.", "error");
        return;
      }

      setSendConfirmSeg(null);
      setTypedConfirm("");
      showToast(json.message || "Campaign started.", "success");
      await loadData(false);
      await runCampaignBatches(json.campaignId);
    } catch {
      showToast("Network error while starting campaign.", "error");
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleCampaignAction = async (
    campaignId: string,
    action: "START" | "RETRY_FAILED" | "CANCEL",
    label: string
  ) => {
    try {
      const res = await apiFetch(`/api/admin/email-campaigns/${campaignId}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      const json = await res.json();

      if (res.status === 403 && json.code === "STEP_UP_REQUIRED") {
        setStepUpLabel(label);
        setPendingRetry(() => async () => {
          await handleCampaignAction(campaignId, action, label);
        });
        setStepUpOpen(true);
        return;
      }

      if (!res.ok) {
        showToast(json.error || "Unable to update campaign.", "error");
        return;
      }

      showToast(json.message || "Campaign updated.", "success");
      await loadData(false);

      if (action === "RETRY_FAILED" || action === "START") {
        await runCampaignBatches(campaignId);
      } else if (detailData?.campaign.id === campaignId) {
        await openCampaignDetail(campaignId);
      }
    } catch {
      showToast("Network error while updating campaign.", "error");
    }
  };

  const openCampaignDetail = async (campaignId: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/email-campaigns/${campaignId}`, {
        cache: "no-store",
      });
      if (res.ok) {
        setDetailData(await res.json());
      } else {
        showToast("Unable to load campaign details.", "error");
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const getEffectiveSelectedIds = (seg: InvitationSegment): string[] => {
    const segData = segments?.[seg];
    if (!segData) return [];
    const selectedSet = new Set(selectedIdsBySeg[seg]);
    return segData.recipients
      .filter((r) => {
        if (!selectedSet.has(r.userId)) return false;
        if (!includeResent[seg] && r.alreadySentAt) return false;
        return true;
      })
      .map((r) => r.userId);
  };

  const toggleRecipient = (seg: InvitationSegment, userId: string) => {
    setSelectedIdsBySeg((prev) => {
      const exists = prev[seg].includes(userId);
      return {
        ...prev,
        [seg]: exists
          ? prev[seg].filter((id) => id !== userId)
          : [...prev[seg], userId],
      };
    });
  };

  const activeCampaigns = campaigns.filter(
    (c) => c.status === "SENDING" || c.status === "DRAFT"
  );
  const activeCampaign = activeCampaigns[0];

  const totalRemainingAllSegments = segments
    ? INVITATION_SEGMENTS.reduce((sum, seg) => sum + segments[seg].remainingCount, 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Bar: Attachment Health + Daily Quota */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-ice-border shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                attachment?.valid
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              }`}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-extrabold text-sm text-navy">
                  {attachment?.fileName || "GEOCON-2026_Schedule.pdf"}
                </h2>
                {attachment ? (
                  attachment.valid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-heading font-bold text-emerald-800 uppercase">
                      <CheckCircle2 className="w-3 h-3" /> Valid PDF
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-300 px-2.5 py-0.5 text-[10px] font-heading font-bold text-red-800 uppercase">
                      <XCircle className="w-3 h-3" /> Invalid / Missing
                    </span>
                  )
                ) : null}
              </div>
              {attachment?.valid ? (
                <p className="text-xs text-slate-600">
                  {attachment.sizeLabel} · {attachment.pageCount} pages · Updated{" "}
                  {attachment.modifiedAt
                    ? new Date(attachment.modifiedAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "—"}
                </p>
              ) : (
                <p className="text-xs text-red-700 font-medium">
                  {attachment?.error || "Validating attachment..."}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {attachment?.valid && (
              <a
                href="/api/admin/invitations/schedule-pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch h-10 whitespace-nowrap rounded-full border border-ice-border bg-ice hover:bg-navy hover:text-white text-navy px-4 text-xs font-heading font-bold transition"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                Preview PDF
              </a>
            )}
            <button
              type="button"
              onClick={() => loadData(false)}
              disabled={loading}
              className="btn-touch h-10 whitespace-nowrap rounded-full border border-ice-border bg-white hover:bg-ice text-navy px-3.5 text-xs font-heading font-bold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-ice-border shadow-soft flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-heading font-bold uppercase tracking-wider text-teal">
              Daily Sending Quota (24h)
            </span>
            <span className="text-xs font-heading font-extrabold text-navy">
              {limits
                ? `${limits.sentLast24Hours} / ${limits.dailyLimit} sent`
                : "Loading..."}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-ice overflow-hidden">
            <div
              className={`h-full transition-all ${
                limits && limits.remainingDailyQuota <= 25 ? "bg-amber-500" : "bg-teal"
              }`}
              style={{
                width: `${
                  limits
                    ? Math.min(
                        100,
                        Math.round((limits.sentLast24Hours / limits.dailyLimit) * 100)
                      )
                    : 0
                }%`,
              }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Batched delivery: {limits?.batchSize ?? 10} emails per request (~
            {((limits?.batchDelayMs ?? 1500) / 1000).toFixed(1)}s interval) using pooled SMTP.
          </p>
        </div>
      </div>

      {/* One-Click Send All Approved & Paid Applicants Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-ice-border shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-heading font-extrabold uppercase tracking-wide text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Approved &amp; Payment Completed Only
            </span>
            <h2 className="text-base sm:text-lg font-heading font-extrabold text-navy">
              One-Click All-Applicants Dispatch
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Send segment-specific emails (with <code className="text-teal font-semibold">{attachment?.fileName || "GEOCON-2026_Schedule.pdf"}</code>) to all remaining approved applicants who completed their payment in a single action.
          </p>
          {segments && (
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              {INVITATION_SEGMENTS.map((seg) => (
                <span
                  key={seg}
                  className="rounded-full bg-ice border border-ice-border px-3 py-1 font-semibold text-navy"
                >
                  {INVITATION_SEGMENT_META[seg].shortTitle}:{" "}
                  <strong className="text-teal-dark">{segments[seg].remainingCount}</strong> remaining
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {canSend && (
            <button
              type="button"
              disabled={
                !attachment?.valid ||
                totalRemainingAllSegments === 0 ||
                Boolean(runningCampaignId)
              }
              onClick={() => {
                setTypedConfirm("");
                setSendAllError(null);
                setSendAllModalOpen(true);
              }}
              className="btn-touch h-11 whitespace-nowrap rounded-full bg-gold text-navy px-6 text-xs sm:text-sm font-heading font-extrabold hover:bg-gold-light transition disabled:opacity-50"
            >
              <Send className="w-4 h-4 shrink-0" />
              Send All Approved ({totalRemainingAllSegments})
            </button>
          )}
        </div>
      </div>

      {/* Live / Resumable Campaign Runner Bar */}
      {activeCampaign && (
        <div className="rounded-3xl bg-navy text-white p-5 sm:p-6 border border-gold/40 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold text-navy px-3 py-0.5 text-[11px] font-heading font-extrabold uppercase">
                  {runningCampaignId === activeCampaign.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {runningCampaignId === activeCampaign.id
                    ? "Sending Batches..."
                    : "Paused Campaign Ready to Resume"}
                </span>
                <span className="text-sm font-heading font-bold">
                  {INVITATION_SEGMENT_META[activeCampaign.segment].title}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Sent {activeCampaign.counts.sent} / {activeCampaign.totalCount} · Pending{" "}
                {activeCampaign.counts.pending} · Failed {activeCampaign.counts.failed} ·
                Skipped {activeCampaign.counts.skipped}
              </p>
              {runnerPausedMessage && (
                <p className="text-xs text-gold-light font-semibold">
                  {runnerPausedMessage}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {runningCampaignId === activeCampaign.id ? (
                <button
                  type="button"
                  onClick={() => {
                    stopRunnerRef.current = true;
                    setRunnerPausedMessage("Paused by administrator after current batch.");
                  }}
                  className="btn-touch h-10 whitespace-nowrap rounded-full bg-white/15 hover:bg-white/25 text-white px-4 text-xs font-heading font-bold"
                >
                  <Pause className="w-3.5 h-3.5 shrink-0" />
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!attachment?.valid}
                  onClick={() =>
                    runCampaignQueue(
                      activeCampaigns
                        .filter((c) => c.counts.pending > 0 || c.counts.sending > 0)
                        .map((c) => c.id)
                        .concat(
                          activeCampaigns
                            .filter((c) => c.counts.pending === 0 && c.counts.sending === 0)
                            .map((c) => c.id)
                        )
                    )
                  }
                  className="btn-touch h-10 whitespace-nowrap rounded-full bg-gold text-navy hover:bg-gold-light px-4 text-xs font-heading font-extrabold disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 shrink-0" />
                  {activeCampaigns.length > 1 ? "Resume All Sending" : "Resume Sending"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  handleCampaignAction(
                    activeCampaign.id,
                    "CANCEL",
                    `Cancel ${activeCampaign.segment} campaign`
                  )
                }
                className="btn-touch h-10 whitespace-nowrap rounded-full bg-red-600/80 hover:bg-red-600 text-white px-4 text-xs font-heading font-bold"
              >
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                Cancel Campaign
              </button>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-gold transition-all"
              style={{
                width: `${
                  activeCampaign.totalCount > 0
                    ? Math.round(
                        ((activeCampaign.counts.sent +
                          activeCampaign.counts.failed +
                          activeCampaign.counts.skipped) /
                          activeCampaign.totalCount) *
                          100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Three Separate Segment Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {INVITATION_SEGMENTS.map((seg) => {
          const meta = INVITATION_SEGMENT_META[seg];
          const segData = segments?.[seg];
          const effectiveSelected = getEffectiveSelectedIds(seg);
          const q = searchBySeg[seg].trim().toLowerCase();
          const filteredRecipients = (segData?.recipients || []).filter((r) => {
            if (!includeResent[seg] && r.alreadySentAt) return false;
            if (!q) return true;
            return (
              r.name.toLowerCase().includes(q) ||
              r.email.toLowerCase().includes(q) ||
              (r.registrationCode || "").toLowerCase().includes(q) ||
              (r.abstractTitle || "").toLowerCase().includes(q)
            );
          });
          const remainingExceedsDaily =
            limits !== null && effectiveSelected.length > limits.remainingDailyQuota;

          return (
            <section
              key={seg}
              className="bg-white rounded-3xl border border-ice-border shadow-card flex flex-col overflow-hidden"
            >
              {/* Card Header */}
              <div className="bg-navy text-white px-5 py-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 border border-gold/40 px-2.5 py-0.5 text-[10px] font-heading font-extrabold uppercase tracking-wider text-gold">
                    {meta.shortTitle} Segment
                  </span>
                  <span className="text-[11px] text-slate-300 font-semibold">
                    Account Email
                  </span>
                </div>
                <h2 className="text-lg font-heading font-extrabold">{meta.title}</h2>
                <p className="text-[11px] text-slate-300">{meta.eligibilityRule}</p>
              </div>

              <div className="p-5 space-y-4 flex-1 flex flex-col">
                {/* 4 Metric Tiles */}
                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2.5">
                    <div className="text-[10px] font-heading font-bold uppercase text-emerald-700">
                      Approved &amp; Eligible
                    </div>
                    <div className="text-xl font-heading font-extrabold text-emerald-950">
                      {segData ? segData.eligibleCount : "—"}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-sky-50 border border-sky-200 px-3 py-2.5">
                    <div className="text-[10px] font-heading font-bold uppercase text-teal-dark">
                      Remaining
                    </div>
                    <div className="text-xl font-heading font-extrabold text-navy">
                      {segData ? segData.remainingCount : "—"}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-ice border border-ice-border px-3 py-2">
                    <div className="text-[10px] font-heading font-bold uppercase text-slate-600">
                      Already Invited
                    </div>
                    <div className="text-base font-heading font-extrabold text-navy">
                      {segData ? segData.alreadyInvitedCount : "—"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedExclusions((p) => ({ ...p, [seg]: !p[seg] }))
                    }
                    className="rounded-2xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200 px-3 py-2 transition text-center"
                  >
                    <div className="text-[10px] font-heading font-bold uppercase text-amber-800">
                      Excluded {expandedExclusions[seg] ? "▲" : "▼"}
                    </div>
                    <div className="text-base font-heading font-extrabold text-amber-950">
                      {segData ? segData.excludedTotalCount : "—"}
                    </div>
                  </button>
                </div>

                {/* Exclusion Reasons Breakdown */}
                {expandedExclusions[seg] && segData && (
                  <div className="rounded-2xl bg-amber-50/60 border border-amber-200 p-3 space-y-1 text-xs">
                    <div className="font-heading font-bold text-amber-900">
                      Excluded Registrations Breakdown:
                    </div>
                    {segData.excludedReasons.length === 0 ? (
                      <p className="text-slate-600">None excluded outside approved segments.</p>
                    ) : (
                      segData.excludedReasons.map((ex) => (
                        <div key={ex.code} className="flex justify-between text-amber-950">
                          <span>{ex.label}</span>
                          <strong>{ex.count}</strong>
                        </div>
                      ))
                    )}
                    {segData.otherSegmentApprovedCount > 0 && (
                      <div className="flex justify-between text-slate-600 pt-1 border-t border-amber-200/70">
                        <span>Approved in other two segments</span>
                        <strong>{segData.otherSegmentApprovedCount}</strong>
                      </div>
                    )}
                  </div>
                )}

                {/* Subject & Optional Note */}
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor={`subj-${seg}`}
                      className="block text-[11px] font-heading font-bold uppercase tracking-wider text-navy mb-1"
                    >
                      Email Subject
                    </label>
                    <input
                      id={`subj-${seg}`}
                      type="text"
                      maxLength={220}
                      value={subjects[seg]}
                      onChange={(e) =>
                        setSubjects((p) => ({ ...p, [seg]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-xs sm:text-sm text-navy focus:border-teal focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`note-${seg}`}
                        className="text-[11px] font-heading font-bold uppercase tracking-wider text-navy"
                      >
                        Optional Additional Message
                      </label>
                      <span className="text-[10px] text-slate-500">
                        {notes[seg].length} / 1000
                      </span>
                    </div>
                    <textarea
                      id={`note-${seg}`}
                      rows={2}
                      maxLength={1000}
                      value={notes[seg]}
                      onChange={(e) =>
                        setNotes((p) => ({ ...p, [seg]: e.target.value }))
                      }
                      placeholder="Plain text only (no HTML). Shown in a highlighted box before sign-off."
                      className="w-full rounded-xl border border-ice-border px-3 py-2 text-xs sm:text-sm text-navy focus:border-teal focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Allowed placeholders: {INVITATION_PLACEHOLDERS.join(" ")}
                    </p>
                  </div>
                </div>

                {/* Recipients Selector Panel */}
                <div className="rounded-2xl border border-ice-border bg-ice-soft/50 p-3 space-y-2.5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRecipients((p) => ({ ...p, [seg]: !p[seg] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-heading font-extrabold text-navy"
                    >
                      <Users className="w-3.5 h-3.5 text-teal" />
                      Recipients ({effectiveSelected.length} selected)
                      <span>{expandedRecipients[seg] ? "▲" : "▼"}</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeResent[seg]}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setIncludeResent((p) => ({ ...p, [seg]: checked }));
                        }}
                        className="rounded border-ice-border text-teal focus:ring-teal"
                      />
                      Include already invited
                    </label>
                  </div>

                  {expandedRecipients[seg] && (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                          <input
                            type="text"
                            value={searchBySeg[seg]}
                            onChange={(e) =>
                              setSearchBySeg((p) => ({ ...p, [seg]: e.target.value }))
                            }
                            placeholder="Search name, Reg ID, email..."
                            className="w-full rounded-lg border border-ice-border bg-white pl-8 pr-2.5 py-1.5 text-xs focus:border-teal focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const list = (segData?.recipients || [])
                              .filter((r) => includeResent[seg] || !r.alreadySentAt)
                              .map((r) => r.userId);
                            setSelectedIdsBySeg((p) => ({ ...p, [seg]: list }));
                          }}
                          className="text-[11px] font-heading font-bold text-teal hover:text-navy whitespace-nowrap px-1.5"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIdsBySeg((p) => ({ ...p, [seg]: [] }))
                          }
                          className="text-[11px] font-heading font-bold text-slate-500 hover:text-navy whitespace-nowrap px-1"
                        >
                          Clear
                        </button>
                      </div>

                      <div className="max-h-52 overflow-y-auto divide-y divide-ice-border bg-white rounded-xl border border-ice-border">
                        {filteredRecipients.length === 0 ? (
                          <p className="p-4 text-center text-xs text-slate-500">
                            {segData?.eligibleCount
                              ? "No matching remaining recipients."
                              : "No approved participants in this segment yet."}
                          </p>
                        ) : (
                          filteredRecipients.map((r) => {
                            const checked = selectedIdsBySeg[seg].includes(r.userId);
                            return (
                              <label
                                key={r.userId}
                                className="flex items-start gap-2.5 px-3 py-2 text-xs hover:bg-ice-soft/60 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleRecipient(seg, r.userId)}
                                  className="mt-0.5 rounded border-ice-border text-teal focus:ring-teal"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <span className="font-heading font-bold text-navy truncate">
                                      {r.name}
                                    </span>
                                    <span className="font-mono text-[10px] font-bold text-teal-dark">
                                      {r.registrationCode || "—"}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-600 truncate">
                                    {r.email}
                                  </div>
                                  {r.alreadySentAt && (
                                    <span className="inline-block mt-0.5 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                      Sent{" "}
                                      {new Date(r.alreadySentAt).toLocaleDateString("en-IN")}
                                    </span>
                                  )}
                                </div>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </>
                  )}
                </div>

                {remainingExceedsDaily && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Selection ({effectiveSelected.length}) exceeds today&apos;s remaining
                      daily limit ({limits?.remainingDailyQuota}). Sending will pause
                      automatically when the limit is hit.
                    </span>
                  </div>
                )}

                {/* Card Actions: equal height & no wrapped button text */}
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => openPreview(seg)}
                    className="btn-touch h-10 w-full whitespace-nowrap rounded-full border border-ice-border bg-ice hover:bg-navy hover:text-white text-navy px-4 text-xs font-heading font-bold transition"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    Preview email
                  </button>

                  {canSend && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!attachment?.valid || testSendingSeg === seg}
                        onClick={() => handleSendTest(seg)}
                        className="btn-touch h-10 whitespace-nowrap rounded-full border border-navy/20 bg-white hover:bg-ice text-navy px-3 text-xs font-heading font-bold transition disabled:opacity-50"
                      >
                        {testSendingSeg === seg ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <TestTube2 className="w-3.5 h-3.5 text-teal shrink-0" />
                        )}
                        Send test to me
                      </button>

                      <button
                        type="button"
                        disabled={
                          !attachment?.valid ||
                          effectiveSelected.length === 0 ||
                          Boolean(runningCampaignId)
                        }
                        onClick={() => {
                          setTypedConfirm("");
                          setSendConfirmSeg(seg);
                        }}
                        className="btn-touch h-10 whitespace-nowrap rounded-full bg-gold text-navy hover:bg-gold-light px-3 text-xs font-heading font-extrabold transition disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        Send invitations
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Campaign History */}
      <div className="bg-white rounded-3xl border border-ice-border shadow-soft overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-ice-border flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading font-extrabold text-navy text-base sm:text-lg flex items-center gap-2">
              <Mail className="w-4 h-4 text-teal shrink-0" />
              Campaign History
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable delivery log per segment batch. Click any campaign for recipient-level status &amp; CSV export.
            </p>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-ice-border">
          {campaigns.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              No invitation campaigns created yet.
            </p>
          ) : (
            campaigns.map((c) => (
              <div key={c.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading font-extrabold text-navy">
                    {INVITATION_SEGMENT_META[c.segment].title}
                  </span>
                  <span className="rounded-full bg-ice px-2.5 py-0.5 font-heading font-bold text-navy text-[10px]">
                    {c.status}
                  </span>
                </div>
                <div className="text-slate-600">
                  By {c.createdBy.email} · {new Date(c.createdAt).toLocaleString("en-IN")}
                </div>
                <div className="text-navy font-semibold">
                  Sent {c.counts.sent}/{c.totalCount} · Failed {c.counts.failed} · Skipped{" "}
                  {c.counts.skipped}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openCampaignDetail(c.id)}
                    className="btn-touch h-9 whitespace-nowrap rounded-full bg-ice px-3.5 text-xs font-heading font-bold text-navy"
                  >
                    <Eye className="w-3.5 h-3.5" /> Details
                  </button>
                  {c.counts.failed > 0 && c.status !== "CANCELLED" && canSend && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCampaignAction(
                          c.id,
                          "RETRY_FAILED",
                          `Retry failed rows for ${c.segment}`
                        )
                      }
                      className="btn-touch h-9 whitespace-nowrap rounded-full bg-amber-100 text-amber-900 px-3.5 text-xs font-heading font-bold"
                    >
                      Retry Failed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ice text-navy font-heading uppercase text-[11px]">
              <tr>
                <th className="px-5 py-3">Segment</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ice-border">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No invitation campaigns created yet.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-ice-soft/40">
                    <td className="px-5 py-3.5">
                      <div className="font-heading font-bold text-navy">
                        {INVITATION_SEGMENT_META[c.segment].title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[240px]">
                        {c.subject}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{c.createdBy.email}</td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {new Date(c.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-bold text-emerald-700">
                        {c.counts.sent}/{c.totalCount} sent
                      </span>
                      {c.counts.failed > 0 && (
                        <span className="ml-2 text-red-600 font-semibold">
                          · {c.counts.failed} failed
                        </span>
                      )}
                      {c.counts.skipped > 0 && (
                        <span className="ml-2 text-slate-500">
                          · {c.counts.skipped} skipped
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-ice border border-ice-border px-2.5 py-0.5 font-heading font-bold text-navy text-[10px]">
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      {c.status === "SENDING" && !runningCampaignId && canSend && (
                        <button
                          type="button"
                          onClick={() => runCampaignBatches(c.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-gold text-navy px-3 py-1 font-heading font-bold hover:bg-gold-light"
                        >
                          Resume
                        </button>
                      )}
                      {c.counts.failed > 0 && c.status !== "CANCELLED" && canSend && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCampaignAction(
                              c.id,
                              "RETRY_FAILED",
                              `Retry failed recipients in ${c.segment}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-3 py-1 font-heading font-bold hover:bg-amber-200"
                        >
                          Retry Failed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openCampaignDetail(c.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-ice hover:bg-navy hover:text-white text-navy px-3 py-1 font-heading font-bold transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Details
                      </button>
                      <a
                        href={`/api/admin/email-campaigns/${c.id}?format=csv`}
                        className="inline-flex items-center gap-1 rounded-full border border-ice-border px-3 py-1 font-heading font-bold text-navy hover:bg-ice"
                      >
                        <Download className="w-3.5 h-3.5" /> CSV
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sandboxed Email Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Email Preview — ${INVITATION_SEGMENT_META[previewSegment].title}`}
        maxWidthClass="max-w-3xl"
      >
        {previewLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-teal" />
            Rendering preview...
          </div>
        ) : previewData ? (
          <div className="space-y-4">
            {previewData.warnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 space-y-1">
                {previewData.warnings.map((w) => (
                  <div key={w} className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    {w}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl bg-ice p-3.5 text-xs space-y-1">
              <div>
                <strong className="text-navy">Sample Recipient:</strong>{" "}
                {previewData.sampleRecipient.name} ({previewData.sampleRecipient.regId} ·{" "}
                {CATEGORY_LABELS[previewData.sampleRecipient.category] ||
                  previewData.sampleRecipient.category}
                )
              </div>
              <div>
                <strong className="text-navy">Subject:</strong> {previewData.subject}
              </div>
              <div>
                <strong className="text-navy">Attachment:</strong>{" "}
                {attachment?.fileName || "GEOCON-2026_Schedule.pdf"} (
                {attachment?.sizeLabel || "—"})
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewTab("html")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-heading font-bold ${
                    previewTab === "html"
                      ? "bg-navy text-white"
                      : "bg-ice text-navy"
                  }`}
                >
                  HTML Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("text")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-heading font-bold ${
                    previewTab === "text"
                      ? "bg-navy text-white"
                      : "bg-ice text-navy"
                  }`}
                >
                  Plain-Text Part
                </button>
              </div>

              {previewTab === "html" && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("desktop")}
                    className={`rounded-full px-3 py-1 text-xs font-heading font-bold ${
                      previewViewport === "desktop"
                        ? "bg-teal text-white"
                        : "bg-ice text-navy"
                    }`}
                  >
                    Desktop (640px)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport("mobile")}
                    className={`rounded-full px-3 py-1 text-xs font-heading font-bold ${
                      previewViewport === "mobile"
                        ? "bg-teal text-white"
                        : "bg-ice text-navy"
                    }`}
                  >
                    Mobile (375px)
                  </button>
                </div>
              )}
            </div>

            {previewTab === "html" ? (
              <div className="flex justify-center bg-slate-100 rounded-2xl p-3 border border-ice-border">
                <iframe
                  title="Invitation HTML preview"
                  sandbox=""
                  srcDoc={previewData.html.replace(
                    /src="cid:geocon-logo"/g,
                    'src="/images/brand/geocon-white-520.png"'
                  )}
                  style={{
                    width: previewViewport === "mobile" ? "375px" : "100%",
                    height: "520px",
                  }}
                  className="bg-white rounded-xl border border-ice-border"
                />
              </div>
            ) : (
              <pre className="rounded-2xl bg-slate-900 text-slate-100 p-4 text-xs whitespace-pre-wrap leading-relaxed max-h-[520px] overflow-y-auto">
                {previewData.text}
              </pre>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Send Confirmation Modal */}
      <Modal
        open={Boolean(sendConfirmSeg)}
        onClose={() => setSendConfirmSeg(null)}
        title="Confirm Conference Invitation Dispatch"
        maxWidthClass="max-w-md"
      >
        {sendConfirmSeg && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl bg-ice p-4 border border-ice-border space-y-1.5 text-xs">
              <div>
                <strong className="text-navy">Segment:</strong>{" "}
                {INVITATION_SEGMENT_META[sendConfirmSeg].title}
              </div>
              <div>
                <strong className="text-navy">Recipients:</strong>{" "}
                {getEffectiveSelectedIds(sendConfirmSeg).length} participant(s) (sent to
                account emails)
              </div>
              <div>
                <strong className="text-navy">Attachment:</strong>{" "}
                {attachment?.fileName} ({attachment?.sizeLabel})
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Emails are delivered in batches of {limits?.batchSize ?? 10}. Each recipient&apos;s
                APPROVED status is re-verified immediately before delivery.
              </span>
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-navy mb-1">
                Type <code>SEND</code> to confirm dispatch:
              </label>
              <input
                type="text"
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value.toUpperCase())}
                placeholder="SEND"
                className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm font-mono uppercase focus:border-teal focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSendConfirmSeg(null)}
                className="btn-touch h-10 whitespace-nowrap rounded-full border border-ice-border px-5 text-xs text-navy"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={creatingCampaign || typedConfirm.trim() !== "SEND"}
                onClick={handleConfirmSendCampaign}
                className="btn-touch h-10 whitespace-nowrap rounded-full bg-gold text-navy px-5 text-xs font-heading font-extrabold hover:bg-gold-light disabled:opacity-50"
              >
                {creatingCampaign ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Send className="w-3.5 h-3.5 shrink-0" />
                )}
                Start Sending
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Campaign Detail Modal */}
      <Modal
        open={Boolean(detailData) || detailLoading}
        onClose={() => setDetailData(null)}
        title={
          detailData
            ? `${INVITATION_SEGMENT_META[detailData.campaign.segment].title} — Campaign Details`
            : "Campaign Details"
        }
        maxWidthClass="max-w-4xl"
      >
        {detailLoading && !detailData ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-teal" />
            Loading campaign recipients...
          </div>
        ) : detailData ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-ice rounded-2xl p-4 border border-ice-border">
              <div className="space-y-1">
                <div className="font-heading font-extrabold text-navy text-sm">
                  {detailData.campaign.subject}
                </div>
                <div className="text-slate-600">
                  Sent {detailData.counts.sent} · Failed {detailData.counts.failed} ·
                  Skipped {detailData.counts.skipped} · Pending {detailData.counts.pending}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {detailData.counts.failed > 0 &&
                  detailData.campaign.status !== "CANCELLED" &&
                  canSend && (
                    <button
                      type="button"
                      onClick={() =>
                        handleCampaignAction(
                          detailData.campaign.id,
                          "RETRY_FAILED",
                          "Retry failed campaign recipients"
                        )
                      }
                      className="btn-touch h-9 whitespace-nowrap rounded-full bg-amber-500 text-white px-3.5 text-xs font-heading font-bold"
                    >
                      Retry Failed
                    </button>
                  )}
                <a
                  href={`/api/admin/email-campaigns/${detailData.campaign.id}?format=csv`}
                  className="btn-touch h-9 whitespace-nowrap rounded-full bg-navy text-white px-3.5 text-xs font-heading font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </a>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto border border-ice-border rounded-2xl divide-y divide-ice-border">
              {detailData.recipients.map((r) => (
                <div
                  key={r.id}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-navy">
                      {r.name}{" "}
                      <span className="font-mono text-teal-dark">
                        ({r.registrationCode || r.registrationId})
                      </span>
                    </div>
                    <div className="text-slate-600 truncate">{r.toEmail}</div>
                    {r.lastError && (
                      <div className="text-red-700 mt-0.5">{r.lastError}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-heading font-bold text-[10px] ${
                        r.status === "SENT"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "FAILED"
                            ? "bg-red-100 text-red-800"
                            : r.status === "SKIPPED"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {r.status}
                    </span>
                    {r.sentAt && (
                      <span className="text-[11px] text-slate-500">
                        {new Date(r.sentAt).toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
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

      {/* Send All Approved & Paid Modal */}
      <Modal
        open={sendAllModalOpen}
        onClose={() => setSendAllModalOpen(false)}
        title="Send All Approved Applicant Invitations"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-2xl bg-ice p-4 border border-ice-border space-y-1.5 text-xs">
            <div className="font-heading font-bold text-navy mb-1">
              Remaining Approved &amp; Payment-Completed Recipients:
            </div>
            {segments &&
              INVITATION_SEGMENTS.map((seg) => (
                <div key={seg} className="flex justify-between">
                  <span className="text-slate-600">{INVITATION_SEGMENT_META[seg].title}:</span>
                  <strong className="text-navy">{segments[seg].remainingCount}</strong>
                </div>
              ))}
            <div className="pt-1.5 mt-1.5 border-t border-ice-border flex justify-between font-heading font-extrabold text-navy">
              <span>Total to Dispatch:</span>
              <span className="text-teal-dark">{totalRemainingAllSegments} applicant(s)</span>
            </div>
            <div className="pt-1 text-slate-600">
              <strong>Attachment:</strong> {attachment?.fileName} ({attachment?.sizeLabel})
            </div>
          </div>

          {limits && totalRemainingAllSegments > limits.remainingDailyQuota && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-900">
              Note: Daily remaining quota is <strong>{limits.remainingDailyQuota}</strong> emails. Sending will automatically pause cleanly when reached so you can resume tomorrow.
            </div>
          )}

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              Each participant receives their matching template (Poster, Oral, or Delegate). Payment completion and APPROVED status are re-verified right before each send.
            </span>
          </div>

          {sendAllError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {sendAllError}
            </div>
          )}

          <div>
            <label className="block text-xs font-heading font-bold text-navy mb-1">
              Type <code>SEND</code> to confirm dispatch:
            </label>
            <input
              type="text"
              autoFocus
              value={typedConfirm}
              onChange={(e) => {
                setTypedConfirm(e.target.value.toUpperCase());
                if (sendAllError) setSendAllError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && typedConfirm.trim().toUpperCase() === "SEND" && !creatingCampaign) {
                  e.preventDefault();
                  void handleConfirmSendAll();
                }
              }}
              placeholder="SEND"
              className="w-full rounded-xl border border-ice-border px-3.5 py-2 text-sm font-mono uppercase focus:border-teal focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setSendAllModalOpen(false);
                setSendAllError(null);
              }}
              className="btn-touch h-10 whitespace-nowrap rounded-full border border-ice-border px-5 text-xs text-navy"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                creatingCampaign ||
                typedConfirm.trim().toUpperCase() !== "SEND" ||
                totalRemainingAllSegments === 0
              }
              onClick={() => void handleConfirmSendAll()}
              className="btn-touch h-10 whitespace-nowrap rounded-full bg-gold text-navy px-5 text-xs font-heading font-extrabold hover:bg-gold-light disabled:opacity-50"
            >
              {creatingCampaign ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Send className="w-3.5 h-3.5 shrink-0" />
              )}
              Start All-Segments Send
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
