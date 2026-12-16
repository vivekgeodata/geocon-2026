import crypto from "crypto";
import fs from "fs";
import path from "path";
import { PDFDocument } from "pdf-lib";
import { INVITATION_CONFIG } from "@/config/invitations";

export interface ScheduleAttachmentMeta {
  valid: boolean;
  error?: string;
  fileName: string;
  sizeBytes: number;
  sizeLabel: string;
  modifiedAt: string | null;
  pageCount: number | null;
  sha256: string | null;
}

export interface ValidatedScheduleAttachment {
  buffer: Buffer;
  meta: ScheduleAttachmentMeta & {
    valid: true;
    modifiedAt: string;
    pageCount: number;
    sha256: string;
  };
}

function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function getSchedulePdfAbsolutePath(): string {
  // Explicit static path literal ensures Next.js Output File Tracing includes this exact file cleanly.
  return path.join(process.cwd(), "assets", "email", "GEOCON-2026_Schedule.pdf");
}

export async function loadAndValidateScheduleAttachment(): Promise<{
  buffer: Buffer | null;
  meta: ScheduleAttachmentMeta;
}> {
  const absPath = getSchedulePdfAbsolutePath();
  const fileName = INVITATION_CONFIG.schedulePdfAttachmentName;

  if (!fs.existsSync(absPath)) {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: `Schedule PDF not found at /${INVITATION_CONFIG.schedulePdfPrivateRelPath}.`,
        fileName,
        sizeBytes: 0,
        sizeLabel: "0 B",
        modifiedAt: null,
        pageCount: null,
        sha256: null,
      },
    };
  }

  let stat: fs.Stats;
  let buffer: Buffer;
  try {
    stat = fs.statSync(absPath);
    buffer = fs.readFileSync(absPath);
  } catch (err) {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: err instanceof Error ? err.message : "Unable to read schedule PDF file.",
        fileName,
        sizeBytes: 0,
        sizeLabel: "0 B",
        modifiedAt: null,
        pageCount: null,
        sha256: null,
      },
    };
  }

  const sizeBytes = buffer.length;
  const sizeLabel = formatBytesLabel(sizeBytes);
  const modifiedAt = stat.mtime.toISOString();

  if (sizeBytes === 0) {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: "Schedule PDF file is empty (0 bytes).",
        fileName,
        sizeBytes,
        sizeLabel,
        modifiedAt,
        pageCount: null,
        sha256: null,
      },
    };
  }

  if (sizeBytes > INVITATION_CONFIG.schedulePdfMaxBytes) {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: `Schedule PDF (${sizeLabel}) exceeds the 10 MB attachment size limit.`,
        fileName,
        sizeBytes,
        sizeLabel,
        modifiedAt,
        pageCount: null,
        sha256: null,
      },
    };
  }

  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: "Schedule file is not a valid PDF document (invalid PDF header).",
        fileName,
        sizeBytes,
        sizeLabel,
        modifiedAt,
        pageCount: null,
        sha256: null,
      },
    };
  }

  let pageCount = 0;
  try {
    const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    pageCount = pdfDoc.getPageCount();
  } catch {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: "Schedule PDF could not be parsed by PDF validator.",
        fileName,
        sizeBytes,
        sizeLabel,
        modifiedAt,
        pageCount: null,
        sha256: null,
      },
    };
  }

  if (pageCount < 1) {
    return {
      buffer: null,
      meta: {
        valid: false,
        error: "Schedule PDF contains zero pages.",
        fileName,
        sizeBytes,
        sizeLabel,
        modifiedAt,
        pageCount: 0,
        sha256: null,
      },
    };
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  return {
    buffer,
    meta: {
      valid: true,
      fileName,
      sizeBytes,
      sizeLabel,
      modifiedAt,
      pageCount,
      sha256,
    },
  };
}

export async function requireValidScheduleAttachment(): Promise<ValidatedScheduleAttachment> {
  const { buffer, meta } = await loadAndValidateScheduleAttachment();
  if (!meta.valid || !buffer || !meta.modifiedAt || !meta.pageCount || !meta.sha256) {
    throw new Error(meta.error || "Invalid schedule PDF attachment.");
  }
  return {
    buffer,
    meta: {
      ...meta,
      valid: true,
      modifiedAt: meta.modifiedAt,
      pageCount: meta.pageCount,
      sha256: meta.sha256,
    },
  };
}
