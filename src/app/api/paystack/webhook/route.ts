import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { paymentCampaigns, receiptAuditLogs, receipts } from "@/db/schema";
import { generateReceiptCode, nairaToWords } from "@/lib/format";
import { verifyPaystackSignature } from "@/lib/paystack";

interface PaystackWebhookEvent {
  event: string;
  data?: {
    reference?: string;
    amount?: number; // kobo
    customer?: { email?: string };
    metadata?: {
      app?: string;
      campaignId?: string;
      studentName?: string;
      studentId?: string;
      studentIdType?: "Matric" | "JAMB";
      deptCode?: string;
      level?: string;
      phone?: string | null;
    };
  };
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!verifyPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: PaystackWebhookEvent;
  try {
    payload = JSON.parse(rawBody) as PaystackWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (payload.event !== "charge.success") {
    return NextResponse.json({ ignored: true });
  }

  const meta = payload.data?.metadata;
  const reference = payload.data?.reference;

  // Ignore events not originating from deptage (safe if sharing a Paystack key during testing)
  if (!meta || meta.app !== "deptage" || !meta.campaignId || !reference) {
    return NextResponse.json({ ignored: true });
  }

  const db = getDb();

  // Idempotency check
  const [existing] = await db
    .select({ code: receipts.code })
    .from(receipts)
    .where(eq(receipts.paymentReference, reference))
    .limit(1);

  if (existing) {
    return NextResponse.json({ ok: true, receiptCode: existing.code });
  }

  const [campaign] = await db
    .select()
    .from(paymentCampaigns)
    .where(eq(paymentCampaigns.id, meta.campaignId))
    .limit(1);

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const amountNaira = Math.round(Number(campaign.amount));
  const code = generateReceiptCode(campaign.codePrefix);

  await db.insert(receipts).values({
    code,
    departmentId: campaign.departmentId,
    campaignId: campaign.id,
    category: campaign.category,
    badgeLabel: campaign.badgeLabel,
    session: campaign.session,
    dateIssued: new Date().toISOString().slice(0, 10),
    studentName: meta.studentName || "Student",
    studentId: (meta.studentId || "UNKNOWN").toUpperCase(),
    studentIdType: meta.studentIdType === "JAMB" ? "JAMB" : "Matric",
    deptCode: (meta.deptCode || campaign.codePrefix).toUpperCase(),
    level: meta.level || campaign.level,
    email: payload.data?.customer?.email || null,
    phone: meta.phone || null,
    amount: amountNaira,
    amountInWords: nairaToWords(amountNaira),
    purpose: campaign.courseCode
      ? `${campaign.courseCode} — ${campaign.title}`
      : campaign.title,
    paymentMethod: "online_paystack",
    paymentReference: reference,
    issuedByName: "Paystack (Awaiting Exco Confirmation)",
    signatoryLeft: campaign.signatoryName,
    signatoryLeftLabel: campaign.signatoryLabel,
    status: "PENDING",
  });

  await db.insert(receiptAuditLogs).values({
    receiptCode: code,
    action: "ISSUED",
    actorName: "Paystack Webhook",
    note: `Payment received (${reference}) — awaiting exco/class rep confirmation`,
  });

  return NextResponse.json({ ok: true, receiptCode: code });
}
