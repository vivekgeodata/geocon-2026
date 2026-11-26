# GEOCON-2026 — Golden Jubilee Conference on Geosciences

Official web portal for **GEOCON-2026** (*"50 Years of Marine Geology at CUSAT: Advancing Earth, Ocean and Climate Sciences"*), jointly organised by the **Department of Marine Geology and Geophysics, School of Marine Sciences | CUSAT-NCPOR Centre for Polar Sciences, Cochin University of Science and Technology (CUSAT) & National Centre for Polar and Ocean Research (NCPOR), Kochi, Keralam – 682016**.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database**: Prisma ORM (SQLite configured for local dev; PostgreSQL ready for production)
- **Authentication**: Custom Email + Password (`bcryptjs`), 6-digit hashed OTP verification, Forgot Password OTP, secure HTTP-only JWT cookie (`jose`), Edge middleware RBAC
- **Email**: Nodemailer with Gmail SMTP App Password (falls back to server console logging on `localhost` when `SMTP_USER` / `SMTP_PASS` are unset)
- **Payment Verification**: QR code display (admin-replaceable in `/admin/settings`) + unique Transaction/UTR ID, payment date, and category-derived fee verification (no screenshot upload)
- **Exports & Documents**: Server-side Confirmation PDF & Book of Abstracts PDF (`pdf-lib`), Excel `.xlsx` (`exceljs`), and UTF-8 CSV

---

## Replacing Institutional Logo Placeholders & Payment QR

- **Institutional Logos**: Clean placeholder slots are located in `public/images/logos/`:
  - `cusat-slot.svg`
  - `sms-slot.svg`
  - `cusat-ncpor-slot.svg`
  - `ncpor-slot.svg`
- **Payment QR**: Default placeholder lives at `public/payment-qr.png`. Organisers can upload and replace the QR code live anytime from `/admin/settings` (saved to `public/qr/`).

---

## Local Setup & Run Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Update `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and Gmail SMTP credentials (`SMTP_USER`, `SMTP_PASS`).

3. **Generate Prisma client, run migrations, and seed Admin + Settings**:
   ```bash
   npm run db:generate
   npx prisma migrate deploy
   npm run db:seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

5. **Production build check**:
   ```bash
   npm run build
   npm run start
   ```

---

## Deploying to Production (PostgreSQL + VPS or Vercel)

1. Open `prisma/schema.prisma` and change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` in your production environment to your PostgreSQL connection string.
3. Run:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
4. Deploy with `pm2` + Nginx on a VPS or connect your repository to Vercel.

---

## End-to-End Test Checklist

1. **Submit abstract only (no email):** Register & verify OTP, submit an abstract on `/dashboard` -> progress moves to **40% (`Payment Pending`)**, **no** `"Submission Received"` email is sent yet.
2. **Submit payment (one email arrives):** Enter a valid 8–30 alphanumeric Transaction ID and non-future Payment Date (Amount is pre-filled read-only) -> progress animates to **80% (`Under Review`)** and **one** `"GEOCON-2026: Submission Received – Registration ID ..."` email arrives.
3. **Edit abstract (no duplicate email):** Update the abstract text -> `receivedEmailSentAt` prevents a second email from being sent.
4. **Duplicate Transaction ID (blocked):** Submit the same Transaction ID from a second user account -> rejected with `"This transaction ID has already been used. Please check and re-enter."`.
5. **Admin approves:** Log in at `/admin/login`, inspect the registration, click **Copy Transaction ID**, verify Fee Due vs Amount Paid, and click **Approve Registration** -> decision email is sent, and the participant dashboard animates to **100%**, triggers the confetti burst, shows the **`APPROVED`** badge, and enables Confirmation PDF download.
