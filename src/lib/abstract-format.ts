export interface AbstractAuthor {
  name: string;
  affiliationIds: number[];
  isPresenting: boolean;
}

export interface AbstractAffiliation {
  id: number;
  text: string;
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

export function normalizeAuthors(raw: unknown): AbstractAuthor[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      name: String(item.name || "").trim(),
      affiliationIds: Array.isArray(item.affiliationIds)
        ? item.affiliationIds.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)
        : [],
      isPresenting: Boolean(item.isPresenting),
    }))
    .filter((a) => a.name.length > 0);
}

export function normalizeAffiliations(raw: unknown): AbstractAffiliation[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, idx) => ({
      id: Number.isInteger(Number(item.id)) && Number(item.id) > 0 ? Number(item.id) : idx + 1,
      text: String(item.text || "").trim(),
    }))
    .filter((a) => a.text.length > 0);
}

export function formatAuthorsWithSuperscripts(
  rawAuthors: unknown,
  legacyAuthorsText?: string | null
): string {
  const authors = normalizeAuthors(rawAuthors);
  if (authors.length === 0) {
    return legacyAuthorsText?.trim() || "";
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
  return normalizeAffiliations(rawAffiliations).map(
    (aff) => `${toSuperscript(aff.id)}${aff.text}`
  );
}

export function getPresentingAuthorName(
  rawAuthors: unknown,
  fallbackName?: string
): string {
  const authors = normalizeAuthors(rawAuthors);
  const presenting = authors.find((a) => a.isPresenting);
  return presenting?.name || authors[0]?.name || fallbackName || "";
}
