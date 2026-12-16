import { z } from "zod";
import { ABSTRACT_LIMITS, FOCAL_THEME_OPTIONS } from "@/config/abstract";
import { INVITATION_CONFIG, INVITATION_SEGMENTS } from "@/config/invitations";
import { countWords, sanitizePlainText } from "@/lib/abstract-format";

export { countWords };

export const CATEGORIES = [
  "FACULTY_SCIENTIST",
  "POST_DOC",
  "RESEARCH_SCHOLAR",
  "STUDENT",
] as const;

export type ParticipantCategory = (typeof CATEGORIES)[number];

export const PRESENTATION_MODES = ["ORAL", "POSTER"] as const;
export type PresentationMode = (typeof PRESENTATION_MODES)[number];

export const PAYMENT_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const OTP_PURPOSES = ["SIGNUP_VERIFY", "PASSWORD_RESET"] as const;
export type OtpPurposeValue = (typeof OTP_PURPOSES)[number];

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must not exceed 128 characters")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name is required").max(120),
    email: z.string().trim().toLowerCase().email("Valid email address is required"),
    password: passwordSchema,
    confirmPassword: z.string(),
    phone: z
      .string()
      .trim()
      .min(7, "Valid mobile number is required")
      .max(20, "Mobile number is too long")
      .regex(/^[+\d\s()-]{7,20}$/, "Invalid mobile number format"),
    institution: z.string().trim().min(2, "Institution / Affiliation is required").max(200),
    category: z.enum(CATEGORIES, {
      errorMap: () => ({ message: "Please select a valid category" }),
    }),
    cityCountry: z.string().trim().min(2, "City / Country is required").max(120),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const verifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

export const resendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  purpose: z
    .enum(["SIGNUP_VERIFY", "PASSWORD_RESET", "VERIFY_EMAIL", "RESET_PASSWORD"])
    .default("SIGNUP_VERIFY")
    .transform((v): OtpPurposeValue => {
      if (v === "RESET_PASSWORD" || v === "PASSWORD_RESET") return "PASSWORD_RESET";
      return "SIGNUP_VERIFY";
    }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
});

export const forgotPasswordVerifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Verification code must be 6 digits"),
});

export const resetPasswordConfirmSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Valid mobile number is required")
    .max(20)
    .regex(/^[+\d\s()-]{7,20}$/, "Invalid mobile number format"),
  institution: z.string().trim().min(2, "Institution is required").max(200),
  category: z.enum(CATEGORIES),
  cityCountry: z.string().trim().min(2, "City / Country is required").max(120),
});

export const affiliationItemSchema = z.object({
  id: z.coerce.number().int().positive("Affiliation number must be positive"),
  department: z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .max(
          ABSTRACT_LIMITS.affiliationDeptMax,
          `Department / Division max ${ABSTRACT_LIMITS.affiliationDeptMax} characters`
        )
    )
    .optional(),
  institution: z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .min(
          ABSTRACT_LIMITS.affiliationInstMin,
          "Institution name is required"
        )
        .max(
          ABSTRACT_LIMITS.affiliationInstMax,
          `Institution max ${ABSTRACT_LIMITS.affiliationInstMax} characters`
        )
    ),
});

export const authorItemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, "Author identifier is required")
    .max(64),
  name: z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .min(ABSTRACT_LIMITS.authorNameMin, "Author name is required")
        .max(
          ABSTRACT_LIMITS.authorNameMax,
          `Author name max ${ABSTRACT_LIMITS.authorNameMax} characters`
        )
    ),
  affiliationIds: z
    .array(z.coerce.number().int().positive())
    .min(1, "Select at least one affiliation for each author"),
  isCorresponding: z.boolean(),
});

const keywordArrayBaseSchema = z
  .array(
    z
      .string()
      .transform((v) => sanitizePlainText(v))
      .pipe(
        z
          .string()
          .min(
            ABSTRACT_LIMITS.keywordMinLength,
            `Each keyword must be at least ${ABSTRACT_LIMITS.keywordMinLength} characters`
          )
          .max(
            ABSTRACT_LIMITS.keywordMaxLength,
            `Each keyword must be at most ${ABSTRACT_LIMITS.keywordMaxLength} characters`
          )
      )
  )
  .max(
    ABSTRACT_LIMITS.maxKeywords,
    `Provide at most ${ABSTRACT_LIMITS.maxKeywords} keywords`
  );

const keywordsSchema = ABSTRACT_LIMITS.keywordsRequired
  ? keywordArrayBaseSchema.min(
      ABSTRACT_LIMITS.minKeywords,
      `Provide between ${ABSTRACT_LIMITS.minKeywords} and ${ABSTRACT_LIMITS.maxKeywords} keywords`
    )
  : keywordArrayBaseSchema;

const abstractBaseFields = {
  title: z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .min(
          ABSTRACT_LIMITS.titleMin,
          `Abstract title must be at least ${ABSTRACT_LIMITS.titleMin} characters`
        )
        .max(
          ABSTRACT_LIMITS.titleMax,
          `Abstract title max ${ABSTRACT_LIMITS.titleMax} characters`
        )
    ),
  affiliations: z
    .array(affiliationItemSchema)
    .min(1, "At least one affiliation is required")
    .max(
      ABSTRACT_LIMITS.maxAffiliations,
      `Maximum ${ABSTRACT_LIMITS.maxAffiliations} affiliations allowed`
    ),
  authors: z
    .array(authorItemSchema)
    .min(1, "At least one author is required")
    .max(
      ABSTRACT_LIMITS.maxAuthors,
      `Maximum ${ABSTRACT_LIMITS.maxAuthors} authors allowed`
    ),
  keywords: keywordsSchema,
  correspondingEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Valid corresponding author email is required"),
  mode: z.enum(PRESENTATION_MODES, {
    errorMap: () => ({ message: "Select Oral or Poster presentation mode" }),
  }),
  body: z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .min(
          ABSTRACT_LIMITS.bodyMinChars,
          `Abstract text is too short (target ~${ABSTRACT_LIMITS.softWordTarget} words)`
        )
        .max(ABSTRACT_LIMITS.bodyMaxChars, "Abstract text is too long")
        .refine((val) => countWords(val) <= ABSTRACT_LIMITS.hardWordCap, {
          message: `Abstract exceeds hard limit of ${ABSTRACT_LIMITS.hardWordCap} words (target ~${ABSTRACT_LIMITS.softWordTarget} words)`,
        })
    ),
};

function validateAbstractRelations(
  val: {
    authors: Array<{ affiliationIds: number[]; isCorresponding: boolean }>;
    affiliations: Array<{ id: number }>;
  },
  ctx: z.RefinementCtx
) {
  const correspondingCount = val.authors.filter((a) => a.isCorresponding).length;
  if (correspondingCount !== 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Exactly one corresponding author must be selected",
      path: ["authors"],
    });
  }

  const validIds = new Set(val.affiliations.map((a) => a.id));
  const usedIds = new Set<number>();

  val.authors.forEach((author, idx) => {
    if (author.affiliationIds.some((id) => !validIds.has(id))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Author references a non-existent affiliation number",
        path: ["authors", idx, "affiliationIds"],
      });
    }
    author.affiliationIds.forEach((id) => usedIds.add(id));
  });

  val.affiliations.forEach((aff, idx) => {
    if (!usedIds.has(aff.id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Affiliation #${aff.id} is not linked to any author. Link it to an author or remove it.`,
        path: ["affiliations", idx],
      });
    }
  });
}

export const abstractSchema = z
  .object({
    ...abstractBaseFields,
    focalTheme: z.enum(FOCAL_THEME_OPTIONS, {
      errorMap: () => ({ message: "Please select a Focal Theme" }),
    }),
  })
  .superRefine(validateAbstractRelations);

export const adminAbstractSchema = z
  .object({
    ...abstractBaseFields,
    focalTheme: z
      .union([z.enum(FOCAL_THEME_OPTIONS), z.literal("")])
      .nullable()
      .optional()
      .transform((v) => (v ? v : null)),
  })
  .superRefine(validateAbstractRelations);

export function getTodayIstDateString(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const paymentSchema = z.object({
  transactionId: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9]{8,30}$/,
      "Transaction ID must be 8 to 30 alphanumeric characters (no spaces or symbols)"
    )
    .transform((v) => v.toUpperCase()),
  paidDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Valid payment date is required")
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Valid payment date is required",
    })
    .refine((val) => val <= getTodayIstDateString(), {
      message: "Payment date cannot be in the future",
    }),
  amount: z.coerce
    .number()
    .int("Amount must be a whole number in INR")
    .min(1, "Amount must be greater than 0")
    .max(500000),
});

export const adminReviewSchema = z
  .object({
    action: z.enum(["APPROVED", "REJECTED", "PENDING"]),
    adminRemark: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      data.action !== "REJECTED" ||
      (data.adminRemark && data.adminRemark.trim().length >= 3),
    {
      message: "Please provide a clear remark when rejecting a payment",
      path: ["adminRemark"],
    }
  );

export const participationTypeSchema = z.object({
  participationType: z.enum(["ABSTRACT", "DELEGATE"]),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current or temporary password is required"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from your temporary or current password",
    path: ["newPassword"],
  });

export const adminStepUpSchema = z.object({
  password: z.string().min(1, "Password is required for verification"),
});

export const adminBulkReviewSchema = z
  .object({
    userIds: z.array(z.string().min(1)).min(1, "Select at least one registration").max(100),
    action: z.enum(["APPROVED", "REJECTED"]),
    adminRemark: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) =>
      data.action === "APPROVED" ||
      (data.adminRemark && data.adminRemark.trim().length >= 3),
    {
      message: "Please provide a clear remark for bulk rejection",
      path: ["adminRemark"],
    }
  );

export const adminRegistrationEditSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[+\d\s()-]{7,20}$/, "Invalid mobile number format"),
  institution: z.string().trim().min(2).max(200),
  category: z.enum(CATEGORIES),
  cityCountry: z.string().trim().min(2).max(120),
  participationType: z.enum(["ABSTRACT", "DELEGATE"]).nullable(),
  adminNote: z.string().trim().max(2000).nullable().optional(),
  payment: z
    .object({
      transactionId: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9]{8,30}$/, "Transaction ID must be 8-30 alphanumeric characters")
        .transform((v) => v.toUpperCase()),
      paidDate: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Valid payment date required")
        .refine((val) => !Number.isNaN(Date.parse(val)), "Valid payment date required"),
      amount: z.coerce.number().int().min(0).max(500000),
      status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
      adminRemark: z.string().trim().max(1000).nullable().optional(),
    })
    .optional(),
});

export const adminRegistrationActionSchema = z.object({
  action: z.enum([
    "UNLOCK",
    "RELOCK",
    "RESEND_DECISION_EMAIL",
    "SOFT_DELETE",
    "RESTORE",
  ]),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email("Valid email address is required"),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[+\d\s()-]{7,20}$/, "Invalid mobile number format"),
  institution: z.string().trim().min(2).max(200),
  category: z.enum(CATEGORIES),
  cityCountry: z.string().trim().min(2).max(120),
  isVerified: z.boolean(),
});

export const adminUserCredentialActionSchema = z.object({
  action: z.enum([
    "SEND_RESET_OTP",
    "GENERATE_TEMP_PASSWORD",
    "FORCE_LOGOUT",
    "DISABLE",
    "ENABLE",
    "SOFT_DELETE",
    "RESTORE",
  ]),
});

export const adminCreateAccountSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email("Valid email required"),
  role: z.enum(["ADMIN", "SUPER_ADMIN"]),
});

export const adminManageAccountSchema = z.object({
  action: z.enum([
    "SET_ROLE",
    "DISABLE",
    "ENABLE",
    "GENERATE_TEMP_PASSWORD",
    "FORCE_LOGOUT",
  ]),
  role: z.enum(["ADMIN", "SUPER_ADMIN"]).optional(),
});

export const adminDataCleanupSchema = z.object({
  action: z.enum(["PURGE_EXPIRED_TOKENS", "DELETE_STALE_UNVERIFIED"]),
  olderThanDays: z.coerce.number().int().min(1).max(365).optional(),
  confirmText: z.string().trim().optional(),
});

export const feesSchema = z.object({
  FACULTY_SCIENTIST: z.coerce.number().int().min(0).max(100000),
  POST_DOC: z.coerce.number().int().min(0).max(100000),
  RESEARCH_SCHOLAR: z.coerce.number().int().min(0).max(100000),
  STUDENT: z.coerce.number().int().min(0).max(100000),
});

export const importantDatesSchema = z.object({
  abstractDeadlineLabel: z.string().trim().min(2).max(120),
  acceptanceNotification: z.string().trim().min(2).max(200),
  registrationDeadline: z.string().trim().min(2).max(200),
  conferenceDates: z.string().trim().min(2).max(200),
  venueName: z.string().trim().min(2).max(250),
  venueAddress: z.string().trim().min(5).max(500),
  paymentInstructions: z.string().trim().min(5).max(1500),
});

export const siteSettingsUpdateSchema = z.object({
  fees: feesSchema,
  deadline: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Valid deadline date/time is required",
  }),
  registrationOpen: z.boolean().default(true),
  registrationDeadline: z
    .string()
    .nullable()
    .optional()
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), {
      message: "Valid delegate registration deadline date/time is required",
    }),
  importantDates: importantDatesSchema,
});

export const invitationPreviewSchema = z.object({
  segment: z.enum(INVITATION_SEGMENTS),
  subject: z
    .string()
    .trim()
    .min(5, "Email subject must be at least 5 characters")
    .max(INVITATION_CONFIG.subjectMaxLength)
    .refine((val) => !/[\r\n]/.test(val), "Email subject must be single-line"),
  customNote: z
    .string()
    .trim()
    .max(
      INVITATION_CONFIG.customNoteMaxLength,
      `Additional message must not exceed ${INVITATION_CONFIG.customNoteMaxLength} characters`
    )
    .optional()
    .nullable(),
  sampleUserId: z.string().trim().max(64).optional().nullable(),
});

export const invitationTestSendSchema = z.object({
  segment: z.enum(INVITATION_SEGMENTS),
  subject: z
    .string()
    .trim()
    .min(5, "Email subject must be at least 5 characters")
    .max(INVITATION_CONFIG.subjectMaxLength)
    .refine((val) => !/[\r\n]/.test(val), "Email subject must be single-line"),
  customNote: z
    .string()
    .trim()
    .max(INVITATION_CONFIG.customNoteMaxLength)
    .optional()
    .nullable(),
});

export const invitationCampaignCreateSchema = z.object({
  segment: z.enum(INVITATION_SEGMENTS),
  subject: z
    .string()
    .trim()
    .min(5, "Email subject must be at least 5 characters")
    .max(INVITATION_CONFIG.subjectMaxLength)
    .refine((val) => !/[\r\n]/.test(val), "Email subject must be single-line"),
  customNote: z
    .string()
    .trim()
    .max(INVITATION_CONFIG.customNoteMaxLength)
    .optional()
    .nullable(),
  recipientUserIds: z
    .array(z.string().trim().min(1).max(64))
    .min(1, "Select at least one recipient to send invitations")
    .max(2000),
  includeAlreadySent: z.boolean().default(false),
  confirmText: z.literal("SEND", {
    errorMap: () => ({ message: 'Type "SEND" in uppercase to confirm sending invitations.' }),
  }),
});

export const invitationSingleResendSchema = z.object({
  userId: z.string().trim().min(1).max(64),
  customNote: z
    .string()
    .trim()
    .max(INVITATION_CONFIG.customNoteMaxLength)
    .optional()
    .nullable(),
  confirm: z.literal(true, {
    errorMap: () => ({ message: "Explicit confirmation is required to resend invitation." }),
  }),
});

export const invitationCampaignActionSchema = z.object({
  action: z.enum(["START", "RETRY_FAILED", "CANCEL"]),
});

export const invitationSendAllSchema = z.object({
  subjects: z
    .object({
      POSTER: z.string().trim().min(3).max(INVITATION_CONFIG.subjectMaxLength).optional(),
      ORAL: z.string().trim().min(3).max(INVITATION_CONFIG.subjectMaxLength).optional(),
      DELEGATE: z.string().trim().min(3).max(INVITATION_CONFIG.subjectMaxLength).optional(),
    })
    .optional(),
  includeAlreadySent: z.boolean().default(false),
  confirmText: z.literal("SEND", {
    errorMap: () => ({ message: 'Type "SEND" in uppercase to confirm sending invitations.' }),
  }),
});
