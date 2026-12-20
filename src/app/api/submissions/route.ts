import { NextResponse } from "next/server";
import { and, desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  paymentCampaigns,
  paymentSubmissions,
  receipts,
} from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";
import { scanPaymentProofWithGemini } from "@/lib/gemini";
import { assetUrl, uploadToR2 } from "@/lib/r2";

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
    .select({
      submission: paymentSubmissions,
      campaignTitle: paymentCampaigns.title,
      campaignAmount: paymentCampaigns.amount,
      campaignCategory: paymentCampaigns.category,
      campaignCourseCode: paymentCampaigns.courseCode,
    })
    .from(paymentSubmissions)
    .innerJoin(
      paymentCampaigns,
      eq(paymentCampaigns.id, paymentSubmissions.campaignId)
    )
    .where(eq(paymentSubmissions.departmentId, departmentId))
    .orderBy(desc(paymentSubmissions.createdAt));

  return NextResponse.json({
    submissions: rows.map((r) => ({
      ...r.submission,
      proofUrl: assetUrl(r.submission.proofObjectKey),
      campaignTitle: r.campaignTitle,
      campaignAmount: Number(r.campaignAmount),
      campaignCategory: r.campaignCategory,
      campaignCourseCode: r.campaignCourseCode,
    })),
  });
}

// Public endpoint: student submits transfer proof for faculty due, dept due, or handout
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const campaignSlug = String(formData.get("campaignSlug") || "").trim();
    const studentName = String(formData.get("studentName") || "").trim();
    const studentId = String(formData.get("studentId") || "").trim().toUpperCase();
    const studentIdType =
      String(formData.get("studentIdType") || "Matric") === "JAMB"
        ? "JAMB"
        : "Matric";
    const deptCode = String(formData.get("deptCode") || "").trim().toUpperCase();
    const level = String(formData.get("level") || "").trim();
    const email = String(formData.get("email") || "").trim() || null;
    const phone = String(formData.get("phone") || "").trim() || null;
    const file = formData.get("proof");

    if (
      !campaignSlug ||
      !studentName ||
      !studentId ||
      !level ||
      !(file instanceof File)
    ) {
      return NextResponse.json(
        {
          error:
            "Campaign, full name, matric/JAMB number, level, and payment receipt image are required.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [campaign] = await db
      .select()
      .from(paymentCampaigns)
      .where(eq(paymentCampaigns.slug, campaignSlug))
      .limit(1);

    if (!campaign || !campaign.isActive) {
      return NextResponse.json(
        { error: "This payment link is not active." },
        { status: 404 }
      );
    }

    const proofBuffer = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || "image/jpeg";
    const ext = mimeType.includes("png")
      ? "png"
      : mimeType.includes("webp")
        ? "webp"
        : mimeType.includes("pdf")
          ? "pdf"
          : "jpg";

    const proofObjectKey = `proofs/${campaign.id}/${Date.now()}-${Math.floor(
      1000 + Math.random() * 8999
    )}.${ext}`;

    await uploadToR2(proofObjectKey, proofBuffer, mimeType);

    // Scan proof with Gemini 3 Flash Preview
    const aiScan = await scanPaymentProofWithGemini(proofBuffer, mimeType, {
      title: campaign.title,
      amount: Number(campaign.amount),
      bankName: campaign.bankName,
      accountNumber: campaign.accountNumber,
      accountName: campaign.accountName,
      studentName,
    });

    const ref = aiScan.transferReference?.trim() || null;
    let duplicateFlag = false;
    if (ref) {
      const [dupSub] = await db
        .select({ id: paymentSubmissions.id })
        .from(paymentSubmissions)
        .where(
          and(
            eq(paymentSubmissions.transferReference, ref),
            or(
              eq(paymentSubmissions.status, "PENDING"),
              eq(paymentSubmissions.status, "APPROVED")
            )
          )
        )
        .limit(1);

      const [dupRcp] = await db
        .select({ code: receipts.code })
        .from(receipts)
        .where(eq(receipts.paymentReference, ref))
        .limit(1);

      duplicateFlag = Boolean(dupSub || dupRcp);
    }

    const finalVerdict = duplicateFlag ? "MISMATCH" : aiScan.aiVerdict;
    const summary = duplicateFlag
      ? `Duplicate transfer reference detected (${ref}). ${aiScan.summary}`
      : aiScan.summary;

    const [created] = await db
      .insert(paymentSubmissions)
      .values({
        campaignId: campaign.id,
        departmentId: campaign.departmentId,
        studentName,
        studentId,
        studentIdType,
        deptCode: deptCode || campaign.codePrefix,
        level,
        email,
        phone,
        paymentMethod: "bank_transfer",
        proofObjectKey,
        proofMimeType: mimeType,
        transferReference: ref,
        duplicateFlag,
        aiScan: { ...aiScan, summary, aiVerdict: finalVerdict },
        aiVerdict: finalVerdict,
        status: "PENDING",
      })
      .returning();

    return NextResponse.json(
      {
        submission: {
          id: created.id,
          status: created.status,
          aiVerdict: created.aiVerdict,
          duplicateFlag: created.duplicateFlag,
          summary,
          amountDetected: aiScan.amountDetected,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Submission failed" },
      { status: 500 }
    );
  }
}
