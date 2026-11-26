import { z } from "zod";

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
  purpose: z.enum(["VERIFY_EMAIL", "RESET_PASSWORD"]).default("VERIFY_EMAIL"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
});

export const resetPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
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

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export const abstractSchema = z.object({
  title: z.string().trim().min(5, "Abstract title is too short").max(300, "Title max 300 characters"),
  authors: z.string().trim().min(3, "Authors and affiliations are required").max(1000),
  presentingEmail: z.string().trim().toLowerCase().email("Valid presenting author email is required"),
  mode: z.enum(PRESENTATION_MODES, {
    errorMap: () => ({ message: "Select Oral or Poster" }),
  }),
  body: z
    .string()
    .trim()
    .min(50, "Abstract text is too short (please write ~300 words)")
    .max(6000, "Abstract text is too long")
    .refine((val) => countWords(val) <= 500, {
      message: "Abstract exceeds hard limit of 500 words (target ~300 words)",
    }),
});

export function getTodayIstDateString(): string {
  // IST is UTC+05:30
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export const paymentSchema = z.object({
  transactionId: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9]{8,30}$/,
      "Transaction ID must be 8 to 30 alphanumeric characters (no spaces or symbols)"
    ),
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
    action: z.enum(["APPROVED", "REJECTED"]),
    adminRemark: z.string().trim().max(1000).optional(),
  })
  .refine(
    (data) => data.action === "APPROVED" || (data.adminRemark && data.adminRemark.trim().length >= 3),
    {
      message: "Please provide a clear remark when rejecting a payment",
      path: ["adminRemark"],
    }
  );

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(120),
  email: z.string().trim().email("Valid email address is required"),
  affiliation: z.string().trim().max(200).optional().default(""),
  subject: z.string().trim().min(3, "Subject is required").max(200),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000),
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
  importantDates: importantDatesSchema,
});
