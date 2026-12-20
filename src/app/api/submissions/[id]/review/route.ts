import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  paymentCampaigns,
  paymentSubmissions,
  receiptAuditLogs,
  receipts,
} from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";
import { generateReceiptCode, nairaToWords } from "@/lib/format";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json()) as {
    decision?: "APPROVE" | "REJECT";
    note?: string;
  };

  if (body.decision !== "APPROVE" && body.decision !== "REJECT") {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }

  const db = getDb();
  const [sub] = await db
    .select()
    .from(paymentSubmissions)
    .where(eq(paymentSubmissions.id, id))
    .limit(1);

  if (!sub) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const membership = await getUserMembership(user.id, sub.departmentId);
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (sub.status !== "PENDING") {
    return NextResponse.json(
      { error: `Submission already ${sub.status.toLowerCase()}.` },
      { status: 409 }
    );
  }

  const now = new Date();

  if (body.decision === "REJECT") {
    await db
      .update(paymentSubmissions)
      .set({
        status: "REJECTED",
        reviewNote: body.note?.trim() || "Payment proof rejected.",
        reviewedByUserId: user.id,
        reviewedAt: now,
      })
      .where(eq(paymentSubmissions.id, sub.id));

    return NextResponse.json({ status: "REJECTED" });
  }

  const [campaign] = await db
    .select()
    .from(paymentCampaigns)
    .where(eq(paymentCampaigns.id, sub.campaignId))
    .limit(1);

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const code = generateReceiptCode(campaign.codePrefix);
  const amount = Math.round(Number(campaign.amount));

  await db.insert(receipts).values({
    code,
    departmentId: campaign.departmentId,
    campaignId: campaign.id,
    submissionId: sub.id,
    category: campaign.category,
    badgeLabel: campaign.badgeLabel,
    session: campaign.session,
    dateIssued: now.toISOString().slice(0, 10),
    studentName: sub.studentName,
    studentId: sub.studentId,
    studentIdType: sub.studentIdType,
    deptCode: sub.deptCode,
    level: sub.level,
    email: sub.email,
    phone: sub.phone,
    amount,
    amountInWords: nairaToWords(amount),
    purpose: campaign.courseCode
      ? `${campaign.courseCode} — ${campaign.title}`
      : campaign.title,
    paymentMethod: sub.paymentMethod,
    paymentReference: sub.transferReference,
    issuedByName: user.fullName,
    issuedByUserId: user.id,
    signatoryLeft: campaign.signatoryName,
    signatoryLeftLabel: campaign.signatoryLabel,
    status: "VERIFIED",
  });

  await db.insert(receiptAuditLogs).values({
    receiptCode: code,
    action: "ISSUED",
    actorName: user.fullName,
    actorUserId: user.id,
    note:
      body.note?.trim() ||
      `Approved transfer proof (AI verdict: ${sub.aiVerdict}${
        sub.transferReference ? `, ref: ${sub.transferReference}` : ""
      })`,
  });

  await db
    .update(paymentSubmissions)
    .set({
      status: "APPROVED",
      reviewNote: body.note?.trim() || `Approved & issued ${code}`,
      reviewedByUserId: user.id,
      reviewedAt: now,
    })
    .where(eq(paymentSubmissions.id, sub.id));

  return NextResponse.json({ status: "APPROVED", receiptCode: code });
}
