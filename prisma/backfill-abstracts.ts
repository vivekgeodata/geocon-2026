/**
 * Safe Backfill Script for Existing Abstracts & Locked Registrations (Part A2)
 * Usage: npx tsx prisma/backfill-abstracts.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function tryParseLegacy(rawText: string) {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Attempt parsing pattern like: "A. Sharma (1), B. Nair (2) — (1) Inst A; (2) Inst B"
  const splitParts = trimmed.split(/\s+[—–-]{1,2}\s+/);
  if (splitParts.length !== 2) return null;

  const [authorsPart, affPart] = splitParts;
  const affMatches = [...affPart.matchAll(/\((\d+)\)\s*([^;()]+?)(?=(?:\s*;\s*\(\d+\)|\s*$))/g)];
  if (affMatches.length === 0) return null;

  const affiliations = affMatches.map((m) => ({
    id: Number(m[1]),
    text: m[2].replace(/[;\s]+$/, "").trim(),
  }));
  const validIds = new Set(affiliations.map((a) => a.id));

  const rawAuthors = authorsPart.split(",").map((s) => s.trim()).filter(Boolean);
  if (rawAuthors.length === 0) return null;

  const authors = [];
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
      name: match[1].replace(/\*$/, "").trim(),
      affiliationIds: ids,
      isPresenting: i === 0 || match[3] === "*",
    });
  }

  // Normalize single presenting author if multiple stars appeared
  let foundPresenting = false;
  for (const a of authors) {
    if (a.isPresenting && !foundPresenting) {
      foundPresenting = true;
    } else if (a.isPresenting) {
      a.isPresenting = false;
    }
  }
  if (!foundPresenting && authors[0]) authors[0].isPresenting = true;

  return { authors, affiliations };
}

async function main() {
  const abstracts = await prisma.abstract.findMany({
    include: { user: { select: { email: true, registrationCode: true } } },
  });

  const converted: string[] = [];
  const manualReview: { id: string; email: string; title: string; legacyText: string | null }[] = [];

  for (const abs of abstracts) {
    const hasStructured =
      Array.isArray(abs.authors) &&
      abs.authors.length > 0 &&
      Array.isArray(abs.affiliations) &&
      abs.affiliations.length > 0;

    if (hasStructured) continue;

    if (abs.legacyAuthorsText) {
      const parsed = tryParseLegacy(abs.legacyAuthorsText);
      if (parsed) {
        await prisma.abstract.update({
          where: { id: abs.id },
          data: {
            authors: parsed.authors,
            affiliations: parsed.affiliations,
            legacyAuthorsText: null,
          },
        });
        converted.push(`${abs.id} (${abs.user.email})`);
        continue;
      }
    }

    manualReview.push({
      id: abs.id,
      email: abs.user.email,
      title: abs.title,
      legacyText: abs.legacyAuthorsText,
    });
  }

  // Backfill lockedAt for users who already submitted BOTH abstract and non-rejected payment
  const lockCandidates = await prisma.user.findMany({
    where: {
      lockedAt: null,
      abstract: { isNot: null },
      payment: { is: { status: { in: ["PENDING", "APPROVED"] } } },
    },
    select: { id: true, email: true, payment: { select: { createdAt: true } } },
  });

  for (const u of lockCandidates) {
    await prisma.user.update({
      where: { id: u.id },
      data: { lockedAt: u.payment?.createdAt || new Date() },
    });
  }

  console.info("\n=== ABSTRACT & LOCK BACKFILL REPORT ===");
  console.info(`Converted automatically (${converted.length}):`, converted);
  console.info(`Needs manual review / rendered via legacyAuthorsText (${manualReview.length}):`);
  for (const item of manualReview) {
    console.info(`  - [${item.id}] ${item.email} | "${item.title}" | legacy="${item.legacyText || ""}"`);
  }
  console.info(`Backfilled User.lockedAt count: ${lockCandidates.length}`);
}

main()
  .catch((err) => {
    console.error("Backfill error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
