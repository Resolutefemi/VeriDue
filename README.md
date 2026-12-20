# VeriDue

**Live:** [veridue.renance.app](https://veridue.renance.app)

If you’ve ever gone through faculty or departmental clearance at a Nigerian university, you already know how stressful paper receipts are. You pay your dues, get a tiny slip with handwritten ink, and spend the next semester hoping it doesn’t tear, fade, or disappear before clearance week. On top of that, bank transfer screenshots are ridiculously easy to edit in Canva or Photoshop—meaning excos and class reps spend hours chasing fake alerts and double-used receipts.

I built **VeriDue** to fix that.

Instead of trying to stop someone from editing an image, VeriDue makes edited images useless. Every receipt gets a unique **QR code** tied directly to the live database. When an executive or class rep scans it, their phone pulls the real name, matric/JAMB number, amount paid, and clearance status—not whatever is typed on the screenshot.

---

## What it does

* **Works for any school, faculty, or department** — Pick from **1,100+ tertiary institutions**, upload your school/faculty/department crests (auto-trimmed into clean transparent PNGs), and set up your own isolated workspace.
* **Instant online payments or proof review** — Students pay directly via **Paystack** (card, bank transfer, or USSD) using subaccounts so money settles straight to the department. For direct transfers, students upload their proof, which is checked for duplicate references and queued for one-tap approval.
* **Real receipts, minus the paper** — Print-ready digital receipts keep the classic university look: twin crests, navy badge, diagonal repeating watermark with the payer’s name & ID, dual signatures, and a crisp QR code.
* **Stop receipt sharing** — Anyone can scan a receipt publicly to verify it (private email and phone stay hidden). Signed-in excos and class reps can tap **Mark Cleared** or **Mark Handout Collected** once, leaving an audit trail so one receipt can’t be used twice.
* **Built for students too** — Freshers without matric numbers can use their **JAMB Reg No**, and every student gets a simple **Student Wallet** to keep all their verified receipts in one place.

---

## How it’s built

* **Web App:** Next.js 15 (App Router), React 19, Tailwind CSS v4
* **Database:** Neon Serverless Postgres + Drizzle ORM
* **Payments:** Paystack Checkout, Subaccounts & HMAC-SHA512 Webhooks
* **Uploads & Logo Processing:** Cloudflare R2 + `sharp`
* **Auth & Email:** Email/password + Google OAuth, Brevo transactional email
* **QR Verification:** `qrcode` generation + native browser camera scanning (`BarcodeDetector`)
* **Hosting:** Vercel (`veridue.renance.app`)

---

## Running it locally

```bash
git clone https://github.com/Resolutefemi/VeriDue.git
cd VeriDue
pnpm install
```

Add your keys to `.env.local`:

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
BREVO_API_KEY=
BREVO_FROM_EMAIL=
GEMINI_API_KEYS=
GEMINI_MODEL=gemini-3-flash-preview
```

Push the schema and start the dev server:

```bash
npx drizzle-kit push
pnpm dev
```

Open `http://localhost:3000`.
