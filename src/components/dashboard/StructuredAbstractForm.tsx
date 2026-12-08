"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  FileText,
  Info,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  GEOSCIENCE_SYMBOLS,
  ABSTRACT_LIMITS,
  ABSTRACT_MESSAGES,
  FOCAL_THEME_OPTIONS,
} from "@/config/abstract";
import { PosterGuidelinesCard } from "@/components/posters/PosterGuidelinesCard";
import { SITE_CONFIG } from "@/config/site";
import {
  countWords,
  formatAffiliationParts,
  formatAuthorsWithSuperscripts,
  getWordCountTone,
  needsLegacyReEntry,
  normalizeAffiliations,
  normalizeAuthors,
  sanitizePlainText,
  type AbstractAffiliation,
  type AbstractAuthor,
} from "@/lib/abstract-format";
import { abstractSchema, adminAbstractSchema } from "@/lib/validators";
import { apiFetch } from "@/lib/fetch-client";
import { useToast } from "@/components/ui/ToastProvider";

export interface AbstractRecordInput {
  id?: string;
  title: string;
  focalTheme?: string | null;
  authors: unknown;
  affiliations: unknown;
  keywords: string[];
  legacyAuthorsText?: string | null;
  correspondingEmail: string;
  mode: string;
  body: string;
  wordCount?: number;
  editedByAdminAt?: string | null;
}

export interface ProfilePrefillData {
  userId: string;
  name: string;
  email: string;
  institution: string;
  cityCountry: string;
}

function mergeLegacyInstitution(aff: AbstractAffiliation): string {
  const parts = [aff.institution?.trim(), aff.city?.trim(), aff.country?.trim()].filter(
    (s): s is string => Boolean(s)
  );
  if (parts.length <= 1) return parts[0] || "";
  const baseLower = parts[0].toLowerCase();
  const extras = parts.slice(1).filter((p) => !baseLower.includes(p.toLowerCase()));
  return [parts[0], ...extras].join(", ");
}

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

interface DraftSnapshot {
  title: string;
  focalTheme: string;
  affiliations: AbstractAffiliation[];
  authors: AbstractAuthor[];
  keywords: string[];
  correspondingEmail: string;
  mode: "ORAL" | "POSTER";
  body: string;
  savedAt: string;
}

export function StructuredAbstractForm({
  formMode = "user",
  targetUserId,
  profile,
  abstract,
  locked = false,
  deadlineIso,
  submitUrl = "/api/user/abstract",
  submitMethod = "POST",
  onSaved,
  onCancel,
}: {
  formMode?: "user" | "admin";
  targetUserId?: string;
  profile: ProfilePrefillData;
  abstract: AbstractRecordInput | null;
  locked?: boolean;
  deadlineIso?: string;
  submitUrl?: string;
  submitMethod?: "POST" | "PATCH";
  onSaved: () => Promise<void>;
  onCancel?: () => void;
}) {
  const { showToast } = useToast();
  const baseId = useId();

  const storageKey =
    formMode === "user" ? `geocon-abstract-draft-v2-${profile.userId}` : null;

  const isLegacyUnparsed = useMemo(
    () =>
      Boolean(
        abstract &&
          needsLegacyReEntry(abstract.authors, abstract.legacyAuthorsText)
      ),
    [abstract]
  );

  const buildInitialState = useCallback((): DraftSnapshot => {
    const existingAffs = normalizeAffiliations(abstract?.affiliations);
    const existingAuthors = normalizeAuthors(abstract?.authors);

    const affiliations: AbstractAffiliation[] =
      existingAffs.length > 0
        ? existingAffs.map((a, idx) => ({
            id: idx + 1,
            department: a.department || "",
            institution: mergeLegacyInstitution(a),
          }))
        : [
            {
              id: 1,
              department: "",
              institution: formMode === "user" ? profile.institution || "" : "",
            },
          ];

    const authors: AbstractAuthor[] =
      existingAuthors.length > 0
        ? existingAuthors.map((a, idx) => ({
            id: a.id || `author-${idx + 1}`,
            name: a.name,
            affiliationIds: a.affiliationIds.length > 0 ? a.affiliationIds : [1],
            isCorresponding: a.isCorresponding,
          }))
        : [
            {
              id: "author-1",
              name: formMode === "user" ? profile.name || "" : "",
              affiliationIds: [1],
              isCorresponding: true,
            },
          ];

    if (authors.length > 0 && !authors.some((a) => a.isCorresponding)) {
      authors[0].isCorresponding = true;
    }

    return {
      title: abstract?.title || "",
      focalTheme: abstract?.focalTheme || "",
      affiliations,
      authors,
      keywords: Array.isArray(abstract?.keywords) ? abstract.keywords : [],
      correspondingEmail: abstract?.correspondingEmail || profile.email || "",
      mode: abstract?.mode === "POSTER" ? "POSTER" : "ORAL",
      body: abstract?.body || "",
      savedAt: "",
    };
  }, [abstract, formMode, profile.email, profile.institution, profile.name]);

  const initialSnapshot = useMemo(() => buildInitialState(), [buildInitialState]);

  const [title, setTitle] = useState(initialSnapshot.title);
  const [focalTheme, setFocalTheme] = useState(initialSnapshot.focalTheme);
  const [affiliations, setAffiliations] = useState<AbstractAffiliation[]>(
    initialSnapshot.affiliations
  );
  const [authors, setAuthors] = useState<AbstractAuthor[]>(initialSnapshot.authors);
  const [keywords, setKeywords] = useState<string[]>(initialSnapshot.keywords);
  const [keywordInput, setKeywordInput] = useState("");
  const [correspondingEmail, setCorrespondingEmail] = useState(
    initialSnapshot.correspondingEmail
  );
  const [mode, setMode] = useState<"ORAL" | "POSTER">(initialSnapshot.mode);
  const [body, setBody] = useState(initialSnapshot.body);

  const [saving, setSaving] = useState(false);
  const [draftRestoredNotice, setDraftRestoredNotice] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [symbolMenuOpen, setSymbolMenuOpen] = useState(false);
  const [pendingAffRemoval, setPendingAffRemoval] = useState<{
    affId: number;
    affectedNames: string[];
  } | null>(null);

  const bodyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const symbolMenuRef = useRef<HTMLDivElement | null>(null);

  const isDeadlinePassed =
    formMode === "user" && deadlineIso ? Date.now() > Date.parse(deadlineIso) : false;
  const readOnly = formMode === "user" && (locked || isDeadlinePassed);

  // Sync when saved server record updates
  useEffect(() => {
    setTitle(initialSnapshot.title);
    setFocalTheme(initialSnapshot.focalTheme);
    setAffiliations(initialSnapshot.affiliations);
    setAuthors(initialSnapshot.authors);
    setKeywords(initialSnapshot.keywords);
    setCorrespondingEmail(initialSnapshot.correspondingEmail);
    setMode(initialSnapshot.mode);
    setBody(initialSnapshot.body);
    setIsDirty(false);
    setFieldErrors({});
  }, [initialSnapshot]);

  // Restore localStorage draft on mount in user editable mode
  useEffect(() => {
    if (!storageKey || readOnly) return;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<DraftSnapshot>;
      if (!parsed || typeof parsed !== "object") return;

      const hasUsefulDraft =
        (parsed.title && parsed.title !== initialSnapshot.title) ||
        (parsed.focalTheme && parsed.focalTheme !== initialSnapshot.focalTheme) ||
        (parsed.body && parsed.body !== initialSnapshot.body) ||
        (Array.isArray(parsed.authors) &&
          JSON.stringify(parsed.authors) !== JSON.stringify(initialSnapshot.authors)) ||
        (Array.isArray(parsed.affiliations) &&
          JSON.stringify(parsed.affiliations) !==
            JSON.stringify(initialSnapshot.affiliations)) ||
        (Array.isArray(parsed.keywords) &&
          JSON.stringify(parsed.keywords) !== JSON.stringify(initialSnapshot.keywords));

      if (!hasUsefulDraft) return;

      if (typeof parsed.title === "string") setTitle(parsed.title);
      if (typeof parsed.focalTheme === "string") setFocalTheme(parsed.focalTheme);
      if (Array.isArray(parsed.affiliations) && parsed.affiliations.length > 0) {
        setAffiliations(normalizeAffiliations(parsed.affiliations));
      }
      if (Array.isArray(parsed.authors) && parsed.authors.length > 0) {
        setAuthors(normalizeAuthors(parsed.authors));
      }
      if (Array.isArray(parsed.keywords)) setKeywords(parsed.keywords);
      if (typeof parsed.correspondingEmail === "string")
        setCorrespondingEmail(parsed.correspondingEmail);
      if (parsed.mode === "ORAL" || parsed.mode === "POSTER") setMode(parsed.mode);
      if (typeof parsed.body === "string") setBody(parsed.body);
      setDraftRestoredNotice(true);
      setIsDirty(true);
    } catch {
      // Ignore corrupt draft
    }
    // Run intentionally once on mount per user session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, readOnly]);

  // Save draft to localStorage while dirty
  useEffect(() => {
    if (!storageKey || readOnly || !isDirty) return;
    const timer = window.setTimeout(() => {
      try {
        const snapshot: DraftSnapshot = {
          title,
          focalTheme,
          affiliations,
          authors,
          keywords,
          correspondingEmail,
          mode,
          body,
          savedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
      } catch {
        // Storage quota ignored safely
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    storageKey,
    readOnly,
    isDirty,
    title,
    focalTheme,
    affiliations,
    authors,
    keywords,
    correspondingEmail,
    mode,
    body,
  ]);

  // Warn on page leave if unsaved changes exist
  useEffect(() => {
    if (!isDirty || readOnly) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, readOnly]);

  // Auto-grow abstract textarea height smoothly
  useEffect(() => {
    const el = bodyTextareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 220), 620)}px`;
  }, [body]);

  // Close symbol popover on outside click
  useEffect(() => {
    if (!symbolMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        symbolMenuRef.current &&
        !symbolMenuRef.current.contains(e.target as Node)
      ) {
        setSymbolMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [symbolMenuOpen]);

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key] && !Object.keys(prev).some((k) => k.startsWith(`${key}.`))) {
        return prev;
      }
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (k !== key && !k.startsWith(`${key}.`)) next[k] = v;
      }
      return next;
    });
  };

  const discardDraft = () => {
    if (storageKey) {
      window.localStorage.removeItem(storageKey);
    }
    setTitle(initialSnapshot.title);
    setAffiliations(initialSnapshot.affiliations);
    setAuthors(initialSnapshot.authors);
    setKeywords(initialSnapshot.keywords);
    setCorrespondingEmail(initialSnapshot.correspondingEmail);
    setMode(initialSnapshot.mode);
    setBody(initialSnapshot.body);
    setDraftRestoredNotice(false);
    setIsDirty(false);
    setFieldErrors({});
    showToast("Saved server version restored.", "info");
  };

  // Affiliation operations
  const addAffiliation = () => {
    if (readOnly || affiliations.length >= ABSTRACT_LIMITS.maxAffiliations) return;
    markDirty();
    clearFieldError("affiliations");
    setAffiliations((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        department: "",
        institution: "",
      },
    ]);
  };

  const executeAffiliationRemoval = (affId: number) => {
    markDirty();
    clearFieldError("affiliations");
    clearFieldError("authors");

    const remaining = affiliations
      .filter((a) => a.id !== affId)
      .map((a, idx) => ({ ...a, id: idx + 1 }));

    // Build oldId -> newId map
    const idMap = new Map<number, number>();
    let newNum = 1;
    for (const a of affiliations) {
      if (a.id !== affId) {
        idMap.set(a.id, newNum++);
      }
    }

    setAffiliations(remaining);
    setAuthors((prev) =>
      prev.map((author) => ({
        ...author,
        affiliationIds: author.affiliationIds
          .filter((id) => id !== affId)
          .map((id) => idMap.get(id) ?? id)
          .filter((id, idx, arr) => arr.indexOf(id) === idx),
      }))
    );
    setPendingAffRemoval(null);
  };

  const requestRemoveAffiliation = (affId: number) => {
    if (readOnly || affiliations.length <= 1) return;
    const orphanedAuthors = authors
      .filter(
        (a) =>
          a.affiliationIds.includes(affId) && a.affiliationIds.length === 1
      )
      .map((a) => a.name.trim() || "Untitled author");

    if (orphanedAuthors.length > 0) {
      setPendingAffRemoval({ affId, affectedNames: orphanedAuthors });
      return;
    }
    executeAffiliationRemoval(affId);
  };

  const updateAffiliationField = (
    idx: number,
    field: "department" | "institution",
    value: string
  ) => {
    markDirty();
    clearFieldError(`affiliations.${idx}.${field}`);
    clearFieldError(`affiliations.${idx}`);
    setAffiliations((prev) =>
      prev.map((a, i) => (i === idx ? { ...a, [field]: value } : a))
    );
  };

  // Author operations
  const addAuthor = () => {
    if (readOnly || authors.length >= ABSTRACT_LIMITS.maxAuthors) return;
    markDirty();
    clearFieldError("authors");
    const defaultAffId = affiliations[0]?.id ?? 1;
    setAuthors((prev) => [
      ...prev,
      {
        id: createId("author"),
        name: "",
        affiliationIds: [defaultAffId],
        isCorresponding: prev.length === 0,
      },
    ]);
  };

  const removeAuthor = (idx: number) => {
    if (readOnly || authors.length <= 1) return;
    markDirty();
    clearFieldError("authors");
    setAuthors((prev) => {
      const filtered = prev.filter((_, i) => i !== idx);
      if (filtered.length > 0 && !filtered.some((a) => a.isCorresponding)) {
        filtered[0] = { ...filtered[0], isCorresponding: true };
      }
      return filtered;
    });
  };

  const moveAuthor = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (readOnly || targetIdx < 0 || targetIdx >= authors.length) return;
    markDirty();
    setAuthors((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const updateAuthorName = (idx: number, value: string) => {
    markDirty();
    clearFieldError(`authors.${idx}.name`);
    setAuthors((prev) =>
      prev.map((a, i) => (i === idx ? { ...a, name: value } : a))
    );
  };

  const toggleAuthorAffiliation = (authorIdx: number, affId: number) => {
    if (readOnly) return;
    markDirty();
    clearFieldError(`authors.${authorIdx}.affiliationIds`);
    clearFieldError("affiliations");
    setAuthors((prev) =>
      prev.map((author, i) => {
        if (i !== authorIdx) return author;
        const exists = author.affiliationIds.includes(affId);
        const nextIds = exists
          ? author.affiliationIds.filter((id) => id !== affId)
          : [...author.affiliationIds, affId].sort((a, b) => a - b);
        return { ...author, affiliationIds: nextIds };
      })
    );
  };

  const setCorrespondingAuthor = (authorIdx: number) => {
    if (readOnly) return;
    markDirty();
    clearFieldError("authors");
    setAuthors((prev) =>
      prev.map((a, i) => ({ ...a, isCorresponding: i === authorIdx }))
    );
  };

  // Keyword chip helpers
  const tryAddKeyword = (rawToken: string) => {
    const cleaned = sanitizePlainText(rawToken).replace(/,+$/g, "").trim();
    if (!cleaned) return;
    if (keywords.length >= ABSTRACT_LIMITS.maxKeywords) {
      showToast(
        `Maximum ${ABSTRACT_LIMITS.maxKeywords} keywords allowed.`,
        "error"
      );
      return;
    }
    if (cleaned.length < ABSTRACT_LIMITS.keywordMinLength) {
      showToast(
        `Keyword must be at least ${ABSTRACT_LIMITS.keywordMinLength} characters.`,
        "error"
      );
      return;
    }
    if (cleaned.length > ABSTRACT_LIMITS.keywordMaxLength) {
      showToast(
        `Keyword cannot exceed ${ABSTRACT_LIMITS.keywordMaxLength} characters.`,
        "error"
      );
      return;
    }
    const lower = cleaned.toLowerCase();
    if (keywords.some((k) => k.toLowerCase() === lower)) {
      setKeywordInput("");
      return;
    }
    markDirty();
    clearFieldError("keywords");
    setKeywords((prev) => [...prev, cleaned]);
    setKeywordInput("");
  };

  const removeKeyword = (idx: number) => {
    if (readOnly) return;
    markDirty();
    clearFieldError("keywords");
    setKeywords((prev) => prev.filter((_, i) => i !== idx));
  };

  // Plain-text paste & symbol insertion for abstract body
  const handleBodyPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const plain = e.clipboardData?.getData("text/plain");
    if (typeof plain !== "string") return;
    e.preventDefault();
    const cleaned = sanitizePlainText(plain);
    const el = bodyTextareaRef.current;
    if (!el) {
      markDirty();
      setBody((prev) => `${prev}${cleaned}`);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const nextValue = body.slice(0, start) + cleaned + body.slice(end);
    markDirty();
    clearFieldError("body");
    setBody(nextValue);
    requestAnimationFrame(() => {
      const pos = start + cleaned.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const insertSymbol = (symbol: string) => {
    if (readOnly) return;
    const el = bodyTextareaRef.current;
    markDirty();
    clearFieldError("body");
    if (!el) {
      setBody((prev) => `${prev}${symbol}`);
      setSymbolMenuOpen(false);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const nextValue = body.slice(0, start) + symbol + body.slice(end);
    setBody(nextValue);
    setSymbolMenuOpen(false);
    requestAnimationFrame(() => {
      const pos = start + symbol.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  // Derived counters & Live Preview data
  const words = useMemo(() => countWords(body), [body]);
  const wordTone = useMemo(() => getWordCountTone(words), [words]);
  const previewAuthorsText = useMemo(
    () => formatAuthorsWithSuperscripts(authors),
    [authors]
  );
  const normalizedPreviewAffs = useMemo(
    () =>
      affiliations
        .map((a) => ({
          id: a.id,
          parts: formatAffiliationParts(a),
        }))
        .filter((a) => a.parts.lines.length > 0),
    [affiliations]
  );
  const bodyParagraphs = useMemo(
    () =>
      sanitizePlainText(body)
        .split(/\n{2,}/)
        .map((p) => p.replace(/\n+/g, " ").trim())
        .filter(Boolean),
    [body]
  );

  const focusErrorTarget = (firstPathKey: string) => {
    const candidates = [
      `field-${baseId}-${firstPathKey}`,
      `field-${baseId}-${firstPathKey.split(".").slice(0, 2).join(".")}`,
      `field-${baseId}-${firstPathKey.split(".")[0]}`,
    ];
    for (const id of candidates) {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if ("focus" in el && typeof (el as HTMLElement).focus === "function") {
          (el as HTMLElement).focus();
        }
        break;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || saving) return;

    // Commit any typed but not-yet-tagged keyword cleanly on Save
    const finalKeywords = [...keywords];
    if (keywordInput.trim()) {
      const pendingKw = sanitizePlainText(keywordInput).replace(/,+$/g, "").trim();
      if (
        pendingKw &&
        finalKeywords.length < ABSTRACT_LIMITS.maxKeywords &&
        !finalKeywords.some((k) => k.toLowerCase() === pendingKw.toLowerCase())
      ) {
        finalKeywords.push(pendingKw);
        setKeywords(finalKeywords);
        setKeywordInput("");
      }
    }

    const payload = {
      title: sanitizePlainText(title),
      focalTheme: focalTheme.trim() || (formMode === "admin" ? null : ""),
      affiliations: affiliations.map((a, idx) => ({
        id: idx + 1,
        department: sanitizePlainText(a.department || "") || undefined,
        institution: sanitizePlainText(a.institution || ""),
      })),
      authors: authors.map((a, idx) => ({
        id: a.id || `author-${idx + 1}`,
        name: sanitizePlainText(a.name || ""),
        affiliationIds: a.affiliationIds,
        isCorresponding: a.isCorresponding,
      })),
      keywords: finalKeywords,
      correspondingEmail: correspondingEmail.trim().toLowerCase(),
      mode,
      body: sanitizePlainText(body),
    };

    const parsed = (
      formMode === "admin" ? adminAbstractSchema : abstractSchema
    ).safeParse(payload);
    if (!parsed.success) {
      const errMap: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!errMap[key]) errMap[key] = issue.message;
      }
      setFieldErrors(errMap);
      const firstKey = Object.keys(errMap)[0];
      const firstMsg = errMap[firstKey] || "Please correct the highlighted fields.";
      showToast(firstMsg, "error");
      if (firstKey) {
        requestAnimationFrame(() => focusErrorTarget(firstKey));
      }
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const bodyPayload =
        formMode === "admin" && targetUserId
          ? { ...parsed.data, userId: targetUserId }
          : parsed.data;

      const res = await apiFetch(submitUrl, {
        method: submitMethod,
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Unable to save abstract";
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          setFieldErrors(data.fieldErrors);
        }
        showToast(msg, "error");
        return;
      }

      if (storageKey) {
        window.localStorage.removeItem(storageKey);
      }
      setDraftRestoredNotice(false);
      setIsDirty(false);
      showToast(data.message || "Abstract saved successfully.", "success");
      await onSaved();
    } catch {
      showToast("Network error while saving abstract.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id={formMode === "user" ? "abstract-section" : undefined}
      className={
        formMode === "user"
          ? "scroll-mt-24 bg-white rounded-3xl p-4 sm:p-8 border border-ice-border shadow-soft space-y-6"
          : "space-y-6"
      }
    >
      {formMode === "user" ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-ice flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-teal" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-heading font-extrabold text-navy">
                Abstract Submission
              </h2>
              <p className="text-xs text-slate-500">
                {ABSTRACT_MESSAGES.lockPolicy}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-ice px-3.5 py-1.5 text-xs font-heading font-bold text-navy border border-ice-border">
            {words} / {ABSTRACT_LIMITS.softWordTarget} words
          </span>
        </div>
      ) : (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Secretariat Abstract Correction Tool:</strong> Edits saved here
            update the participant&apos;s stored record and the Abstract Volume PDF
            immediately (even on locked registrations). No automatic email is sent to
            the participant.
          </div>
        </div>
      )}

      {/* Lock / Deadline Notice */}
      {formMode === "user" && locked && (
        <div className="rounded-2xl bg-ice border border-ice-border p-4 flex items-start gap-3 text-sm text-navy">
          <Lock className="w-5 h-5 text-gold-dark shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-heading font-bold">Registration Locked</div>
            <p className="text-xs sm:text-sm text-slate-700">
              {SITE_CONFIG.submissionLockedMessage}
            </p>
          </div>
        </div>
      )}

      {formMode === "user" && !locked && isDeadlinePassed && (
        <div className="rounded-2xl bg-amber-50 border border-gold p-4 flex items-start gap-3 text-sm text-amber-950">
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Submission Deadline Closed:</strong> Abstract submissions and
            edits are now locked in read-only mode.
          </div>
        </div>
      )}

      {/* LocalStorage Draft Restored Notice */}
      {draftRestoredNotice && !readOnly && (
        <div className="rounded-2xl bg-sky-50 border border-sky-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-sky-950">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-700 shrink-0" />
            <span>{ABSTRACT_MESSAGES.draftRestored}</span>
          </div>
          <button
            type="button"
            onClick={discardDraft}
            className="inline-flex items-center gap-1 rounded-full bg-white border border-sky-300 px-3 py-1 text-xs font-heading font-bold text-sky-900 hover:bg-sky-100 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Discard Draft
          </button>
        </div>
      )}

      {/* Unparseable Legacy Read-Only Warning */}
      {isLegacyUnparsed && abstract?.legacyAuthorsText && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 space-y-2 text-xs sm:text-sm text-amber-950">
          <div className="flex items-center gap-2 font-heading font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{ABSTRACT_MESSAGES.legacyAuthorsBanner}</span>
          </div>
          <div className="rounded-xl bg-white/90 border border-amber-200 px-3.5 py-2.5 font-mono text-xs text-slate-700 break-words">
            {abstract.legacyAuthorsText}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* 1. Title */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`field-${baseId}-title`}
              className="text-xs font-heading font-bold uppercase tracking-wider text-navy"
            >
              1. Abstract Title *
            </label>
            <div className="flex items-center gap-2">
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    clearFieldError("title");
                    setTitle((t) => t.toUpperCase());
                  }}
                  className="text-[11px] font-heading font-bold text-teal hover:text-navy underline underline-offset-2"
                >
                  Convert to UPPERCASE
                </button>
              )}
              <span className="text-[11px] text-slate-500">
                {title.trim().length} / {ABSTRACT_LIMITS.titleMax}
              </span>
            </div>
          </div>

          <input
            id={`field-${baseId}-title`}
            type="text"
            disabled={readOnly}
            maxLength={ABSTRACT_LIMITS.titleMax}
            value={title}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={
              fieldErrors.title ? `err-${baseId}-title` : undefined
            }
            onChange={(e) => {
              markDirty();
              clearFieldError("title");
              setTitle(e.target.value);
            }}
            placeholder="Enter the full research abstract title"
            className={`w-full rounded-xl border px-4 py-3 text-sm bg-white disabled:bg-slate-100 focus:outline-none ${
              fieldErrors.title
                ? "border-red-500 focus:border-red-600"
                : "border-ice-border focus:border-teal"
            }`}
          />
          {fieldErrors.title && (
            <p
              id={`err-${baseId}-title`}
              className="text-xs font-medium text-red-600 flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.title}
            </p>
          )}
        </section>

        {/* Focal Theme */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`field-${baseId}-focalTheme`}
              className="text-xs font-heading font-bold uppercase tracking-wider text-navy"
            >
              Focal Theme {formMode === "user" ? "*" : "(Optional for legacy abstracts)"}
            </label>
            <span className="text-[11px] text-slate-500">9 Conference Themes</span>
          </div>
          <select
            id={`field-${baseId}-focalTheme`}
            disabled={readOnly}
            value={focalTheme}
            aria-invalid={Boolean(fieldErrors.focalTheme)}
            aria-describedby={
              fieldErrors.focalTheme ? `err-${baseId}-focalTheme` : undefined
            }
            onChange={(e) => {
              markDirty();
              clearFieldError("focalTheme");
              setFocalTheme(e.target.value);
            }}
            className={`w-full rounded-xl border px-4 py-3 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none ${
              fieldErrors.focalTheme
                ? "border-red-500 focus:border-red-600"
                : "border-ice-border focus:border-teal"
            }`}
          >
            <option value="">
              {readOnly && abstract
                ? "nil (Submitted before Focal Theme field was added)"
                : formMode === "admin"
                  ? "nil (Unassigned / keep blank for legacy abstract)"
                  : "— Select Focal Theme (Theme 1 to Theme 9) —"}
            </option>
            {FOCAL_THEME_OPTIONS.map((themeOption) => (
              <option key={themeOption} value={themeOption}>
                {themeOption}
              </option>
            ))}
          </select>
          {fieldErrors.focalTheme && (
            <p
              id={`err-${baseId}-focalTheme`}
              className="text-xs font-medium text-red-600 flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.focalTheme}
            </p>
          )}
        </section>

        {/* 2. Affiliations */}
        <section
          id={`field-${baseId}-affiliations`}
          className="rounded-2xl border border-ice-border bg-ice-soft/60 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal shrink-0" />
              <div>
                <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                  2. Affiliations ({affiliations.length} /{" "}
                  {ABSTRACT_LIMITS.maxAffiliations}) *
                </h3>
                <p className="text-[11px] text-slate-600">
                  Add each unique institution once, then link authors below using its
                  number.
                </p>
              </div>
            </div>

            {!readOnly && (
              <button
                type="button"
                disabled={affiliations.length >= ABSTRACT_LIMITS.maxAffiliations}
                onClick={addAffiliation}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white border border-ice-border hover:border-teal text-navy px-3.5 py-2 text-xs font-heading font-bold transition disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5 text-teal" /> Add affiliation
              </button>
            )}
          </div>

          {fieldErrors.affiliations && (
            <p className="text-xs font-medium text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.affiliations}
            </p>
          )}

          {/* Confirmation warning if deleting an affiliation would leave an author unaffiliated */}
          {pendingAffRemoval && (
            <div className="rounded-xl bg-amber-50 border border-amber-400 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <div className="space-y-0.5">
                <div className="font-heading font-bold">
                  Remove Affiliation #{pendingAffRemoval.affId}?
                </div>
                <p>
                  {pendingAffRemoval.affectedNames.join(", ")} will be left with no
                  affiliation and will require a remaining affiliation assigned before
                  saving.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAffRemoval(null)}
                  className="rounded-full bg-white border border-amber-300 px-3 py-1 font-heading font-bold text-amber-900 hover:bg-amber-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    executeAffiliationRemoval(pendingAffRemoval.affId)
                  }
                  className="rounded-full bg-red-600 px-3 py-1 font-heading font-bold text-white hover:bg-red-700"
                >
                  Remove anyway
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {affiliations.map((aff, idx) => {
              const cardErr = fieldErrors[`affiliations.${idx}`];
              const instErr = fieldErrors[`affiliations.${idx}.institution`];
              const deptErr = fieldErrors[`affiliations.${idx}.department`];

              return (
                <div
                  key={`aff-${aff.id}`}
                  className={`rounded-xl bg-white border p-3.5 sm:p-4 space-y-3 ${
                    cardErr || instErr
                      ? "border-red-400"
                      : "border-ice-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-navy text-white px-2.5 py-0.5 text-[11px] font-heading font-bold">
                      Affiliation #{aff.id}
                    </span>

                    {!readOnly && affiliations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => requestRemoveAffiliation(aff.id)}
                        aria-label={`Remove affiliation ${aff.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 text-red-600 hover:bg-red-50 px-2.5 py-1 text-[11px] font-heading font-bold transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`field-${baseId}-affiliations-${idx}-department`}
                        className="block text-[11px] font-heading font-bold text-slate-600 mb-1"
                      >
                        Department / Division (Optional)
                      </label>
                      <input
                        id={`field-${baseId}-affiliations-${idx}-department`}
                        type="text"
                        disabled={readOnly}
                        maxLength={ABSTRACT_LIMITS.affiliationDeptMax}
                        value={aff.department || ""}
                        onChange={(e) =>
                          updateAffiliationField(idx, "department", e.target.value)
                        }
                        placeholder="Department / Division"
                        className="w-full rounded-lg border border-ice-border px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:border-teal focus:outline-none"
                      />
                      {deptErr && (
                        <p className="text-[11px] text-red-600 mt-1">{deptErr}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`field-${baseId}-affiliations-${idx}-institution`}
                        className="block text-[11px] font-heading font-bold text-slate-600 mb-1"
                      >
                        Institution / Organisation *
                      </label>
                      <input
                        id={`field-${baseId}-affiliations-${idx}-institution`}
                        type="text"
                        disabled={readOnly}
                        maxLength={ABSTRACT_LIMITS.affiliationInstMax}
                        value={aff.institution}
                        aria-invalid={Boolean(instErr)}
                        onChange={(e) =>
                          updateAffiliationField(idx, "institution", e.target.value)
                        }
                        placeholder="Institution / Organisation, Place"
                        className={`w-full rounded-lg border px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:outline-none ${
                          instErr
                            ? "border-red-500 focus:border-red-600"
                            : "border-ice-border focus:border-teal"
                        }`}
                      />
                      {instErr && (
                        <p className="text-[11px] text-red-600 mt-1">{instErr}</p>
                      )}
                    </div>
                  </div>

                  {cardErr && (
                    <p className="text-xs font-medium text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {cardErr}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!readOnly && (
            <button
              type="button"
              disabled={affiliations.length >= ABSTRACT_LIMITS.maxAffiliations}
              onClick={addAffiliation}
              className="sm:hidden w-full rounded-xl border-2 border-dashed border-teal/50 bg-white py-2.5 text-xs font-heading font-bold text-navy flex items-center justify-center gap-1.5 hover:bg-ice disabled:opacity-50"
            >
              <Plus className="w-4 h-4 text-teal" /> Add affiliation
            </button>
          )}
        </section>

        {/* 3. Authors */}
        <section
          id={`field-${baseId}-authors`}
          className="rounded-2xl border border-ice-border bg-ice-soft/60 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-teal shrink-0" />
              <div>
                <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                  3. Authors ({authors.length} / {ABSTRACT_LIMITS.maxAuthors}) *
                </h3>
                <p className="text-[11px] text-slate-600">
                  Link each author to their affiliation number(s) and select one
                  corresponding author (*).
                </p>
              </div>
            </div>

            {!readOnly && (
              <button
                type="button"
                disabled={authors.length >= ABSTRACT_LIMITS.maxAuthors}
                onClick={addAuthor}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white border border-ice-border hover:border-teal text-navy px-3.5 py-2 text-xs font-heading font-bold transition disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5 text-teal" /> Add author
              </button>
            )}
          </div>

          {fieldErrors.authors && (
            <p className="text-xs font-medium text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.authors}
            </p>
          )}

          <div className="space-y-3">
            {authors.map((author, idx) => {
              const nameErr = fieldErrors[`authors.${idx}.name`];
              const affErr = fieldErrors[`authors.${idx}.affiliationIds`];

              return (
                <div
                  key={author.id}
                  className={`rounded-xl bg-white border p-3.5 sm:p-4 space-y-3 ${
                    nameErr || affErr ? "border-red-400" : "border-ice-border"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-heading font-bold text-navy">
                      Author {idx + 1}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {!readOnly && authors.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveAuthor(idx, -1)}
                            aria-label={`Move author ${idx + 1} up`}
                            className="p-1.5 rounded-lg border border-ice-border text-navy hover:bg-ice disabled:opacity-35"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === authors.length - 1}
                            onClick={() => moveAuthor(idx, 1)}
                            aria-label={`Move author ${idx + 1} down`}
                            className="p-1.5 rounded-lg border border-ice-border text-navy hover:bg-ice disabled:opacity-35"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeAuthor(idx)}
                            aria-label={`Remove author ${idx + 1}`}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 text-red-600 hover:bg-red-50 px-2.5 py-1 text-[11px] font-heading font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                    <div className="lg:col-span-5">
                      <label
                        htmlFor={`field-${baseId}-authors-${idx}-name`}
                        className="block text-[11px] font-heading font-bold text-slate-600 mb-1"
                      >
                        Author Name *
                      </label>
                      <input
                        id={`field-${baseId}-authors-${idx}-name`}
                        type="text"
                        disabled={readOnly}
                        maxLength={ABSTRACT_LIMITS.authorNameMax}
                        value={author.name}
                        aria-invalid={Boolean(nameErr)}
                        onChange={(e) => updateAuthorName(idx, e.target.value)}
                        placeholder="Full name as printed in Abstract Volume"
                        className={`w-full rounded-lg border px-3 py-2 text-sm bg-white disabled:bg-slate-100 focus:outline-none ${
                          nameErr
                            ? "border-red-500 focus:border-red-600"
                            : "border-ice-border focus:border-teal"
                        }`}
                      />
                      {nameErr && (
                        <p className="text-[11px] text-red-600 mt-1">{nameErr}</p>
                      )}
                    </div>

                    <div
                      id={`field-${baseId}-authors-${idx}-affiliationIds`}
                      className="lg:col-span-4"
                    >
                      <span className="block text-[11px] font-heading font-bold text-slate-600 mb-1">
                        Affiliation Number(s) *
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {affiliations.map((aff) => {
                          const selected = author.affiliationIds.includes(aff.id);
                          const labelInst =
                            aff.institution.trim() || `Affiliation ${aff.id}`;
                          return (
                            <button
                              key={aff.id}
                              type="button"
                              disabled={readOnly}
                              title={labelInst}
                              aria-pressed={selected}
                              onClick={() =>
                                toggleAuthorAffiliation(idx, aff.id)
                              }
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-heading font-bold transition ${
                                selected
                                  ? "bg-navy border-navy text-white"
                                  : "bg-ice-soft border-ice-border text-navy hover:border-teal"
                              }`}
                            >
                              {selected && <Check className="w-3 h-3 text-gold" />}
                              <span>#{aff.id}</span>
                              <span className="max-w-[110px] truncate font-normal text-[11px] opacity-85">
                                {labelInst}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {affErr && (
                        <p className="text-[11px] text-red-600 mt-1">{affErr}</p>
                      )}
                    </div>

                    <div className="lg:col-span-3 lg:pt-5">
                      <label className="inline-flex items-center gap-2 cursor-pointer rounded-xl border border-ice-border px-3 py-2 bg-ice-soft hover:bg-ice text-xs font-heading font-bold text-navy w-full">
                        <input
                          type="radio"
                          name={`corresponding-author-${baseId}`}
                          disabled={readOnly}
                          checked={author.isCorresponding}
                          onChange={() => setCorrespondingAuthor(idx)}
                          className="accent-teal w-4 h-4"
                        />
                        <span>Corresponding author *</span>
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {!readOnly && (
            <button
              type="button"
              disabled={authors.length >= ABSTRACT_LIMITS.maxAuthors}
              onClick={addAuthor}
              className="sm:hidden w-full rounded-xl border-2 border-dashed border-teal/50 bg-white py-2.5 text-xs font-heading font-bold text-navy flex items-center justify-center gap-1.5 hover:bg-ice disabled:opacity-50"
            >
              <Plus className="w-4 h-4 text-teal" /> Add author
            </button>
          )}
        </section>

        {/* 4 & 5. Corresponding Email + Presentation Mode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <section className="space-y-1.5">
            <label
              htmlFor={`field-${baseId}-correspondingEmail`}
              className="block text-xs font-heading font-bold uppercase tracking-wider text-navy"
            >
              4. Corresponding Author&apos;s E-mail ID *
            </label>
            <input
              id={`field-${baseId}-correspondingEmail`}
              type="email"
              disabled={readOnly}
              value={correspondingEmail}
              aria-invalid={Boolean(fieldErrors.correspondingEmail)}
              aria-describedby={
                fieldErrors.correspondingEmail
                  ? `err-${baseId}-correspondingEmail`
                  : undefined
              }
              onChange={(e) => {
                markDirty();
                clearFieldError("correspondingEmail");
                setCorrespondingEmail(e.target.value);
              }}
              placeholder="name@institution.edu"
              className={`w-full rounded-xl border px-4 py-3 text-sm bg-white disabled:bg-slate-100 focus:outline-none ${
                fieldErrors.correspondingEmail
                  ? "border-red-500 focus:border-red-600"
                  : "border-ice-border focus:border-teal"
              }`}
            />
            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-teal shrink-0" />
              {ABSTRACT_MESSAGES.emailNotice}
            </p>
            {fieldErrors.correspondingEmail && (
              <p
                id={`err-${baseId}-correspondingEmail`}
                className="text-xs font-medium text-red-600 flex items-center gap-1"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {fieldErrors.correspondingEmail}
              </p>
            )}
          </section>

          <section className="space-y-1.5">
            <span className="block text-xs font-heading font-bold uppercase tracking-wider text-navy">
              5. Presentation Mode *
            </span>
            <div
              id={`field-${baseId}-mode`}
              role="radiogroup"
              aria-label="Presentation mode"
              className="grid grid-cols-2 gap-3"
            >
              {(["ORAL", "POSTER"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={mode === option}
                  disabled={readOnly}
                  onClick={() => {
                    markDirty();
                    clearFieldError("mode");
                    setMode(option);
                  }}
                  className={`rounded-xl border px-4 py-3 text-xs font-heading font-bold transition ${
                    mode === option
                      ? "border-navy bg-navy text-white shadow-soft"
                      : "border-ice-border bg-ice-soft text-navy hover:bg-ice"
                  }`}
                >
                  {option === "ORAL"
                    ? "Oral Presentation"
                    : "Poster Presentation"}
                </button>
              ))}
            </div>
            {fieldErrors.mode && (
              <p className="text-xs font-medium text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {fieldErrors.mode}
              </p>
            )}
            {mode === "POSTER" && <PosterGuidelinesCard variant="inline" />}
          </section>
        </div>

        {/* 6. Abstract Text */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`field-${baseId}-body`}
              className="text-xs font-heading font-bold uppercase tracking-wider text-navy"
            >
              6. Abstract Text (~{ABSTRACT_LIMITS.softWordTarget} words) *
            </label>

            <div className="flex items-center gap-2">
              {!readOnly && (
                <div ref={symbolMenuRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={symbolMenuOpen}
                    onClick={() => setSymbolMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full bg-ice border border-ice-border hover:border-teal px-3 py-1 text-xs font-heading font-bold text-navy transition"
                  >
                    <span>Insert Symbol</span>
                    <ChevronDown className="w-3.5 h-3.5 text-teal" />
                  </button>

                  {symbolMenuOpen && (
                    <div
                      role="dialog"
                      aria-label="Insert scientific symbol"
                      className="absolute right-0 mt-1.5 z-30 w-64 rounded-2xl bg-white border border-ice-border shadow-card p-3 space-y-2"
                    >
                      <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-500">
                        Geoscience Symbols
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {GEOSCIENCE_SYMBOLS.map((item) => (
                          <button
                            key={item.symbol}
                            type="button"
                            title={item.label}
                            onClick={() => insertSymbol(item.symbol)}
                            className="h-8 rounded-lg border border-ice-border bg-ice-soft hover:bg-navy hover:text-white text-sm font-semibold transition"
                          >
                            {item.symbol}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                  wordTone.tone === "red"
                    ? "bg-red-50 text-red-700 border-red-300"
                    : wordTone.tone === "amber"
                      ? "bg-amber-50 text-amber-800 border-amber-300"
                      : "bg-ice text-navy border-ice-border"
                }`}
              >
                {words} words
              </span>
            </div>
          </div>

          <textarea
            ref={bodyTextareaRef}
            id={`field-${baseId}-body`}
            rows={9}
            disabled={readOnly}
            value={body}
            aria-invalid={Boolean(fieldErrors.body)}
            aria-describedby={
              fieldErrors.body ? `err-${baseId}-body` : `hint-${baseId}-body`
            }
            onPaste={handleBodyPaste}
            onChange={(e) => {
              markDirty();
              clearFieldError("body");
              setBody(e.target.value);
            }}
            placeholder="Write or paste plain text for your research abstract. Use blank lines between paragraphs."
            className={`w-full rounded-2xl border px-4 py-3 text-sm leading-relaxed bg-white disabled:bg-slate-100 focus:outline-none ${
              fieldErrors.body
                ? "border-red-500 focus:border-red-600"
                : "border-ice-border focus:border-teal"
            }`}
          />

          <p id={`hint-${baseId}-body`} className="text-[11px] text-slate-500">
            {wordTone.helper}
          </p>

          {fieldErrors.body && (
            <p
              id={`err-${baseId}-body`}
              className="text-xs font-medium text-red-600 flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.body}
            </p>
          )}
        </section>

        {/* 7. Keywords */}
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`field-${baseId}-keywords`}
              className="text-xs font-heading font-bold uppercase tracking-wider text-navy flex items-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5 text-teal" />
              <span>
                7. Keywords ({keywords.length} of {ABSTRACT_LIMITS.minKeywords}–
                {ABSTRACT_LIMITS.maxKeywords})
                {ABSTRACT_LIMITS.keywordsRequired ? " *" : ""}
              </span>
            </label>
            <span className="text-[11px] text-slate-500">
              Press Enter or comma to add · Backspace removes last
            </span>
          </div>

          <div
            className={`rounded-xl border bg-white px-3 py-2.5 flex flex-wrap items-center gap-2 ${
              fieldErrors.keywords ? "border-red-500" : "border-ice-border"
            }`}
          >
            {keywords.map((kw, idx) => (
              <span
                key={`${kw}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-ice border border-ice-border px-3 py-1 text-xs font-medium text-navy"
              >
                <span>{kw}</span>
                {!readOnly && (
                  <button
                    type="button"
                    aria-label={`Remove keyword ${kw}`}
                    onClick={() => removeKeyword(idx)}
                    className="text-slate-500 hover:text-red-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ))}

            {!readOnly && keywords.length < ABSTRACT_LIMITS.maxKeywords && (
              <input
                id={`field-${baseId}-keywords`}
                type="text"
                maxLength={ABSTRACT_LIMITS.keywordMaxLength}
                value={keywordInput}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes(",")) {
                    const segments = val.split(",");
                    for (let i = 0; i < segments.length - 1; i++) {
                      tryAddKeyword(segments[i]);
                    }
                    setKeywordInput(segments[segments.length - 1]);
                  } else {
                    setKeywordInput(val);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    tryAddKeyword(keywordInput);
                  } else if (
                    e.key === "Backspace" &&
                    keywordInput.length === 0 &&
                    keywords.length > 0
                  ) {
                    e.preventDefault();
                    removeKeyword(keywords.length - 1);
                  }
                }}
                onBlur={() => {
                  if (keywordInput.trim()) tryAddKeyword(keywordInput);
                }}
                placeholder="Type keyword and press Enter"
                className="flex-1 min-w-[180px] text-sm bg-transparent py-1 focus:outline-none"
              />
            )}
          </div>

          {fieldErrors.keywords && (
            <p className="text-xs font-medium text-red-600 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {fieldErrors.keywords}
            </p>
          )}
        </section>

        {/* 8. Live Preview */}
        <section className="rounded-2xl border border-ice-border bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ice-border">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal" />
              <h3 className="text-xs font-heading font-bold uppercase tracking-wider text-navy">
                8. Live Abstract Volume Preview
              </h3>
            </div>
            <span className="text-[11px] font-heading font-bold text-slate-500">
              {mode} PRESENTATION
            </span>
          </div>

          <div className="rounded-xl bg-ice-soft/40 border border-ice-border/70 p-4 sm:p-6 font-serif space-y-3 text-slate-900">
            {(focalTheme || abstract) && (
              <div className="text-center font-sans text-[11px] font-semibold uppercase tracking-wide text-teal-dark">
                {focalTheme || "Focal Theme: nil"}
              </div>
            )}
            <div className="text-center font-bold text-base sm:text-lg leading-snug text-navy">
              {title.trim() || "Abstract Title Preview"}
            </div>

            <div className="text-center text-sm font-bold text-slate-800">
              {previewAuthorsText || "Author list preview"}
            </div>

            {normalizedPreviewAffs.length > 0 && (
              <div className="space-y-1.5 text-center text-xs text-slate-700 leading-snug">
                {normalizedPreviewAffs.map((aff) => (
                  <div key={aff.id}>
                    {aff.parts.lines.map((line, lineIdx) => (
                      <div key={`${aff.id}-${lineIdx}`}>
                        {lineIdx === 0 && (
                          <sup className="font-semibold mr-0.5">{aff.id}</sup>
                        )}
                        {line}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            <div className="text-center text-xs text-blue-700 underline">
              *Corresponding author E-mail: {correspondingEmail.trim() || profile.email}
            </div>

            <div className="pt-2 space-y-2 text-xs sm:text-sm text-justify leading-relaxed text-slate-800">
              {bodyParagraphs.length > 0 ? (
                bodyParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
              ) : (
                <p className="italic text-slate-400 text-center">
                  Your formatted abstract paragraphs will appear here...
                </p>
              )}
            </div>

            {keywords.length > 0 && (
              <p className="text-xs sm:text-sm pt-1 text-slate-800">
                <strong className="italic">Keywords:</strong> {keywords.join(", ")}
              </p>
            )}
          </div>
        </section>

        {/* Actions (Sticky Bottom on Mobile in User Mode) */}
        {!readOnly && (
          <div className="sticky bottom-0 z-20 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 sm:py-0 bg-white/95 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none border-t sm:border-t-0 border-ice-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="submit"
                disabled={saving}
                className="btn-touch flex-1 sm:flex-none rounded-full bg-navy text-white px-7 py-3 text-sm font-heading font-bold hover:bg-navy-light transition disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving Abstract...
                  </>
                ) : formMode === "admin" ? (
                  <>
                    <Save className="w-4 h-4 text-gold" /> Save Secretariat Correction
                  </>
                ) : abstract ? (
                  <>
                    <Save className="w-4 h-4 text-gold" /> Update Abstract
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold" /> Save Abstract
                  </>
                )}
              </button>

              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="btn-touch rounded-full border border-ice-border px-5 py-3 text-sm font-heading font-bold text-navy hover:bg-ice"
                >
                  Cancel
                </button>
              )}
            </div>

            {formMode === "user" && isDirty && (
              <span className="text-[11px] text-slate-500">
                Draft auto-saved locally
              </span>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
