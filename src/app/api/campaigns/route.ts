import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { departments, paymentCampaigns } from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42);
}

const CATEGORY_META: Record<
  string,
  { badgeLabel: string; signatoryLabel: string; defaultPrefix: string }
> = {
  faculty_due: {
    badgeLabel: "FACULTY DUE RECEIPT",
    signatoryLabel: "Financial Secretary",
    defaultPrefix: "FAC",
  },
  departmental_due: {
    badgeLabel: "DEPARTMENTAL DUE RECEIPT",
    signatoryLabel: "Financial Secretary",
    defaultPrefix: "DPT",
  },
  handout: {
    badgeLabel: "HANDOUT RECEIPT",
    signatoryLabel: "Class Representative",
    defaultPrefix: "HO",
  },
};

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
    .from(paymentCampaigns)
    .where(eq(paymentCampaigns.departmentId, departmentId))
    .orderBy(desc(paymentCampaigns.createdAt));

  return NextResponse.json({ campaigns: rows });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as {
      departmentId?: string;
      category?: "faculty_due" | "departmental_due" | "handout";
      courseCode?: string;
      title?: string;
      description?: string;
      amount?: number;
      session?: string;
      level?: string;
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
      signatoryName?: string;
      codePrefix?: string;
    };

    const departmentId = body.departmentId || "";
    const category = body.category || "handout";
    const meta = CATEGORY_META[category];
    if (!departmentId || !meta) {
      return NextResponse.json(
        { error: "Invalid department or category." },
        { status: 400 }
      );
    }

    const membership = await getUserMembership(user.id, departmentId);
    if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const title = (body.title || "").trim();
    const amount = Math.round(Number(body.amount || 0));
    const bankName = (body.bankName || "").trim();
    const accountNumber = (body.accountNumber || "").trim();
    const accountName = (body.accountName || "").trim();

    if (!title || amount <= 0 || !bankName || !accountNumber || !accountName) {
      return NextResponse.json(
        {
          error:
            "Title, positive amount, bank name, account number, and account name are required.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [dept] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);

    if (!dept) {
      return NextResponse.json({ error: "Department not found" }, { status: 404 });
    }

    const slug = `${slugify(
      `${dept.shortName}-${body.courseCode || category}-${title}`
    )}-${Math.floor(100 + Math.random() * 899)}`;

    const [created] = await db
      .insert(paymentCampaigns)
      .values({
        slug,
        departmentId,
        category,
        badgeLabel: meta.badgeLabel,
        codePrefix: (body.codePrefix || dept.shortName || meta.defaultPrefix)
          .toUpperCase()
          .slice(0, 6),
        courseCode: body.courseCode?.trim().toUpperCase() || null,
        title,
        description: body.description?.trim() || null,
        amount: String(amount),
        session: (body.session || dept.defaultSession || "26/27").trim(),
        level: (body.level || "All Levels").trim(),
        bankName,
        accountNumber,
        accountName,
        signatoryName: (
          body.signatoryName ||
          (category === "handout" ? user.fullName : dept.financialSecretaryName)
        ).trim(),
        signatoryLabel: meta.signatoryLabel,
        createdByUserId: user.id,
      })
      .returning();

    return NextResponse.json({ campaign: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create campaign" },
      { status: 500 }
    );
  }
}
