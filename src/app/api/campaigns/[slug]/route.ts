import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { departments, faculties, paymentCampaigns, schools } from "@/db/schema";
import { assetUrl } from "@/lib/r2";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();

  const rows = await db
    .select({
      campaign: paymentCampaigns,
      department: departments,
      faculty: faculties,
      school: schools,
    })
    .from(paymentCampaigns)
    .innerJoin(departments, eq(departments.id, paymentCampaigns.departmentId))
    .innerJoin(faculties, eq(faculties.id, departments.facultyId))
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .where(eq(paymentCampaigns.slug, slug))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "Payment link not found" }, { status: 404 });
  }

  const row = rows[0];
  return NextResponse.json({
    campaign: {
      ...row.campaign,
      amount: Number(row.campaign.amount),
    },
    department: {
      ...row.department,
      logoUrl: assetUrl(row.department.logoKey),
    },
    faculty: {
      ...row.faculty,
      logoUrl: assetUrl(row.faculty.logoKey),
    },
    school: {
      ...row.school,
      logoUrl: assetUrl(row.school.logoKey),
    },
  });
}
