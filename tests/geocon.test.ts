import assert from "node:assert/strict";
import test from "node:test";
import { tryParseLegacyCombinedText } from "../prisma/backfill-abstracts";
import {
  formatAffiliationParts,
  formatAuthorsWithSuperscripts,
  needsLegacyReEntry,
  normalizeAffiliations,
  normalizeAuthors,
  parseAffiliationText,
  sanitizePlainText,
} from "../src/lib/abstract-format";
import {
  signPasswordResetToken,
  signSessionToken,
  verifyPasswordResetToken,
  verifySessionToken,
} from "../src/lib/jwt";
import { maskEmail } from "../src/lib/rate-limit-client";
import { abstractSchema, resetPasswordConfirmSchema } from "../src/lib/validators";

function buildValidAbstractPayload(): {
  title: string;
  affiliations: Array<{
    id: number;
    department?: string;
    institution: string;
    city: string;
    country?: string;
  }>;
  authors: Array<{
    id: string;
    name: string;
    affiliationIds: number[];
    isPresenting: boolean;
  }>;
  keywords: string[];
  presentingEmail: string;
  mode: "ORAL" | "POSTER";
  body: string;
} {
  const words60 = Array.from({ length: 60 }, (_, i) => `geoscience${i}`).join(" ");
  return {
    title: "Tectonic Evolution of the Western Continental Margin of India",
    affiliations: [
      {
        id: 1,
        department: "Department of Marine Geology and Geophysics",
        institution: "Cochin University of Science and Technology",
        city: "Kochi",
        country: "India",
      },
      {
        id: 2,
        institution: "National Centre for Polar and Ocean Research",
        city: "Vasco da Gama",
        country: "India",
      },
    ],
    authors: [
      {
        id: "author-1",
        name: "Dr. Ananya Sharma",
        affiliationIds: [1, 2],
        isPresenting: true,
      },
      {
        id: "author-2",
        name: "Dr. Rajesh Menon",
        affiliationIds: [2],
        isPresenting: false,
      },
    ],
    keywords: ["Tectonics", "Arabian Sea", "Bathymetry"],
    presentingEmail: "ananya@cusat.ac.in",
    mode: "ORAL" as const,
    body: words60,
  };
}

test("parseAffiliationText handles structured segments cleanly", () => {
  const four = parseAffiliationText(
    "Dept of Atmospheric Science, CUSAT, Kochi, India",
    1
  );
  assert.equal(four.department, "Dept of Atmospheric Science");
  assert.equal(four.institution, "CUSAT");
  assert.equal(four.city, "Kochi");
  assert.equal(four.country, "India");

  const two = parseAffiliationText("NCPOR, Goa", 2);
  assert.equal(two.department, undefined);
  assert.equal(two.institution, "NCPOR");
  assert.equal(two.city, "Goa");
});

test("formatAffiliationParts renders multi-line PDF/preview lines", () => {
  const affs = normalizeAffiliations([
    {
      id: 1,
      department: "School of Marine Sciences",
      institution: "CUSAT",
      city: "Kochi",
      country: "India",
    },
  ]);
  const parts = formatAffiliationParts(affs[0]);
  assert.deepEqual(parts.lines, ["School of Marine Sciences", "CUSAT", "Kochi, India"]);
});

test("normalizeAuthors & legacy guards reject raw [] strings", () => {
  assert.deepEqual(normalizeAuthors("[]"), []);
  assert.equal(needsLegacyReEntry([], "[]"), false);
  assert.equal(needsLegacyReEntry([], "Dr. X (CUSAT), Dr. Y (NCPOR)"), true);
  assert.equal(
    formatAuthorsWithSuperscripts([
      { id: "a1", name: "Alice", affiliationIds: [1], isPresenting: true },
    ]),
    "Alice¹*"
  );
});

test("sanitizePlainText removes HTML tags while keeping line breaks", () => {
  const out = sanitizePlainText("  <script>alert(1)</script>First line.\n\n<b>Second</b> line.  ");
  assert.equal(out, "alert(1)First line.\n\nSecond line.");
});

test("abstractSchema validates strict bounds and catches invalid inputs", () => {
  const valid = buildValidAbstractPayload();
  assert.equal(abstractSchema.safeParse(valid).success, true);

  // Unused affiliation fails
  const unusedAff = buildValidAbstractPayload();
  unusedAff.affiliations.push({ id: 3, institution: "Unused Inst", city: "Goa" });
  const unusedRes = abstractSchema.safeParse(unusedAff);
  assert.equal(unusedRes.success, false);

  // Multiple presenting authors fails
  const twoPresenting = buildValidAbstractPayload();
  twoPresenting.authors[1].isPresenting = true;
  assert.equal(abstractSchema.safeParse(twoPresenting).success, false);

  // Over 500 words fails
  const tooLong = buildValidAbstractPayload();
  tooLong.body = Array.from({ length: 505 }, (_, i) => `w${i}`).join(" ");
  assert.equal(abstractSchema.safeParse(tooLong).success, false);

  // Too many authors fails
  const elevenAuthors = buildValidAbstractPayload();
  elevenAuthors.authors = Array.from({ length: 11 }, (_, i) => ({
    id: `a-${i}`,
    name: `Author ${i + 1}`,
    affiliationIds: [1, 2],
    isPresenting: i === 0,
  }));
  assert.equal(abstractSchema.safeParse(elevenAuthors).success, false);

  // Keyword > 40 chars fails
  const longKw = buildValidAbstractPayload();
  longKw.keywords = ["One", "Two", "A".repeat(41)];
  assert.equal(abstractSchema.safeParse(longKw).success, false);
});

test("tryParseLegacyCombinedText parses unambiguous legacy rows safely", () => {
  const parsed = tryParseLegacyCombinedText(
    "A. Sharma (1)*, B. Nair (2) — (1) Department of Geology, CUSAT, Kochi, India; (2) NCPOR, Goa"
  );
  assert.ok(parsed);
  assert.equal(parsed.authors.length, 2);
  assert.equal(parsed.authors[0].isPresenting, true);
  assert.equal(parsed.affiliations[0].institution, "CUSAT");
  assert.equal(tryParseLegacyCombinedText("Some unformatted free text"), null);
});

test("JWT tokens isolate session tokens from password-reset jti tokens", async () => {
  const sessionToken = await signSessionToken({
    userId: "u1",
    email: "u1@example.com",
    role: "USER",
    tokenVersion: 2,
  });
  const session = await verifySessionToken(sessionToken);
  assert.ok(session);
  assert.equal(session.tokenVersion, 2);

  // A normal session JWT must NEVER be accepted as a pwd-reset token
  assert.equal(await verifyPasswordResetToken(sessionToken), null);

  const resetToken = await signPasswordResetToken({
    userId: "u1",
    email: "u1@example.com",
    role: "ADMIN",
    jti: "reset-jti-123",
  });
  const reset = await verifyPasswordResetToken(resetToken);
  assert.ok(reset);
  assert.equal(reset.jti, "reset-jti-123");
  assert.equal(reset.role, "ADMIN");
  assert.equal(reset.purpose, "pwd-reset");
});

test("resetPasswordConfirmSchema and maskEmail work accurately", () => {
  assert.equal(maskEmail("ananya.sharma@gmail.com"), "a***@gmail.com");
  assert.equal(
    resetPasswordConfirmSchema.safeParse({
      password: "Weak",
      confirmPassword: "Weak",
    }).success,
    false
  );
  assert.equal(
    resetPasswordConfirmSchema.safeParse({
      password: "StrongPassword@2026",
      confirmPassword: "Mismatch@2026",
    }).success,
    false
  );
  assert.equal(
    resetPasswordConfirmSchema.safeParse({
      password: "StrongPassword@2026",
      confirmPassword: "StrongPassword@2026",
    }).success,
    true
  );
});
