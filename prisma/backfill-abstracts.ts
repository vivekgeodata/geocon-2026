/**
 * Safe, idempotent backfill script for Abstracts v2 schema:
 *  - Converts legacy `{ id, text }` affiliations into `{ id, department?, institution }` (keeping any legacy place fields)
 *  - Adds stable `id` on structured `authors` entries
 *  - Parses legacy single-line author strings where unambiguous, or preserves them in `legacyAuthorsText`
 *  - Clears empty JSON-string `"[]"` artifacts cleanly
 *
 * Usage: npx tsx prisma/backfill-abstracts.ts
 */
import { PrismaClient } from "@prisma/client";
import {
  normalizeAffiliations,
  normalizeAuthors,
  parseAffiliationText,
  type AbstractAffiliation,
  type AbstractAuthor,
} from "../src/lib/abstract-format";

const prisma = new PrismaClient();

export function tryParseLegacyCombinedText(rawText: string): {
  authors: AbstractAuthor[];
  affiliations: AbstractAffiliation[];
} | null {
  const trimmed = rawText.trim();
  if (!trimmed || trimmed === "[]") return null;

  // Attempt pattern like: "A. Sharma (1), B. Nair (2)* — (1) Inst A, City; (2) Inst B, City"
  const splitParts = trimmed.split(/\s+[—–-]{1,2}\s+/);
  if (splitParts.length !== 2) return null;

  const [authorsPart, affPart] = splitParts;
  const affMatches = [
    ...affPart.matchAll(/\((\d+)\)\s*([^;()]+?)(?=(?:\s*;\s*\(\d+\)|\s*$))/g),
  ];
  if (affMatches.length === 0) return null;

  const affiliations = affMatches.map((m) =>
    parseAffiliationText(m[2].replace(/[;\s]+$/, "").trim(), Number(m[1]))
  );
  const validIds = new Set(affiliations.map((a) => a.id));

  const rawAuthors = authorsPart
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (rawAuthors.length === 0) return null;

  const authors: AbstractAuthor[] = [];
  for (let i = 0; i < rawAuthors.length; i++) {
    const token = rawAuthors[i];
    const match = token.match(/^(.+?)\s*\(([\d,\s]+)\)(\*?)$/);
    if (!match) return null;
    const ids = match[2]
      .split(",")
      .map((x) => Number(x.trim()))
      .filter((n) => validIds.has(n));
    if (ids.length === 0) return null;
    authors.push({
      id: `author-${i + 1}`,
      name: match[1].replace(/\*$/, "").trim(),
      affiliationIds: ids,
      isCorresponding: match[3] === "*",
    });
  }

  let foundCorresponding = false;
  for (const a of authors) {
    if (a.isCorresponding && !foundCorresponding) {
      foundCorresponding = true;
    } else {
      a.isCorresponding = false;
    }
  }
  if (!foundCorresponding && authors[0]) authors[0].isCorresponding = true;

  return { authors, affiliations };
}

async function main() {
  const abstracts = await prisma.abstract.findMany({
    include: { user: { select: { email: true, registrationCode: true } } },
  });

  const converted: string[] = [];
  const normalizedStructured: string[] = [];
  const manualReview: Array<{
    id: string;
    email: string;
    title: string;
    legacyText: string | null;
  }> = [];

  for (const abs of abstracts) {
    const cleanLegacy =
      abs.legacyAuthorsText?.trim() === "[]" ? null : abs.legacyAuthorsText?.trim() || null;

    const currentAuthors = normalizeAuthors(abs.authors);
    const currentAffs = normalizeAffiliations(abs.affiliations);

    // Case 1: Already structured, ensure affiliation objects & author IDs match v2
    if (currentAuthors.length > 0 && currentAffs.length > 0) {
      const needsShapeUpgrade =
        JSON.stringify(currentAuthors) !== JSON.stringify(abs.authors) ||
        JSON.stringify(currentAffs) !== JSON.stringify(abs.affiliations) ||
        cleanLegacy !== abs.legacyAuthorsText;

      if (needsShapeUpgrade) {
        await prisma.abstract.update({
          where: { id: abs.id },
          data: {
            authors: currentAuthors as unknown as object,
            affiliations: currentAffs as unknown as object,
            legacyAuthorsText: cleanLegacy,
          },
        });
        normalizedStructured.push(`${abs.id} (${abs.user.email})`);
      }
      continue;
    }

    // Case 2: Unmigrated legacy text -> try deterministic parser
    if (cleanLegacy) {
      const parsed = tryParseLegacyCombinedText(cleanLegacy);
      if (parsed) {
        await prisma.abstract.update({
          where: { id: abs.id },
          data: {
            authors: parsed.authors as unknown as object,
            affiliations: parsed.affiliations as unknown as object,
            legacyAuthorsText: null,
          },
        });
        converted.push(`${abs.id} (${abs.user.email})`);
        continue;
      }
    }

    // Case 3: Needs manual review / user re-entry
    if (cleanLegacy !== abs.legacyAuthorsText) {
      await prisma.abstract.update({
        where: { id: abs.id },
        data: { legacyAuthorsText: cleanLegacy },
      });
    }

    manualReview.push({
      id: abs.id,
      email: abs.user.email,
      title: abs.title,
      legacyText: cleanLegacy,
    });
  }

  // Ensure users with BOTH abstract and payment submitted have lockedAt set
  const toLock = await prisma.user.findMany({
    where: {
      role: "USER",
      lockedAt: null,
      abstract: { isNot: null },
      payment: { is: { status: { in: ["PENDING", "APPROVED"] } } },
    },
    select: { id: true, email: true },
  });

  if (toLock.length > 0) {
    await prisma.user.updateMany({
      where: { id: { in: toLock.map((u) => u.id) } },
      data: { lockedAt: new Date() },
    });
  }

  console.log("=== GEOCON-2026 Abstract v2 Backfill Report ===");
  console.log(`Total abstracts scanned: ${abstracts.length}`);
  console.log(`Upgraded structured v1->v2 rows: ${normalizedStructured.length}`);
  console.log(`Converted legacy strings: ${converted.length}`);
  console.log(`Unparseable (preserved in legacyAuthorsText): ${manualReview.length}`);
  console.log(`Locked existing completed registrations: ${toLock.length}`);
  if (manualReview.length > 0) {
    console.table(manualReview);
  }
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error("Backfill error:", err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
