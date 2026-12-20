import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { paymentCampaigns, receiptAuditLogs, receipts } from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";
import { generateReceiptCode, nairaToWords } from "@/lib/format";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const departmentId = searchParams.get("departmentId") || "";
  if (!departmentId) {
    return NextResponse.json({ error: "departmentId required" }, { status: 400 });
  }

  const membership = await getUserMembership(user.id, departmentId);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const rows = await db
    .select()
    .from(receipts)
    .where(eq(receipts.departmentId, departmentId))
    .orderBy(desc(receipts.createdAt));

  return NextResponse.json({ receipts: rows });
}

// Manual cash or direct verified entry by signed-in exco or class rep
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as {
      campaignId?: string;
      studentName?: string;
      studentId?: string;
      studentIdType?: "Matric" | "JAMB";
      deptCode?: string;
      level?: string;
      email?: string;
      phone?: string;
      paymentMethod?: "cash" | "bank_transfer";
      paymentReference?: string;
    };

    const campaignId = body.campaignId || "";
    const studentName = (body.studentName || "").trim();
    const studentId = (body.studentId || "").trim().toUpperCase();
    const level = (body.level || "").trim();

    if (!campaignId || !studentName || !studentId || !level) {
      return NextResponse.json(
        { error: "Campaign, name, matric/JAMB number, and level are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [campaign] = await db
      .select()
      .from(paymentCampaigns)
      .where(eq(paymentCampaigns.id, campaignId))
      .limit(1);

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const membership = await getUserMembership(user.id, campaign.departmentId);
    if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const code = generateReceiptCode(campaign.codePrefix);
    const amount = Math.round(Number(campaign.amount));
    const method =
      body.paymentMethod === "bank_transfer" ? "bank_transfer" : "cash";

    const [created] = await db
      .insert(receipts)
      .values({
        code,
        departmentId: campaign.departmentId,
        campaignId: campaign.id,
        category: campaign.category,
        badgeLabel: campaign.badgeLabel,
        session: campaign.session,
        dateIssued: new Date().toISOString().slice(0, 10),
        studentName,
        studentId,
        studentIdType: body.studentIdType === "JAMB" ? "JAMB" : "Matric",
        deptCode: (body.deptCode || campaign.codePrefix).toUpperCase().trim(),
        level,
        email: body.email?.trim() || null,
        phone: body.phone?.trim() || null,
        amount,
        amountInWords: nairaToWords(amount),
        purpose: campaign.courseCode
          ? `${campaign.courseCode} — ${campaign.title}`
          : campaign.title,
        paymentMethod: method,
        paymentReference: body.paymentReference?.trim() || null,
        issuedByName: user.fullName,
        issuedByUserId: user.id,
        signatoryLeft: campaign.signatoryName,
        signatoryLeftLabel: campaign.signatoryLabel,
        status: "VERIFIED",
      })
      .returning();

    await db.insert(receiptAuditLogs).values({
      receiptCode: code,
      action: "ISSUED",
      actorName: user.fullName,
      actorUserId: user.id,
      note: `Manual ${method === "cash" ? "cash" : "bank transfer"} entry`,
    });

    return NextResponse.json({ receipt: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to issue receipt" },
      { status: 500 }
    );
  }
}
