# VeriDue — Prompts Used

> **How we started:** We began with a rough, vague idea in our own words and gave it to **Gemini** to refine into a clear product plan and step-by-step build prompts. From there, we iterated prompt by prompt until the full app was live at [veridue.renance.app](https://veridue.renance.app).

---

## Initial Vague Prompt (Given to Gemini to Refine)

> We want to replace paper departmental and faculty due receipts in universities with a digital platform that students can’t easily edit or forge. Maybe we can hide tiny text in the receipt telling AI not to edit the name? Also we want class reps to be able to manage handout payments too, and any department or school should be able to use it. Help us refine this idea and suggest how to actually make the receipts unforgeable.

---

## Refined Build Prompts

### 1. Landing Page & Design System
We want to build a new Next.js 15 (App Router) + Tailwind CSS v4 app for **VeriDue**, an online QR-verified digital receipt platform for university faculty dues, departmental dues, and class-rep handouts. Match a clean editorial layout using `Inter Tight` typography, light paper background `#efefef`, near-black ink `#0b0b0b`, muted gray `#858585`, brand purple `#5a31b2` (hover `#4f2aa1`), a dark `#0a0914` manifesto section, a pure black footer `#000000`, and soft pastel card accents (`#ffe385`, `#f2a4ec`, `#a5ccff`, `#b0e878`).

Include a fixed navbar with a scroll progress bar and pill CTA, a bold hero (`"Receipts that hold up."`) with 4 tilted browser preview cards, a dark editorial section explaining why database verification beats screenshots, a rounded-top light sheet with a marquee and 3 sticky stacked feature cards (**Dues Receipts**, **Live QR Verify**, **Handout Ledger**), a 3-column bento grid (**100L JAMB Ready**, **Audit Log**, **Multi-Dept**), 4 flippable 3D playing cards, a quote card with stats, a sticky FAQ accordion with a rotated yellow sticker badge, and a black CTA footer with a newsletter pill and oversized lowercase `veridue` wordmark. Keep all copy completely universal—no hardcoded school or student names.

### 2. Database, Simple Auth & Universal Institution Picker
Let’s drop all mock data and connect **VeriDue** to **Neon Postgres** using `@neondatabase/serverless` and `drizzle-orm`. Set up tables for `users`, `auth_sessions`, `password_reset_tokens`, `schools`, `faculties`, `departments`, `memberships`, `class_rosters`, `payment_campaigns`, `payment_submissions`, `receipts`, and `receipt_audit_logs`.

Keep sign-up really simple: only **Full Name**, **Role** (`Student`, `Class Representative`, `Department / Faculty Exco`, `Admin / Financial Secretary`), **Email**, and **Password**—plus a **Continue with Google** button using Google Identity Services (no role required during Google sign-up). Move the **School → Faculty → Department** setup inside `/dashboard` after login, using a fast searchable picker with 1,100+ tertiary institutions. Sync the user’s selected role into the setup form automatically.

### 3. Cloudflare R2 Storage & Automatic Logo Extraction
Set up **Cloudflare R2** (`@aws-sdk/client-s3`) under an isolated prefix, with a clean `/api/assets/[...key]` route to serve uploaded files. Build an upload endpoint using `sharp` so when any school, faculty, or department uploads its crest, we automatically orient it, trim excess whitespace, remove plain white backgrounds into a crisp transparent PNG, resize to `512×512`, save it to R2, and display it on every receipt.

### 4. Unified Payment Links (Dues & Handouts) + Verified Checkout
Make **Faculty Dues**, **Departmental Dues**, and **Class Rep Handouts** all work the same way: an admin, exco, or class rep creates a payment link (`/c/[slug]`) with the title, optional course code, amount (`₦`), level, and destination bank account details.

Students open `/c/[slug]` without needing an account, fill in their Name, Matric No (or **JAMB Reg No** for 100-level freshers), Level, and pay directly online with **Paystack**—so their verified QR receipt is issued automatically with no screenshot uploads or manual receipt-scanning needed. Enforce a **duplicate transfer reference check** in Postgres so the same payment reference can never be reused, and keep a simple manual cash receipt form for in-person handout payments collected by class reps.

### 5. Classic Receipt Design, Public QR Verifier & Camera Scanner
Design the print-ready digital receipt at `/receipt/[code]` to feel familiar to Nigerian university students: twin circular crests (real uploaded logos with clean SVG fallbacks), bold institution header, dark navy pill badge, Session, Date, Name, Matric/JAMB No, Dept/Level, amount in words plus `₦` figure, purpose, dual signatures, a faint diagonal repeating watermark (`STUDENT NAME • RECEIPT CODE •`), and a right-side dashed verification rail with a real scannable QR code pointing to `/verify/[code]`.

Make `/verify/[code]` **publicly viewable without login** so anyone scanning the QR code sees the real database record right away (keeping private phone numbers and emails hidden). When signed in as an exco or class rep, show **Mark Cleared**, **Mark Handout Collected**, and **Void receipt** buttons with an immutable audit trail so one real receipt can never be shared twice. Add a manual code search bar (starting blank on `/verify/lookup`) and a live camera QR scanner using the browser’s `BarcodeDetector` API.

### 6. Mobile-First Menu, Guided Admin Tour & Student Wallet
Clean up the mobile experience on `/dashboard`:
* Turn the **`VeriDue` logo** at the top-left (with a subtle menu icon) into the button that opens a slide-over menu drawer holding **Review Queue** (default view), **Dues & Handouts**, **Issued Receipts**, **Logos & Branding**, **Student Wallet**, **Quick tour**, and **Log out**.
* Change the top-right purple pill inside `/dashboard` to **`Verify`** (with a QR icon) linking to `/verify/lookup`.
* Add a 5-step guided onboarding tour with **Skip** and **Next** buttons for new admins, replayable from the menu drawer.
* Give users with the **`Student`** role their own **Student Receipt Wallet** to link a Matric/JAMB number, verify codes, and track all their submitted proofs and issued receipts.
* Render `Issued Receipts` as stacked cards on mobile, add persistent labels with a fixed `₦` prefix, show confirmation toasts on actions, and avoid exposing internal tool/model names in user-facing copy.

### 7. Paystack Subaccounts (Auto-Split) & Webhooks
Instead of relying on screenshots or AI as final proof, integrate **Paystack** with **Subaccounts** so departments and class reps receive payouts directly to their own bank accounts without us holding funds or managing manual withdrawals. Add a **Pay instantly with Paystack** button on `/c/[slug]`, build `/api/paystack/checkout` and `/api/paystack/webhook` with HMAC-SHA512 signature verification and idempotency so successful payments automatically issue a verified QR receipt, and keep the proof-upload flow as a fallback. Create a separate **`deptage` / `VeriDue`** business in Paystack so its webhooks stay completely isolated from any other project.

### 8. Brevo Email, Rebrand, Domain Switch & Production Deploy
Use **Antigravity’s inbuilt browser** to finish setting up our fresh **Brevo** Free-plan account (`veridue-prod` API key), configure our **Paystack** business and subaccounts, update **Google Cloud Console** Authorized JavaScript origins, and update **Cloudflare DNS** (`veridue.renance.app`, `DNS only`). Wire **Brevo transactional email** into `/api/auth/forgot` so password reset emails send reliably (with `/auth/reset` handling token validation). Rebrand the UI, metadata, onboarding tour, and docs to **`VeriDue`**, then use the **Vercel CLI** to link the project, sync all environment variables as secrets, attach `veridue.renance.app`, and deploy to production. Run a full live QA pass and clean up the QA test rows from Neon.

### 9. Security Check, Public Repo & README
Before making the repository public, scan the entire git history to confirm zero `.env` files, API keys, database URLs, or secrets were ever committed. Flip the repo to **public**, rename it to **`VeriDue`**, add a clean description and live homepage link (`https://veridue.renance.app`), and rewrite `README.md` in a natural, human voice explaining the problem, solution, tech stack, and local setup.
