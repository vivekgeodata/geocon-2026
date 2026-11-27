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
- **Emails (exactly 3 types):**
  1. OTP emails (signup email verification & forgot-password reset)
  2. One `"Submission Received"` email sent once when **both** abstract and payment details exist (atomic check-and-set on `User.receivedEmailSentAt` inside a transaction)
  3. Final decision email (`Approved` / `Rejected` with remark)
- **Status Flow:** `Not Submitted` → `Abstract Submitted` → `Payment Pending` → `Under Review` → `Approved` / `Rejected`, with progress percentages (`Verified 20%`, `Abstract 40%`, `Payment 60%`, `Under Review 80%`, `Approved 100%`) defined once in `src/config/site.ts`.
- **Removed Pages:** Contact page (`/contact`) and Travel & Accommodation page (`/travel`) are permanently removed; official contact email and address remain in the shared footer across all pages.
- **Brochure PPT Source of Truth:** `GEOCON-2026_Brochure_final.pptx` (`content-source/CONTENT_INVENTORY.md`) governs brochure copy, 4 department milestones, joint organisers (CUSAT, NCPOR, INCOIS, NCESS), funding bodies (MoES, KSCSTE, ANRF), Patrons + 28 Advisory Committee members (`src/data/committees.ts`), and registration fee structure.
- **Deliverability & UX Notices:** Shared `SITE_CONFIG.spamNotice` rendered via `<SpamNotice />` on auth/OTP/reset/dashboard/FAQ/emails; `"Payment details received"` accessible dialog triggers once on server-confirmed payment POST; `<ShineLogo />` + hero 3D flip medallion brand the Golden Jubilee HD crest.
