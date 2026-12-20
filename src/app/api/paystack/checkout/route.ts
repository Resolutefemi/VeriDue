import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { paymentCampaigns } from "@/db/schema";
import { initializePaystackTransaction } from "@/lib/paystack";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      campaignSlug?: string;
      studentName?: string;
      studentId?: string;
      studentIdType?: "Matric" | "JAMB";
      deptCode?: string;
      level?: string;
      email?: string;
      phone?: string;
    };

    const campaignSlug = (body.campaignSlug || "").trim();
    const studentName = (body.studentName || "").trim();
    const studentId = (body.studentId || "").trim().toUpperCase();
    const level = (body.level || "").trim();
    const email = (body.email || "").trim().toLowerCase();

    if (!campaignSlug || !studentName || !studentId || !level || !email) {
      return NextResponse.json(
        {
          error:
            "Full name, matric/JAMB number, level, and email are required for online checkout.",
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

    const reference = `DPT-${Date.now()}-${Math.floor(1000 + Math.random() * 8999)}`;
    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://deptage.renance.app";

    const tx = await initializePaystackTransaction({
      email,
      amountNaira: Number(campaign.amount),
      reference,
      callbackUrl: `${origin}/pay/success?reference=${encodeURIComponent(reference)}`,
      subaccountCode: campaign.paystackSubaccountCode,
      metadata: {
        app: "deptage",
        campaignId: campaign.id,
        campaignSlug: campaign.slug,
        studentName,
        studentId,
        studentIdType: body.studentIdType === "JAMB" ? "JAMB" : "Matric",
        deptCode: (body.deptCode || campaign.codePrefix).toUpperCase().trim(),
        level,
        phone: body.phone?.trim() || null,
      },
    });

    return NextResponse.json({
      authorizationUrl: tx.authorization_url,
      reference: tx.reference,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not initialize Paystack checkout",
      },
      { status: 500 }
    );
  }
}
