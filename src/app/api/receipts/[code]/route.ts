import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  departments,
  faculties,
  receiptAuditLogs,
  receipts,
  schools,
} from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";
import { assetUrl } from "@/lib/r2";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();
  const db = getDb();

  const rows = await db
    .select({
      receipt: receipts,
      department: departments,
      faculty: faculties,
      school: schools,
    })
    .from(receipts)
    .innerJoin(departments, eq(departments.id, receipts.departmentId))
    .innerJoin(faculties, eq(faculties.id, departments.facultyId))
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .where(eq(receipts.code, normalized))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
  }

  const row = rows[0];
  const user = await getSessionUser();
  const membership = user
    ? await getUserMembership(user.id, row.receipt.departmentId)
    : null;
  const canManage = Boolean(membership);

  const logs = canManage
    ? await db
        .select()
        .from(receiptAuditLogs)
        .where(eq(receiptAuditLogs.receiptCode, row.receipt.code))
        .orderBy(asc(receiptAuditLogs.createdAt))
    : [];

  return NextResponse.json({
    canManage,
    receipt: {
      ...row.receipt,
      // Hide private student contact details from unauthenticated public QR scans
      email: canManage ? row.receipt.email : null,
      phone: canManage ? row.receipt.phone : null,
      auditLog: logs,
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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code } = await context.params;
  const normalized = decodeURIComponent(code).trim().toUpperCase();
  const body = (await req.json()) as {
    status?: "APPROVED" | "CLEARED" | "COLLECTED" | "VOIDED";
    note?: string;
  };

  if (
    body.status !== "APPROVED" &&
    body.status !== "CLEARED" &&
    body.status !== "COLLECTED" &&
    body.status !== "VOIDED"
  ) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(receipts)
    .where(eq(receipts.code, normalized))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
  }

  const membership = await getUserMembership(user.id, existing.departmentId);
  if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = new Date();
  await db
    .update(receipts)
    .set({
      status: body.status,
      ...(body.status === "CLEARED"
        ? { clearedAt: now, clearedBy: user.fullName }
        : {}),
      ...(body.status === "COLLECTED"
        ? { collectedAt: now, collectedBy: user.fullName }
        : {}),
      ...(body.status === "VOIDED"
        ? { voidReason: body.note?.trim() || "Voided by administrator" }
        : {}),
    })
    .where(eq(receipts.code, normalized));

  await db.insert(receiptAuditLogs).values({
    receiptCode: normalized,
    action: body.status,
    actorName: user.fullName,
    actorUserId: user.id,
    note: body.note?.trim() || `Marked ${body.status.toLowerCase()}`,
  });

  return NextResponse.json({ ok: true, status: body.status });
}
