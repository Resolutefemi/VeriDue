# deptage — Google Builders Jam 2026 Submission

**Live Demo:** https://deptage.renance.app  
**Stack:** Next.js 15 (App Router) · Tailwind CSS v4 · Neon Postgres · Drizzle ORM · Cloudflare R2 · Google OAuth · Gemini (`gemini-3-flash-preview`) · `sharp` · Vercel

---

## 1. The Problem We’re Solving

Across Nigerian tertiary institutions, faculty dues, departmental dues, and course handout payments still rely heavily on **paper receipt booklets** and **easily edited bank transfer screenshots**.

* During clearance, executives waste hours squinting at handwritten slips, checking duplicate transfers, or dealing with forged images where a student edits their name onto a friend’s receipt.
* Course handout collections run by class reps lack clear reconciliation—there is no single record of who paid, who already picked up a physical copy, or how much was collected in cash vs. bank transfer.

**deptage** replaces paper slips with **online QR-verified digital receipts**. Instead of trying to stop someone from editing pixels on an image, scanning the QR code pulls the **authoritative live record** straight from the database—making edited screenshots useless.

---

## 2. Target Users

* **Faculty & Departmental Executives (Admins / Financial Secretaries):** Create dues payment links, upload school/faculty/department crests, review transfer proofs, issue QR receipts, and mark students `CLEARED` during clearance.
* **Class Representatives:** Create course handout listings, review transfer screenshots, manually log cash payments, track physical handout pickups, and reconcile totals.
* **University, Polytechnic & College Students (including 100L Freshers):** Submit dues and handout payment proofs using their **Matric No** or **100L JAMB Reg No**, download printable receipts, and keep all their verified receipts in one personal wallet.

---

## 3. Reproducible Prompts Used to Build `deptage`

### Prompt 1 — Landing Page & Design System
> Build a new Next.js 15 (App Router) + Tailwind CSS v4 project named `deptage` for an online QR-verified university receipt platform covering faculty dues, departmental dues, and class-rep handouts. Match a bold editorial design system with `Inter Tight` typography, paper surface `#efefef`, ink `#0b0b0b`, muted `#858585`, brand purple `#5a31b2` (hover `#4f2aa1`), dark editorial background `#0a0914`, pure black footer `#000000`, and pastel accent cards (`#ffe385`, `#f2a4ec`, `#a5ccff`, `#b0e878`). Include:
> 1. Fixed `h-16` navbar with scroll progress bar, `deptage` logo, centered links (`Home`, `Features`, `Verify`), and purple pill CTA (`Dashboard →`).
> 2. Hero section with display headline `"Receipts that hold up."`, pill badge, two CTAs, and 4 tilted browser mockup cards.
> 3. Dark `#0a0914` editorial manifesto and beliefs section with `1px` dividers and stats (`1 sec`, `100%`).
> 4. Rounded-top `#efefef` sheet with an infinite marquee (`FACULTIES`, `DEPARTMENTS`, `STUDENT UNIONS`, `CLASS REPS`, etc.) and 3 sticky stacked feature cards (**Dues Receipts**, **Live QR Verify**, **Handout Ledger**).
> 5. 3-column bento grid (**100L JAMB Ready**, **Audit Log**, **Multi-Dept**).
> 6. 4 flippable 3D playing cards explaining how `deptage` works.
> 7. Testimonial quote card + 2-column stats.
> 8. Sticky split FAQ accordion with rotated butter-yellow sticker badge.
> 9. Black CTA footer with newsletter pill, 4-column link grid, and oversized lowercase `deptage` wordmark.
> Keep all copy 100% universal for any school, faculty, or department—do not hardcode any specific university or student names.

### Prompt 2 — Neon Postgres Schema, Simplified Auth & Universal Institution Setup
> Wire `deptage` to **Neon Postgres** using `@neondatabase/serverless` and `drizzle-orm` (zero mock data). Create tables for `users`, `auth_sessions`, `password_reset_tokens`, `schools`, `faculties`, `departments`, `memberships`, `class_rosters`, `payment_campaigns`, `payment_submissions`, `receipts`, and `receipt_audit_logs`.
> - Use HttpOnly DB-backed session cookies + `bcryptjs` password hashing.
> - Keep `/auth` registration minimal: **Full Name**, **Role** (`Student`, `Class Representative`, `Department / Faculty Exco`, `Admin / Financial Secretary`), **Email**, and **Password**—plus a **Google Identity Services** button backed by `POST /api/auth/google` (no role required during Google sign-up).
> - Move **School → Faculty → Department** workspace creation inside `/dashboard` after login, using a searchable combobox over 1,100+ tertiary institutions (`src/data/institutions.json`). Include a `Your Role` selector on setup synced from the user’s `defaultRole`.

### Prompt 3 — Cloudflare R2 Storage & Automatic Logo Extraction
> Add a **Cloudflare R2** helper (`@aws-sdk/client-s3`) under an isolated `deptage/` prefix, plus a proxy route `GET /api/assets/[...key]` so uploaded files load cleanly. Build `POST /api/logos/process` using `sharp` so admins can upload school, faculty, and department crests that are auto-oriented, trimmed of excess whitespace, white-background extracted into transparent PNGs, normalized to `512×512`, uploaded to R2, and saved to the matching `schools`, `faculties`, or `departments` row.

### Prompt 4 — Unified Dues & Handouts Proof Upload + Gemini Verification
> Handle **Faculty Dues**, **Departmental Dues**, and **Class Rep Handouts** with one unified flow:
> - Admins/excos/class reps create a `payment_campaign` with title, optional course code, amount (`₦`), level, and destination bank account details, generating a public submission link `/c/[slug]`.
> - Students open `/c/[slug]` (no login needed), copy the account number, fill in their Name, Matric No (or 100L JAMB Reg No), Level, optional contact info, and upload their transfer receipt screenshot to Cloudflare R2.
> - Automatically scan the uploaded image using **Gemini (`gemini-3-flash-preview`)** against the expected amount, bank, account number, account name, and student name, returning strict JSON (`amountDetected`, `senderName`, `recipientName`, `recipientAccount`, `transferReference`, `aiVerdict`: `LIKELY_VALID` | `NEEDS_REVIEW` | `MISMATCH`, `confidence`, `summary`).
> - Check Postgres for duplicate `transfer_reference` values and flag them immediately as `MISMATCH` / `DUPLICATE REF`.
> - In the dashboard **Review Queue**, show the uploaded proof beside Gemini’s verdict with one-tap **Approve & Issue QR Receipt** and **Reject** buttons. Also allow manual cash receipt entry in **Issued Receipts**.

### Prompt 5 — Digital Receipt Card, Public QR Verifier & Camera Scanner
> Build the print-ready digital receipt at `/receipt/[code]` featuring twin circular crests (real R2 logos with SVG fallbacks), bold institutional header, navy pill badge (`FACULTY DUE RECEIPT` / `DEPARTMENTAL DUE RECEIPT` / `HANDOUT RECEIPT`), Session, Date, Name, Matric/JAMB No, Dept/Level, amount in words + `₦` figure, purpose, dual signatures, a faint diagonal repeating watermark (`STUDENT NAME • CODE •`), and a right-side dashed verification rail with a real scannable QR code pointing to `/verify/[code]`.
> On `/verify/[code]`, make it **publicly readable without login** (hiding private email/phone from strangers). When signed in as a department member, unlock **Mark Cleared**, **Mark Handout Collected**, and **Void receipt** actions plus the immutable audit trail. Add a manual code search bar and a native browser `BarcodeDetector` camera QR scanner button.

### Prompt 6 — Mobile-First Drawer, Student Wallet, Forgot Password & Admin Tour
> Polish the signed-in dashboard for mobile:
> - Replace the generic navbar and clipped horizontal tabs inside `/dashboard` with a clean top bar where clicking the **`deptage` logo** (with a subtle menu icon) opens a **slide-over drawer** containing **Review Queue** (default view), **Dues & Handouts**, **Issued Receipts**, **Logos & Branding**, **Quick tour**, and **Log out**.
> - Change the top-right purple button inside `/dashboard` to **`Verify`** (with a QR icon) linking to `/verify/lookup`.
> - Add a 5-step guided onboarding tour (`AdminTour`) with **`Skip`** and **`Next`** buttons for new admins, replayable from the drawer.
> - Build a dedicated **Student Receipt Wallet** (`StudentPortal`) for users with role `Student` to link their Matric/JAMB number, verify codes, and view all their issued receipts and submitted proofs.
> - Render `Issued Receipts` as stacked cards on mobile (`< 768px`), add persistent labels with a fixed `₦` prefix, add confirmation toasts, and add a `/auth/reset` forgot-password flow.

### Prompt 7 — Deployment & Live QA
> Deploy `deptage` to **Vercel** production with all secrets stored as environment variables (`DATABASE_URL`, `R2_*`, `GEMINI_MODEL`, `GEMINI_API_KEYS`, `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`), attach custom subdomain `deptage.renance.app` via a DNS-only CNAME in Cloudflare, and add `https://deptage.renance.app` to Google Cloud Console’s Authorized JavaScript origins. Run an end-to-end live QA check across registration, workspace setup, campaign creation, cash receipt issuance, QR receipt view, `Mark Cleared` verification, public proof upload page, and mobile layout, then delete the QA test rows from Neon.

---

## 4. 60–90 Second Demo Video Script

| Time | On Screen | What to Say |
| :--- | :--- | :--- |
| **0:00 – 0:12** | Landing page (`https://deptage.renance.app`), scroll smoothly through hero & stacked cards. | “Every semester, university students rely on paper due receipts and easily edited bank transfer screenshots. **deptage** replaces them with unforgeable, QR-verified digital receipts built for any school, faculty, or department.” |
| **0:12 – 0:25** | Open `/auth` → show **Continue with Google** & minimal Register form → enter `/dashboard` (briefly show the **1,107-institution picker** or slide-over menu drawer). | “Admins, excos, and class reps sign in with Google or email, pick their institution from over 1,100 tertiary schools, and upload their crests—which are automatically trimmed into crisp transparent logos.” |
| **0:25 – 0:42** | Open menu (`deptage` logo) → **Dues & Handouts** → create or copy a `/c/...` link → open `/c/...` on screen showing bank account & receipt upload. | “Whether it’s faculty dues, departmental dues, or a class-rep handout, you create one payment link with your bank details. Students enter their Matric or 100L JAMB number and upload their transfer screenshot.” |
| **0:42 – 0:58** | Show **Review Queue** → tap **Approve & Issue QR Receipt** → open `/receipt/[code]`. | “Every uploaded proof is automatically pre-checked with **Gemini** for amount, recipient, and duplicate references. One tap approves it and generates a print-ready receipt with twin crests, diagonal watermark, and a live QR code.” |
| **0:58 – 1:18** | Tap **Verify** (top-right pill) → open `/verify/[code]` → show live status & tap **Mark Cleared**. | “During clearance, anyone can scan the QR code to pull the real database record—edited screenshots fail immediately. Signed-in excos tap **Mark Cleared** so one receipt can never be shared twice. And students get their own Receipt Wallet to keep every receipt in one place.” |
| **1:18 – 1:25** | End on landing page or receipt view. | “That’s **deptage**—live now at `deptage.renance.app`. Thank you!” |
