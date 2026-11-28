import { ABSTRACT_LIMITS } from "@/config/abstract";

export interface AbstractAuthor {
  id: string;
  name: string;
  affiliationIds: number[];
  isPresenting: boolean;
}

export interface AbstractAffiliation {
  id: number;
  department?: string;
  institution: string;
  city: string;
  country?: string;
  text?: string;
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

export function toSuperscript(num: number | string): string {
  return String(num)
    .split("")
    .map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join("");
}

/**
 * Strip HTML tags and non-printable control characters while keeping intentional line breaks.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

const DEPT_PREFIX_REGEX =
  /\b(dept\.?|department|school|centre|center|division|faculty|laboratory|lab|wing|section|group)\b/i;

/**
 * Best-effort parser converting a legacy comma-separated affiliation string into
 * structured { department, institution, city, country } fields while keeping data intact.
 */
export function parseAffiliationText(rawText: string, id = 1): AbstractAffiliation {
  const cleaned = sanitizePlainText(rawText);
  if (!cleaned) {
    return { id, institution: "", city: "" };
  }

  const parts = cleaned
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length >= 4) {
    return {
      id,
      department: parts[0],
      institution: parts.slice(1, parts.length - 2).join(", "),
      city: parts[parts.length - 2],
      country: parts[parts.length - 1],
    };
  }

  if (parts.length === 3) {
    if (DEPT_PREFIX_REGEX.test(parts[0])) {
      return {
        id,
        department: parts[0],
        institution: parts[1],
        city: parts[2],
      };
    }
    return {
      id,
      institution: parts[0],
      city: parts[1],
      country: parts[2],
    };
  }

  if (parts.length === 2) {
    return {
      id,
      institution: parts[0],
      city: parts[1],
    };
  }

  return {
    id,
    institution: cleaned,
    city: "",
    text: cleaned,
  };
}

function coerceJsonArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
  }
  return [];
}

export function normalizeAuthors(raw: unknown): AbstractAuthor[] {
  const arr = coerceJsonArray(raw);
  return arr
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, idx) => ({
      id:
        typeof item.id === "string" && item.id.trim().length > 0
          ? item.id.trim()
          : `author-${idx + 1}`,
      name: String(item.name || "").trim(),
      affiliationIds: Array.isArray(item.affiliationIds)
        ? item.affiliationIds.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)
        : [],
      isPresenting: Boolean(item.isPresenting),
    }))
    .filter((a) => a.name.length > 0);
}

export function normalizeAffiliations(raw: unknown): AbstractAffiliation[] {
  const arr = coerceJsonArray(raw);
  const results: AbstractAffiliation[] = [];

  for (let idx = 0; idx < arr.length; idx++) {
    const item = arr[idx];
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const id =
      Number.isInteger(Number(rec.id)) && Number(rec.id) > 0 ? Number(rec.id) : idx + 1;

    const institution = typeof rec.institution === "string" ? rec.institution.trim() : "";
    const department = typeof rec.department === "string" ? rec.department.trim() : undefined;
    const city = typeof rec.city === "string" ? rec.city.trim() : "";
    const country = typeof rec.country === "string" ? rec.country.trim() : undefined;
    const legacyText = typeof rec.text === "string" ? rec.text.trim() : "";

    if (institution) {
      results.push({
        id,
        ...(department ? { department } : {}),
        institution,
        city,
        ...(country ? { country } : {}),
      });
    } else if (legacyText) {
      results.push(parseAffiliationText(legacyText, id));
    }
  }

  return results;
}

export function formatAffiliationCityCountry(aff: AbstractAffiliation): string {
  return [aff.city?.trim(), aff.country?.trim()].filter(Boolean).join(", ");
}

/**
 * Shared breakdown for PDF lines, Live Preview, confirmation PDF, and emails.
 */
export function formatAffiliationParts(aff: AbstractAffiliation): {
  id: number;
  lines: string[];
  singleLine: string;
} {
  const dept = aff.department?.trim();
  const inst = aff.institution?.trim();
  const cityCountry = formatAffiliationCityCountry(aff);
  const lines = [dept, inst, cityCountry].filter((s): s is string => Boolean(s));

  if (lines.length === 0 && aff.text?.trim()) {
    lines.push(aff.text.trim());
  }

  return {
    id: aff.id,
    lines,
    singleLine: lines.join(", "),
  };
}

export function formatAuthorsWithSuperscripts(
  rawAuthors: unknown,
  legacyAuthorsText?: string | null
): string {
  const authors = normalizeAuthors(rawAuthors);
  if (authors.length === 0) {
    const legacy = legacyAuthorsText?.trim() || "";
    if (!legacy || legacy === "[]") return "";
    return legacy;
  }
  return authors
    .map((author) => {
      const affSup = author.affiliationIds.map((id) => toSuperscript(id)).join(",");
      const star = author.isPresenting ? "*" : "";
      return `${author.name}${affSup}${star}`;
    })
    .join(", ");
}

export function formatAffiliationsLines(rawAffiliations: unknown): string[] {
  return normalizeAffiliations(rawAffiliations)
    .map((aff) => {
      const parts = formatAffiliationParts(aff);
      return parts.singleLine ? `${toSuperscript(parts.id)}${parts.singleLine}` : "";
    })
    .filter(Boolean);
}

export function needsLegacyReEntry(
  rawAuthors: unknown,
  legacyAuthorsText?: string | null
): boolean {
  const authors = normalizeAuthors(rawAuthors);
  if (authors.length > 0) return false;
  const legacy = legacyAuthorsText?.trim();
  return Boolean(legacy && legacy !== "[]");
}

export function getPresentingAuthorName(
  rawAuthors: unknown,
  fallbackName?: string
): string {
  const authors = normalizeAuthors(rawAuthors);
  const presenting = authors.find((a) => a.isPresenting);
  return presenting?.name || authors[0]?.name || fallbackName || "";
}

export function getWordCountTone(words: number): {
  tone: "normal" | "amber" | "red";
  helper: string;
} {
  if (words > ABSTRACT_LIMITS.hardWordCap) {
    return {
      tone: "red",
      helper: `Exceeds hard maximum of ${ABSTRACT_LIMITS.hardWordCap} words.`,
    };
  }
  if (words > ABSTRACT_LIMITS.redWordAbove) {
    return {
      tone: "red",
      helper: `Recommended length is around ${ABSTRACT_LIMITS.softWordTarget} words (hard cap ${ABSTRACT_LIMITS.hardWordCap}).`,
    };
  }
  if (words > ABSTRACT_LIMITS.warnWordAbove) {
    return {
      tone: "amber",
      helper: `Slightly above the ~${ABSTRACT_LIMITS.softWordTarget}-word target; still accepted up to ${ABSTRACT_LIMITS.hardWordCap} words.`,
    };
  }
  return {
    tone: "normal",
    helper: `Target length: ~${ABSTRACT_LIMITS.softWordTarget} words (max ${ABSTRACT_LIMITS.hardWordCap}).`,
  };
}
