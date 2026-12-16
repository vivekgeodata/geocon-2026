# GEOCON-2026 — Golden Jubilee Conference on Geosciences

Official web portal for **GEOCON-2026** (*"50 Years of Marine Geology at CUSAT: Advancing Earth, Ocean and Climate Sciences"*), jointly organised by the **Department of Marine Geology and Geophysics | School of Marine Sciences | CUSAT-NCPOR Centre for Polar Sciences | Geo-Marine Society (GeMS) — Cochin University of Science and Technology (CUSAT)**, alongside **NCPOR (Goa)**, **INCOIS (Hyderabad)**, and **NCESS (Trivandrum)**.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database**: PostgreSQL (Neon) with Prisma 6 ORM
- **Hosting**: Vercel
- **Authentication**: Custom Email + Password (`bcryptjs`), 6-digit hashed OTP verification, Forgot Password OTP, secure HTTP-only JWT cookie (`jose`), Edge middleware RBAC
- **Email**: Nodemailer with Gmail SMTP App Password (falls back to server console logging on `localhost` when `SMTP_USER` / `SMTP_PASS` are unset)
- **Payment Verification**: Static QR image at `/public/payment-qr.png` + unique case-insensitive Transaction/UTR ID (8–30 alphanumeric characters), non-future payment date, and category-derived fee verification
- **Exports & Documents**: Server-side Confirmation PDF & Book of Abstracts PDF (`pdf-lib`), Excel `.xlsx` (`exceljs`), and UTF-8 CSV

---

## Static Assets

- **Institutional Logos**: Stored in `public/images/logos/` (`cusat.png`, `Marinesciences.jpg`, `cusat_ncpor.jpg`, `ncpor.jpg`).
- **Payment QR Image**: Served statically from `public/payment-qr.png`. To update the QR code, replace `public/payment-qr.png` in the repository and redeploy.

---

## Setup & Run Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Set your Neon PostgreSQL `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_APP_URL`, and Gmail SMTP credentials (`SMTP_USER`, `SMTP_PASS`).

3. **Generate Prisma client, run PostgreSQL migrations, and seed Admin + Settings**:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

5. **Verification & production build**:
   ```bash
   npm run lint
   npm run typecheck
   npm run build
   npm run start
   ```

---

## Deploying to Vercel + Neon PostgreSQL

1. Provision a Neon PostgreSQL database and copy the pooled/direct connection string into `DATABASE_URL`.
2. Add all variables from `.env.example` in the Vercel project settings (`NEXT_PUBLIC_APP_URL` set to your `https://...` domain).
3. Run migrations and seed against your Neon database:
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```
4. Deploy to Vercel (`git push` or `vercel --prod`).

### Custom Domain (`www.geoconcusat.in`)
1. Open your Vercel project → **Settings → Domains** and add `geoconcusat.in` and `www.geoconcusat.in`.
2. Configure the A / CNAME DNS records shown by Vercel at your domain registrar.
3. Once DNS propagates and SSL is active, update the `NEXT_PUBLIC_APP_URL` environment variable to `https://www.geoconcusat.in` so `metadataBase`, canonical/sitemap URLs, Open Graph URLs, and email links automatically resolve to the live domain.

---

## Email Deliverability (Important for Production)

The website displays consistent spam-folder notices on the Registration, OTP, Password Reset, Dashboard, Payment Confirmation Modal, FAQ, and inside every email footer (`SITE_CONFIG.spamNotice`), sets `From: GEOCON-2026 Local Organising Committee` and `Reply-To: geocon.cusat@gmail.com`, and sends both HTML and plain-text parts.

> **Important:** On-screen notices help participants recover messages, **but DNS sender authentication is the real fix** to keep emails out of Spam/Junk folders:
> 1. Replace plain `smtp.gmail.com` app passwords with a dedicated transactional email provider (**Resend**, **Brevo**, or **Postmark**) using their SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
> 2. Verify your sending domain (e.g., `geocon2026.cusat.ac.in` or your official conference domain) in the provider dashboard.
> 3. Publish **SPF**, **DKIM**, and **DMARC** DNS records for that sending domain, and set `SMTP_FROM` to an address on that authenticated domain.

---

## End-to-End Test Checklist

1. **Signup & OTP:** Register at `/register` → verify OTP at `/verify-otp` → lands on `/dashboard` at **20% (`Not Submitted` / `Account Verified`)**.
2. **Submit abstract only (no email):** Submit an abstract on `/dashboard` → progress moves to **40% (`Payment Pending`)**; **no** `"Submission Received"` email is sent yet.
3. **Submit payment (locks registration & sends one email):** Confirm final submission dialog → progress moves to **80% (`Under Review`)**, registration is locked (`lockedAt`), and **one** `"GEOCON-2026: Submission Received – Registration ID ..."` email arrives.
4. **Edit attempt after lock is blocked:** Attempting to call `POST/PUT /api/user/abstract`, `POST /api/user/payment`, or `PUT /api/user/profile` once locked returns `403`.
5. **Duplicate Transaction ID (blocked):** Submit the same Transaction ID (or different casing) from a second account → blocked with `"This transaction ID has already been used. Please check and re-enter."`.
6. **Deadline passed:** Attempting to submit a first-time abstract after the deadline returns `403` from the server.
7. **Admin approves & exports PDF:** Sign in at `/admin/login`, inspect the registration, download single or filtered **Abstract Volume PDF** (`pdfkit` + bundled `Domitian` Palatino-series OTFs and `DejaVuSerif` fallback, US Letter `612×792 pt` matching the sample spec in `content-source/PDF_SPEC.md`), or click **Approve Registration** → decision email is sent, and the participant dashboard reaches **100% Approved**.


---

## Recent Platform Capabilities (Delegate Path, RBAC Admin & Poster Template)

### 1. Participation Paths (`ABSTRACT` & `DELEGATE`)
- Same category fee schedule applies whether presenting (`ABSTRACT`) or attending without an abstract (`DELEGATE`).
- Verified participants choose their path on `/dashboard` (or pre-select via `/register?type=abstract` or `/register?type=delegate`), and can switch paths until final submission lock.
- **`ABSTRACT`**: 5-step progress (`20% / 40% / 60% / 80% / 100%`), locks once both abstract and non-rejected payment exist. Uses hard abstract deadline (`SiteSettings.deadline`).
- **`DELEGATE`**: 4-step progress (`25% / 50% / 75% / 100%`), locks immediately on payment submission. Controlled independently via `SiteSettings.registrationOpen` and optional `SiteSettings.registrationDeadline`.

### 2. Official Poster Template (Instructions Only)
- Official template: `public/downloads/GEOCON-2026-Poster-Template.pptx` (`84.1 × 118.9 cm` A0 Portrait, Times New Roman).
- Preview image: `public/images/poster-template-preview.webp`.
- Poster slides are **not** uploaded on the website; authors select `POSTER` mode during abstract submission and bring their printed poster to CUSAT.

### 3. Role-Based Admin Panel & Database Management
- **Roles**: `ADMIN` (Committee Admin — registrations, user support, credentials, audit log view) vs `SUPER_ADMIN` (also manages Admin accounts, fee/deadline/site settings, full sanitized backups, and safe database cleanup).
- **Security**:
  - Database-backed rate limiting (`RateLimit`) & per-account login lockout (`failedLoginAttempts` / `lockedUntil`).
  - Admin sessions require both a 12h session JWT (`tokenVersion` revocation supported) and a rolling 30m idle activity cookie, plus 5m step-up password verification (`/api/admin/step-up`) for sensitive actions.
  - Double-submit CSRF cookie (`geocon_csrf`) + same-origin validation on admin mutations.
  - Append-only `AuditLog` capturing before/after JSON with secrets/hashes automatically redacted.
- **Neon PostgreSQL Operations & Backup**:
  - Deploy migrations first on Neon before deploying application code:
    ```bash
    npx prisma migrate deploy
    ```
  - Quick inspection via Prisma Studio (`npm run db:studio`) or the Neon Console SQL Editor / Branching & Point-in-Time Restore (PITR).
  - Use **Admin -> Data & Backup** (`SUPER_ADMIN`) for full sanitized `.json` / `.xlsx` exports and safe cleanup of expired tokens or stale unverified accounts.

---

### 4. Sending Invitations (with Schedule PDF Attachment)
- **Private Attachment Location**: `assets/email/GEOCON-2026_Schedule.pdf` (private server-only asset directory traced into `/api/admin/invitations/**` and `/api/admin/email-campaigns/**` via `next.config.ts`). There is no runtime file-upload UI by design; to update the schedule PDF later, replace `assets/email/GEOCON-2026_Schedule.pdf` in the repository and redeploy.
- **Segments & Eligibility**:
  - `POSTER`: `participationType = ABSTRACT` and `abstract.mode = POSTER`
  - `ORAL`: `participationType = ABSTRACT` and `abstract.mode = ORAL`
  - `DELEGATE`: `participationType = DELEGATE`
  - Only **APPROVED**, active (non-deleted, non-disabled) registrations with a valid account email receive invitations; eligibility is re-checked immediately before each email is dispatched.
- **Batching & Daily Limit Controls** (`.env.example`):
  - `EMAIL_BATCH_SIZE` (default `10`): Emails processed per serverless batch call.
  - `EMAIL_BATCH_DELAY_MS` (default `1500`): Delay in milliseconds between sends over a pooled SMTP connection.
  - `EMAIL_DAILY_LIMIT` (default `400`): Rolling 24-hour cap enforced before claiming new recipients.
- **Deliverability Warning**:
  - Standard Gmail SMTP (`smtp.gmail.com`) enforces strict daily sending caps (~100–500/day depending on account type), and bulk emails carrying PDF attachments frequently land in recipients' Spam/Junk folders.
  - For reliable inbox delivery, use a dedicated transactional email provider (**Resend** or **Brevo**) configured with **SPF**, **DKIM**, and **DMARC** records on a domain you control, and always remind participants to check their Spam folder (`SITE_CONFIG.spamNotice`).
