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
import {
  hasSmtpCredentials,
  resolveSmtpTransportConfig,
} from "../src/lib/email";
import { maskEmail } from "../src/lib/rate-limit-client";
import { hasPermission, isAdminRole, isSuperAdminRole, requiresStepUpFor } from "../src/config/roles";
import { INVITATION_CONFIG } from "../src/config/invitations";
import { FOCAL_THEME_OPTIONS } from "../src/config/abstract";
import { FOCAL_THEMES } from "../src/data/conference";
import { getRegistrationProgress } from "../src/config/site";
import { POSTER_SPEC } from "../src/config/poster";
import { generateTemporaryPassword } from "../src/lib/crypto";
import { loadAndValidateScheduleAttachment } from "../src/lib/invitations/attachment";
import {
  evaluateParticipantForSegment,
  resolveEligibleSegment,
  type ParticipantEligibilityRecord,
} from "../src/lib/invitations/eligibility";
import { renderInvitationEmail } from "../src/lib/invitations/render";
import { renderAbstractVolumeBuffer } from "../src/lib/pdf/abstractVolume";
import { isRegistrationLocked } from "../src/lib/registration";
import {
  abstractSchema,
  adminAbstractSchema,
  adminBulkReviewSchema,
  adminCreateAccountSchema,
  invitationCampaignCreateSchema,
  passwordSchema,
  resetPasswordConfirmSchema,
  siteSettingsUpdateSchema,
} from "../src/lib/validators";

function buildValidAbstractPayload(): {
  title: string;
  focalTheme: string;
  affiliations: Array<{
    id: number;
    department?: string;
    institution: string;
  }>;
  authors: Array<{
    id: string;
    name: string;
    affiliationIds: number[];
    isCorresponding: boolean;
  }>;
  keywords: string[];
  correspondingEmail: string;
  mode: "ORAL" | "POSTER";
  body: string;
} {
  const words60 = Array.from({ length: 60 }, (_, i) => `geoscience${i}`).join(" ");
  return {
    title: "Tectonic Evolution of the Western Continental Margin of India",
    focalTheme: FOCAL_THEME_OPTIONS[0],
    affiliations: [
      {
        id: 1,
        department: "Department of Marine Geology and Geophysics",
        institution: "Cochin University of Science and Technology, Kochi",
      },
      {
        id: 2,
        institution: "National Centre for Polar and Ocean Research, Vasco da Gama",
      },
    ],
    authors: [
      {
        id: "author-1",
        name: "Dr. Ananya Sharma",
        affiliationIds: [1, 2],
        isCorresponding: true,
      },
      {
        id: "author-2",
        name: "Dr. Rajesh Menon",
        affiliationIds: [2],
        isCorresponding: false,
      },
    ],
    keywords: ["Tectonics", "Arabian Sea", "Bathymetry"],
    correspondingEmail: "ananya@cusat.ac.in",
    mode: "ORAL" as const,
    body: words60,
  };
}

test("parseAffiliationText handles structured segments cleanly", () => {
  const withDept = parseAffiliationText(
    "Dept of Atmospheric Science, CUSAT, Kochi, India",
    1
  );
  assert.equal(withDept.department, "Dept of Atmospheric Science");
  assert.equal(withDept.institution, "CUSAT, Kochi, India");

  const instOnly = parseAffiliationText("NCPOR, Goa", 2);
  assert.equal(instOnly.department, undefined);
  assert.equal(instOnly.institution, "NCPOR, Goa");
});

test("formatAffiliationParts renders multi-line PDF/preview lines", () => {
  const affs = normalizeAffiliations([
    {
      id: 1,
      department: "School of Marine Sciences",
      institution: "CUSAT, Kochi",
    },
  ]);
  const parts = formatAffiliationParts(affs[0]);
  assert.deepEqual(parts.lines, ["School of Marine Sciences", "CUSAT, Kochi"]);
});

test("normalizeAuthors & legacy guards reject raw [] strings", () => {
  assert.deepEqual(normalizeAuthors("[]"), []);
  assert.equal(needsLegacyReEntry([], "[]"), false);
  assert.equal(needsLegacyReEntry([], "Dr. X (CUSAT), Dr. Y (NCPOR)"), true);
  assert.equal(
    formatAuthorsWithSuperscripts([
      { id: "a1", name: "Alice", affiliationIds: [1], isCorresponding: true },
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
  unusedAff.affiliations.push({ id: 3, institution: "Unused Inst, Goa" });
  const unusedRes = abstractSchema.safeParse(unusedAff);
  assert.equal(unusedRes.success, false);

  // Multiple corresponding authors fails
  const twoCorresponding = buildValidAbstractPayload();
  twoCorresponding.authors[1].isCorresponding = true;
  assert.equal(abstractSchema.safeParse(twoCorresponding).success, false);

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
    isCorresponding: i === 0,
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
  assert.equal(parsed.authors[0].isCorresponding, true);
  assert.equal(parsed.affiliations[0].institution, "CUSAT, Kochi, India");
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

test("SMTP transport config handles empty values and port 587/465 inference", () => {
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;
  const prevPort = process.env.SMTP_PORT;
  const prevSecure = process.env.SMTP_SECURE;

  try {
    process.env.SMTP_USER = "   ";
    process.env.SMTP_PASS = "";
    assert.equal(hasSmtpCredentials(), false);

    process.env.SMTP_USER = "geocon.cusat@gmail.com";
    process.env.SMTP_PASS = "abcd1234efgh5678";
    assert.equal(hasSmtpCredentials(), true);

    process.env.SMTP_PORT = "587";
    process.env.SMTP_SECURE = "";
    assert.equal(resolveSmtpTransportConfig().secure, false);

    process.env.SMTP_PORT = "465";
    process.env.SMTP_SECURE = "";
    assert.equal(resolveSmtpTransportConfig().secure, true);
  } finally {
    process.env.SMTP_USER = prevUser;
    process.env.SMTP_PASS = prevPass;
    process.env.SMTP_PORT = prevPort;
    process.env.SMTP_SECURE = prevSecure;
  }
});

test("RBAC roles and permissions map enforce ADMIN vs SUPER_ADMIN separation", () => {
  assert.equal(isAdminRole("USER"), false);
  assert.equal(isAdminRole("ADMIN"), true);
  assert.equal(isAdminRole("SUPER_ADMIN"), true);
  assert.equal(isSuperAdminRole("ADMIN"), false);
  assert.equal(isSuperAdminRole("SUPER_ADMIN"), true);

  assert.equal(hasPermission("ADMIN", "registrations:review"), true);
  assert.equal(hasPermission("ADMIN", "users:reset_password"), true);
  assert.equal(hasPermission("ADMIN", "users:hard_delete"), false);
  assert.equal(hasPermission("ADMIN", "admins:manage"), false);
  assert.equal(hasPermission("ADMIN", "settings:write"), false);
  assert.equal(hasPermission("ADMIN", "backup:read_export"), false);
  assert.equal(hasPermission("ADMIN", "data:cleanup"), false);

  assert.equal(hasPermission("SUPER_ADMIN", "users:hard_delete"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "admins:manage"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "settings:write"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "backup:read_export"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "data:cleanup"), true);
});

test("DELEGATE vs ABSTRACT progress steps, lock rules, and percentages are consistent", () => {
  const absInit = getRegistrationProgress(false, null, "ABSTRACT");
  assert.equal(absInit.percent, 20);
  assert.equal(absInit.steps.length, 5);

  const absPaid = getRegistrationProgress(true, "PENDING", "ABSTRACT");
  assert.equal(absPaid.percent, 80);

  const delInit = getRegistrationProgress(false, null, "DELEGATE");
  assert.equal(delInit.percent, 25);
  assert.equal(delInit.steps.length, 4);
  assert.equal(
    isRegistrationLocked({ participationType: "DELEGATE", hasAbstract: false, paymentStatus: null }),
    false
  );

  const delSubmitted = getRegistrationProgress(false, "PENDING", "DELEGATE");
  assert.equal(delSubmitted.percent, 75);
  assert.equal(
    isRegistrationLocked({ participationType: "DELEGATE", hasAbstract: false, paymentStatus: "PENDING" }),
    true
  );

  const delRejected = getRegistrationProgress(false, "REJECTED", "DELEGATE");
  assert.equal(delRejected.stage, "REJECTED");
  assert.equal(
    isRegistrationLocked({ participationType: "DELEGATE", hasAbstract: false, paymentStatus: "REJECTED" }),
    false
  );

  const delApproved = getRegistrationProgress(false, "APPROVED", "DELEGATE");
  assert.equal(delApproved.percent, 100);
});

test("generateTemporaryPassword satisfies passwordSchema", () => {
  for (let i = 0; i < 10; i++) {
    const pw = generateTemporaryPassword(14);
    assert.equal(passwordSchema.safeParse(pw).success, true);
  }
});

test("Admin validators & Poster spec match requirements", () => {
  assert.equal(POSTER_SPEC.orientationLabel, "Portrait (A0)");
  assert.ok(POSTER_SPEC.dimensionsLabel.includes("84.1"));
  assert.equal(
    adminBulkReviewSchema.safeParse({ userIds: ["u1"], action: "REJECTED", adminRemark: "" }).success,
    false
  );
  assert.equal(
    adminBulkReviewSchema.safeParse({ userIds: ["u1"], action: "APPROVED" }).success,
    true
  );
  assert.equal(
    adminCreateAccountSchema.safeParse({
      name: "Committee Reviewer",
      email: "reviewer@cusat.ac.in",
      role: "ADMIN",
    }).success,
    true
  );
  assert.equal(
    siteSettingsUpdateSchema.safeParse({
      fees: {
        FACULTY_SCIENTIST: 2250,
        POST_DOC: 1750,
        RESEARCH_SCHOLAR: 1250,
        STUDENT: 500,
      },
      deadline: "2026-12-08T18:29:59.000Z",
      registrationOpen: true,
      registrationDeadline: null,
      importantDates: {
        abstractDeadlineLabel: "8 December 2026",
        acceptanceNotification: "12 December 2026",
        registrationDeadline: "17 December 2026",
        conferenceDates: "17, 18, 19 December 2026",
        venueName: "School of Marine Sciences, Lakeside Campus, CUSAT",
        venueAddress: "CUSAT, Kochi, Keralam - 682016",
        paymentInstructions: "Transfer fees to bank account and submit UTR ID.",
      },
    }).success,
    true
  );
});

test("FOCAL_THEME_OPTIONS syncs with 9 conference themes and validates participant vs admin schemas", () => {
  assert.equal(FOCAL_THEME_OPTIONS.length, 9);
  assert.deepEqual(
    [...FOCAL_THEME_OPTIONS],
    FOCAL_THEMES.map((t) => `Theme ${t.number}: ${t.title}`)
  );

  // Participant submission requires one of the 9 focal themes
  const missingTheme = { ...buildValidAbstractPayload(), focalTheme: "" };
  assert.equal(abstractSchema.safeParse(missingTheme).success, false);

  const invalidTheme = { ...buildValidAbstractPayload(), focalTheme: "Theme 10: Unknown" };
  assert.equal(abstractSchema.safeParse(invalidTheme).success, false);

  // Admin schema permits null for previously submitted legacy abstracts
  const legacyAdminEdit = { ...buildValidAbstractPayload(), focalTheme: null };
  assert.equal(adminAbstractSchema.safeParse(legacyAdminEdit).success, true);
});

test("renderAbstractVolumeBuffer renders realistic & edge-case abstracts into valid PDF bytes", async () => {
  const payload = buildValidAbstractPayload();
  const pdfBuffer = await renderAbstractVolumeBuffer(
    [
      {
        id: "vol-1",
        registrationCode: "GEOCON26-0001",
        title: payload.title,
        authors: payload.authors,
        affiliations: payload.affiliations,
        keywords: payload.keywords,
        correspondingEmail: payload.correspondingEmail,
        mode: payload.mode,
        body: payload.body,
      },
      {
        id: "vol-2",
        registrationCode: null,
        title: "Sedimentology (δ¹⁸O ± 0.05‰ at 25°C) & Coastal Geomorphology",
        authors: [],
        legacyAuthorsText: "Dr. S. Nair (1)* — (1) CUSAT, Kochi",
        affiliations: [],
        keywords: ["", "   "],
        correspondingEmail: "s.nair@cusat.ac.in",
        mode: "POSTER",
        body: "First paragraph with symbols (δ¹⁸O, ≈, ≤, ≥, μg/L).\n\nSecond paragraph.",
      },
    ],
    {
      conferenceDates: "17–19 December 2026",
      startingPageNumber: 1,
    }
  );
  assert.ok(Buffer.isBuffer(pdfBuffer));
  assert.ok(pdfBuffer.length > 20000);
  assert.equal(pdfBuffer.subarray(0, 5).toString("ascii"), "%PDF-");
});

test("Invitation eligibility separates POSTER, ORAL, DELEGATE and excludes unapproved/deleted/disabled", () => {
  const baseUser: ParticipantEligibilityRecord = {
    id: "u1",
    name: "Dr. Marine Researcher",
    email: "researcher@cusat.ac.in",
    category: "FACULTY_SCIENTIST",
    role: "USER",
    participationType: "ABSTRACT",
    registrationCode: "GEOCON26-0001",
    disabledAt: null,
    deletedAt: null,
    abstract: { title: "Bathymetry Study", mode: "POSTER" },
    payment: { status: "APPROVED", transactionId: "UTR20261201001", amount: 2250 },
  };

  assert.equal(evaluateParticipantForSegment(baseUser, "POSTER").eligible, true);
  assert.equal(evaluateParticipantForSegment(baseUser, "ORAL").eligible, false);
  assert.equal(evaluateParticipantForSegment(baseUser, "DELEGATE").eligible, false);

  const oralUser: ParticipantEligibilityRecord = {
    ...baseUser,
    id: "u2",
    abstract: { title: "Seismic Study", mode: "ORAL" },
  };
  assert.equal(evaluateParticipantForSegment(oralUser, "ORAL").eligible, true);
  assert.equal(evaluateParticipantForSegment(oralUser, "POSTER").eligible, false);

  const delegateUser: ParticipantEligibilityRecord = {
    ...baseUser,
    id: "u3",
    participationType: "DELEGATE",
    abstract: null,
  };
  assert.equal(evaluateParticipantForSegment(delegateUser, "DELEGATE").eligible, true);
  assert.equal(evaluateParticipantForSegment(delegateUser, "ORAL").eligible, false);

  // Unapproved / rejected / incomplete payment / deleted / disabled / missing mode must never be eligible
  assert.equal(
    resolveEligibleSegment({
      ...baseUser,
      payment: { status: "APPROVED", transactionId: "", amount: 2250 },
    }).ok,
    false
  );
  assert.equal(
    resolveEligibleSegment({
      ...baseUser,
      payment: { status: "APPROVED", transactionId: "UTR123", amount: 0 },
    }).ok,
    false
  );
  assert.equal(
    resolveEligibleSegment({
      ...baseUser,
      payment: { status: "PENDING", transactionId: "UTR123", amount: 2250 },
    }).ok,
    false
  );
  assert.equal(
    resolveEligibleSegment({
      ...baseUser,
      payment: { status: "REJECTED", transactionId: "UTR123", amount: 2250 },
    }).ok,
    false
  );
  assert.equal(resolveEligibleSegment({ ...baseUser, payment: null }).ok, false);
  assert.equal(
    resolveEligibleSegment({ ...baseUser, deletedAt: new Date() }).ok,
    false
  );
  assert.equal(
    resolveEligibleSegment({ ...baseUser, disabledAt: new Date() }).ok,
    false
  );
  const missingModeRes = resolveEligibleSegment({ ...baseUser, abstract: null });
  assert.equal(missingModeRes.ok, false);
  if (!missingModeRes.ok) {
    assert.equal(missingModeRes.code, "ABSTRACT_MISSING_MODE");
  }
});

test("Invitation templates render 3 distinct segment emails, escape HTML, and validate attachment", async () => {
  const posterMail = renderInvitationEmail({
    segment: "POSTER",
    recipient: {
      name: 'Dr. <script>alert("xss")</script> Nair',
      regId: "GEOCON26-0042",
      category: "POST_DOC",
      abstractTitle: "Turbidite Systems <tag>",
    },
    customNote: 'Note with <b>raw</b> & "{{name}}" placeholder',
    importantDates: {
      conferenceDates: "17, 18, 19 December 2026",
      venueName: "School of Marine Sciences, CUSAT",
      venueAddress: "Kochi, Keralam - 682016",
    },
  });

  assert.equal(
    posterMail.subject,
    "GEOCON-2026: Invitation to Present Your Poster (Registration ID GEOCON26-0042)"
  );
  assert.ok(!posterMail.html.includes("<script>"));
  assert.ok(!posterMail.html.includes("<b>raw</b>"));
  assert.ok(posterMail.html.includes("&lt;script&gt;"));
  assert.ok(posterMail.html.includes("Use the below template for poster presentation."));
  assert.ok(!posterMail.html.includes("Any other template is not accepted."));
  assert.ok(!posterMail.html.includes("Portrait (A0)"));
  assert.ok(posterMail.html.includes("GEOCON-2026_Schedule.pdf"));
  assert.ok(posterMail.text.includes("GEOCON-2026_Schedule.pdf"));

  const oralMail = renderInvitationEmail({
    segment: "ORAL",
    recipient: {
      name: "Dr. Menon",
      regId: "GEOCON26-0043",
      category: "FACULTY_SCIENTIST",
      abstractTitle: "Equatorial Dynamics",
    },
    isTest: true,
    importantDates: {
      conferenceDates: "TBD",
      venueName: "",
      venueAddress: "",
    },
  });
  assert.ok(oralMail.subject.startsWith("[TEST] GEOCON-2026: Invitation to Present Your Oral Paper"));
  assert.equal(oralMail.warnings.length, 2);
  assert.ok(!oralMail.html.includes("TBD"));
  assert.ok(!oralMail.html.includes(POSTER_SPEC.primaryInstruction));
  assert.ok(oralMail.html.includes("12 minutes"));
  assert.ok(oralMail.text.includes("12 minutes"));
  assert.ok(oralMail.html.includes("presentation slot time"));
  assert.ok(oralMail.html.includes("conference volunteers"));

  const delegateMail = renderInvitationEmail({
    segment: "DELEGATE",
    recipient: {
      name: "Anjali K",
      regId: "GEOCON26-0044",
      category: "STUDENT",
    },
  });
  assert.equal(
    delegateMail.subject,
    "GEOCON-2026: Invitation to Attend (Registration ID GEOCON26-0044)"
  );
  assert.ok(!delegateMail.html.includes("Abstract Title"));
  assert.ok(!delegateMail.html.includes("12 minutes"));
  assert.ok(!delegateMail.html.includes("presentation slot time"));
  assert.ok(delegateMail.html.includes("conference volunteers"));

  // Private attachment validation
  const att = await loadAndValidateScheduleAttachment();
  assert.equal(att.meta.valid, true);
  assert.equal(att.meta.fileName, INVITATION_CONFIG.schedulePdfAttachmentName);
  assert.equal(att.meta.pageCount, 8);
  assert.ok(att.meta.sizeBytes > 10000);

  // RBAC & Step-up checks
  assert.equal(hasPermission("USER", "invitations:read"), false);
  assert.equal(hasPermission("USER", "invitations:send"), false);
  assert.equal(hasPermission("ADMIN", "invitations:send"), true);
  assert.equal(hasPermission("SUPER_ADMIN", "invitations:send"), true);
  assert.equal(requiresStepUpFor("invitations:send"), true);

  // Typed confirmation validation
  assert.equal(
    invitationCampaignCreateSchema.safeParse({
      segment: "POSTER",
      subject: "Subject line",
      recipientUserIds: ["u1"],
      confirmText: "NO",
    }).success,
    false
  );
  assert.equal(
    invitationCampaignCreateSchema.safeParse({
      segment: "POSTER",
      subject: "GEOCON-2026: Invitation ({{regId}})",
      recipientUserIds: ["u1"],
      confirmText: "SEND",
    }).success,
    true
  );
});
