# deptage

Online QR-verified digital receipts for university faculty dues, departmental dues, and class-rep handout payments.

## Quick Start

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Routes

- `/` — Landing page (Inter Tight, `#efefef` paper, `#5a31b2` brand accent, `#0a0914` editorial manifesto, `#000000` footer)
- `/receipt/[code]` — Print-ready digital receipt matching the ACOMS FUTA layout with right-side QR verification panel and dynamic name/ID watermark
- `/verify/[code]` — Live online QR verification page with `Mark Cleared`, `Mark Handout Collected`, and `Void` actions + audit trail
- `/dashboard` — Multi-role workspace with **Exco Ledger** and **Class Rep Handouts** (manual cash/transfer entry + live reconciliation)
- `/pay` — Student self-service dues checkout (supports Matric No and 100L JAMB Reg No; simulated Paystack confirmation for local demos)

## Database

Production-ready multi-tenant Postgres schema with RLS is included at [`supabase/schema.sql`](supabase/schema.sql).
The current demo uses seeded localStorage persistence in `src/lib/store.ts` so every route works immediately with zero config.
