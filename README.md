# deptage — Unforgeable Digital Receipts for Universities

**Live Demo:** https://deptage.renance.app

Replace paper faculty dues, departmental dues, and course handout slips with **online QR-verified digital receipts**—built for any university, polytechnic, or college.

---

## The Problem
Across Nigerian tertiary institutions, dues and handout payments still rely on handwritten receipt booklets and bank transfer screenshots that anyone can edit in seconds. During clearance, executives waste hours verifying payments and risk duplicate or shared receipts.

## Our Solution
Instead of trying to stop someone from editing pixels on an image, **deptage makes edited images useless**:
1. **Verified online payments (Paystack + Subaccounts):** Students pay directly via bank transfer, card, or USSD. Signed HMAC-SHA512 webhooks automatically issue the verified QR receipt—zero screenshots required.
2. **Transfer proof fallback + AI pre-check:** When direct transfers are used, proofs are stored in Cloudflare R2, checked for duplicate `transfer_reference` values in Postgres, and reviewed in a one-tap queue.
3. **Unforgeable QR verification (`/verify/[code]`):** Scanning any receipt’s QR code opens a public read-only page pulling the **real** name, matric/JAMB number, amount, and status directly from Neon Postgres (private email/phone stay hidden).
4. **One-tap anti-sharing:** Signed-in excos and class reps mark receipts **`CLEARED`** or **`COLLECTED`**, logging an immutable audit trail so one receipt can never be used twice.
5. **Universal multi-tenant setup:** Supports **1,107+ tertiary institutions**, with automatic school/faculty/department logo extraction into crisp transparent PNGs (`sharp`).

---

## Tech Stack
* **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS v4, `Inter Tight`
* **Database:** Neon Serverless Postgres + Drizzle ORM
* **Payments:** Paystack Checkout, Subaccounts, and HMAC-SHA512 Webhooks
* **Storage & Media:** Cloudflare R2 (`@aws-sdk/client-s3`) + `sharp` logo extraction
* **Auth:** Email/password (`bcryptjs` + HttpOnly DB sessions) + Google Identity Services OAuth
* **QR:** `qrcode` generation + native browser `BarcodeDetector` camera scanner
* **Hosting:** Vercel (`deptage.renance.app`)

---

## Key Routes
| Route | Description |
| :--- | :--- |
| `/` | Editorial landing page |
| `/auth` & `/auth/reset` | Simplified signup, Google Sign-In, and password reset |
| `/dashboard` | Slide-over menu (`deptage` logo), Review Queue, Dues & Handouts, Issued Receipts, Logos & Branding, Quick Tour, and **Student Wallet** switcher |
| `/c/[slug]` | Public payment page (Paystack instant checkout + transfer proof upload) |
| `/receipt/[code]` | Print-ready receipt with twin crests, diagonal watermark, dual signatures, and QR panel |
| `/verify/[code]` | Public online QR verifier + camera scanner + exco clearance actions |

---

## Local Development
```bash
pnpm install
pnpm dev
```

Required environment variables (`.env.local`):
```env
DATABASE_URL=
R2_BUCKET=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_PREFIX=deptage/
PAYSTACK_SECRET_KEY=
GOOGLE_CLIENT_ID=
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
RESEND_API_KEY=
RESEND_FROM=
GEMINI_API_KEYS=
GEMINI_MODEL=gemini-3-flash-preview
```

Push the database schema:
```bash
npx drizzle-kit push
```
