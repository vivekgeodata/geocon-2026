# GEOCON-2026 Change Checklist & Project Decisions

## Change Checklist (Follow Before Any Future Edit)

1. **Search the whole repository first** for every related keyword, field name, route, text string, and value (`Select-String` / `rg` across `src/`, `prisma/`, `public/`, `README.md`, `.env.example`).
2. **Update the shared config instead of hard-coding:** Static conference metadata, default fees, default deadlines, organiser details, status flow definitions, and word limits belong in `src/config/site.ts`. Admin-editable values (`fees`, `deadline`, `importantDates`) come from `SiteSettings` in PostgreSQL with `src/config/site.ts` as fallback.
3. **Update all layers consistently:**
   - UI text, forms, and public pages (including `FAQ` and `Registration`)
   - Client & server Zod validation (`src/lib/validators.ts`)
   - API route handlers (`src/app/api/...`)
   - Prisma schema & PostgreSQL migrations (`prisma/schema.prisma`, `prisma/migrations/`)
   - Email templates (`src/lib/email.ts`, `src/lib/submission-email.ts`)
   - PDF & CSV/Excel exports (`src/lib/pdf.ts`, `src/app/api/admin/export/route.ts`)
   - `README.md` and `.env.example`
4. **Remove replaced code & unused assets completely:** Delete dead components, API routes, unused env vars, unused npm packages, and obsolete images/files in the same change.
5. **Verify before finishing:**
   - Run `npm run lint`
   - Run `npm run typecheck`
   - Run `npm run build`
   - Run a case-insensitive repo grep sweep to verify zero stale references remain.

---

## Project Decisions (Authoritative)

- **Database:** PostgreSQL on Neon only (`prisma/schema.prisma` uses `provider = "postgresql"`). No SQLite / `dev.db`.
- **Hosting:** Vercel (read-only serverless filesystem at runtime).
- **Payment Proof:** Transaction/UTR ID (8–30 alphanumeric, case-insensitive unique), payment date (not in future), and category-derived read-only amount paid. **No payment screenshot upload** anywhere.
- **File Storage:** None. No Cloudinary, Supabase Storage, Google Drive, S3, or `/uploads` folder.
- **Payment QR:** Static file served at `/public/payment-qr.png`. Updated only by replacing that file in the repository and redeploying (no runtime disk upload).
- **Emails (4 types — 3 participant-triggered + 1 admin-triggered):**
  1. OTP emails (signup email verification & forgot-password reset)
  2. One `"Submission Received"` email sent once when complete for its path (`ABSTRACT`: abstract + payment; `DELEGATE`: payment — atomic check-and-set on `User.receivedEmailSentAt` inside a transaction)
  3. Final decision email (`Approved` / `Rejected` with remark)
  4. `"Conference Invitation"` email (`POSTER` / `ORAL` / `DELEGATE` segments, triggered strictly by an authorized Admin/Super Admin via **Admin -> Invitations** with step-up re-auth, attaching `assets/email/GEOCON-2026_Schedule.pdf`; completely independent of `receivedEmailSentAt`). Do not add any other email type.
- **Status Flow:** `Not Submitted` → `Abstract Submitted` → `Payment Pending` → `Under Review` → `Approved` / `Rejected`, with progress percentages (`Verified 20%`, `Abstract 40%`, `Payment 60%`, `Under Review 80%`, `Approved 100%`) defined once in `src/config/site.ts`.
- **Removed Pages:** Contact page (`/contact`) and Travel & Accommodation page (`/travel`) are permanently removed; official contact email and address remain in the shared footer across all pages.
- **Brochure v3 Source of Truth & Governance (`content-source/V3_INVENTORY.md`):** `GEOCON-2026_Brochure_v3.pdf` governs the deadline (`8 December 2026`), structured `Jointly Organised By` hierarchy (`SITE_CONFIG.organiserLines`), official website address (`www.geoconcusat.in` / `https://www.geoconcusat.in`), `Local Organising Committee` naming across routes/UI/emails/PDFs, exact committee rosters in `src/data/committees.ts`, non-interactive 5-item `EVENT_HIGHLIGHTS` hero strip in `src/data/events.ts`, and `public/images/golden-jubilee.jpg` banner exclusively on `/golden-jubilee`.
- **Deliverability & UX Notices:** Shared `SITE_CONFIG.spamNotice` rendered via `<SpamNotice />` on auth/OTP/reset/dashboard/FAQ/emails; `"Payment details received"` accessible dialog triggers once on server-confirmed payment POST; `<ShineLogo />` + hero 3D flip medallion brand the Golden Jubilee HD crest.
- **Structured Abstracts v2 & Volume PDF:** Single source of truth config in `src/config/abstract.ts` (re-exported via `src/config/site.ts`); `Abstract.authors` (`{ id, name, affiliationIds, isCorresponding }[]`), `Abstract.correspondingEmail`, and `Abstract.affiliations` (`{ id, department?, institution }[]`) alongside `keywords String[]`, optional `legacyAuthorsText` fallback, and Secretariat correction tracking (`editedByAdminId`, `editedByAdminAt`) via `PATCH /api/admin/registrations/[id]/abstract` (note: the author marked with `*` is always the **corresponding author**; `"presenting"` is not used for authors/emails); `AbstractForm` / `StructuredAbstractForm` includes local draft autosave, symbol picker, structured preview, and uniform Zod errors; admin exports US Letter (`612×792 pt`) typeset PDFs buffered cleanly via `pdfkit` (`renderAbstractVolumeBuffer` in `src/lib/pdf/abstractVolume.ts`, layout constants in `src/lib/pdf/layout.ts`, Vercel `outputFileTracingIncludes` in `next.config.ts`).
- **Final Registration Lock:** Once both abstract and payment details exist, `User.lockedAt` is set atomically inside `src/lib/submission-email.ts` and enforced on every profile/abstract/payment API mutation; admin `REJECTED` clears `lockedAt` (keeping `receivedEmailSentAt` intact) to allow resubmission; admins can still edit abstracts directly via the Secretariat Correction Tool without mailing participants.
- **OTP & Forgot-Password Hardening:** `OtpToken.purpose` uses Postgres enum `OtpPurpose` (`SIGNUP_VERIFY | PASSWORD_RESET`); rate limiting uses serverless-safe Postgres `RateLimit` buckets; 3-step `/forgot-password` flow (accessible from both `/login` and `/admin/login`) verifies OTP into a single-use 10-minute httpOnly `pwd-reset` `jti` cookie backed by `PasswordResetToken` before resetting password, rejects same-as-old passwords, and increments `User.tokenVersion` to invalidate all active sessions globally.
- **Official Brand Logos (`src/config/brand.ts` & `src/components/ui/BrandLogo.tsx`):** Official `GEOCON-2026` logo (`public/images/brand/geocon-*`) is the primary event brand across navigation, hero lockup, headers, auth, dashboards, emails, confirmation PDF, and abstract volume PDF (`132×24.4 pt` top-right in `src/lib/pdf/abstractVolume.ts`); Department Golden Jubilee logo (`MSc_Marine_Geology_Programme_logo_HD` / `logo-*`) remains strictly in `GoldenJubileeBadge.tsx` (untouched 3D flip), `/golden-jubilee`, `/about` (Host Department), and footer secondary attribution.


---

## Phase Additions Checklist (Delegate Path, RBAC Admin, Poster Guidelines)

### Non-Abstract Delegate Path (`DELEGATE`)
- [ ] `src/config/site.ts`: single progress definition (`ABSTRACT_PROGRESS_STEPS`, `DELEGATE_PROGRESS_STEPS`, `getRegistrationProgress`), `feesSameNote`, `delegateLockedMessage`.
- [ ] `src/lib/registration.ts`: shared `isRegistrationLocked()` rule for `ABSTRACT` vs `DELEGATE`.
- [ ] `src/lib/submission-email.ts`, `src/lib/email.ts`, `src/lib/pdf.ts`: no fabricated abstract fields for `DELEGATE`; only 3 email types maintained.
- [ ] Public links & pages (`/`, `/registration`, `/call-for-abstracts`, `/important-dates`, `/faq`, `/register?type=`) reflect both paths clearly.

### Safe Admin RBAC & Audit Trail
- [ ] `src/config/roles.ts`: `USER | ADMIN | SUPER_ADMIN` permissions map + `SENSITIVE_PERMISSIONS`.
- [ ] `src/lib/audit.ts`: `runAdminMutation()` atomic transaction + secret-redacted `AuditLog` + `ADMIN_NO_STORE_HEADERS`.
- [ ] Step-up re-authentication (`/api/admin/step-up`, `StepUpModal`) enforced before bulk review, soft/hard delete, disable/enable, temp password/OTP reset, admin management, backup export, and cleanup.
- [ ] Last `SUPER_ADMIN` and self-modification safeguards active on `/api/admin/admins/[id]`.

### Poster Presentation Instructions
- [ ] `content-source/POSTER_SPEC.md` and `src/config/poster.ts` match `GEOCON-2026 POSTER TEMPLATE.pptx`.
- [ ] Official download `/downloads/GEOCON-2026-Poster-Template.pptx` and preview `/images/poster-template-preview.webp` verified.
- [ ] Shown on Call for Abstracts, FAQ, Poster-selected `StructuredAbstractForm`, and Poster Dashboard summary.
