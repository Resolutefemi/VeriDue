import { NextResponse } from "next/server";
import { desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  paymentCampaigns,
  paymentSubmissions,
  receipts,
  users,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const [dbUser] = await db
    .select({
      defaultRole: users.defaultRole,
      studentId: users.studentId,
      studentIdType: users.studentIdType,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const sid = dbUser?.studentId?.trim().toUpperCase() || null;

  const receiptRows = await db
    .select()
    .from(receipts)
    .where(
      sid
        ? or(eq(receipts.email, user.email), eq(receipts.studentId, sid))
        : eq(receipts.email, user.email)
    )
    .orderBy(desc(receipts.createdAt));

  const submissionRows = await db
    .select({
      id: paymentSubmissions.id,
      status: paymentSubmissions.status,
      aiVerdict: paymentSubmissions.aiVerdict,
      duplicateFlag: paymentSubmissions.duplicateFlag,
      studentId: paymentSubmissions.studentId,
      reviewNote: paymentSubmissions.reviewNote,
      createdAt: paymentSubmissions.createdAt,
      campaignTitle: paymentCampaigns.title,
      campaignAmount: paymentCampaigns.amount,
      campaignCourseCode: paymentCampaigns.courseCode,
      campaignSlug: paymentCampaigns.slug,
    })
    .from(paymentSubmissions)
    .innerJoin(
      paymentCampaigns,
      eq(paymentCampaigns.id, paymentSubmissions.campaignId)
    )
    .where(
      sid
        ? or(
            eq(paymentSubmissions.email, user.email),
            eq(paymentSubmissions.studentId, sid)
          )
        : eq(paymentSubmissions.email, user.email)
    )
    .orderBy(desc(paymentSubmissions.createdAt));

  return NextResponse.json({
    studentId: dbUser?.studentId || "",
    studentIdType: dbUser?.studentIdType || "Matric",
    receipts: receiptRows,
    submissions: submissionRows.map((s) => ({
      ...s,
      campaignAmount: Number(s.campaignAmount),
    })),
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json()) as {
    studentId?: string;
    studentIdType?: "Matric" | "JAMB";
    role?: "student" | "class_rep" | "exco" | "admin";
  };

  const studentId = (body.studentId || "").trim().toUpperCase();
  const studentIdType = body.studentIdType === "JAMB" ? "JAMB" : "Matric";

  const db = getDb();
  await db
    .update(users)
    .set({
      studentId: studentId || null,
      studentIdType,
      ...(body.role ? { defaultRole: body.role } : {}),
    })
    .where(eq(users.id, user.id));

  return NextResponse.json({ ok: true, studentId, studentIdType });
}
