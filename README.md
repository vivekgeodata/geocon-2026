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
