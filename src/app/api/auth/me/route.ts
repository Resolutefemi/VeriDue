import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { departments, faculties, memberships, schools, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { assetUrl } from "@/lib/r2";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, workspaces: [] });
  }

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

  const rows = await db
    .select({
      membershipId: memberships.id,
      role: memberships.role,
      department: departments,
      faculty: faculties,
      school: schools,
    })
    .from(memberships)
    .innerJoin(departments, eq(departments.id, memberships.departmentId))
    .innerJoin(faculties, eq(faculties.id, departments.facultyId))
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .where(eq(memberships.userId, user.id));

  const workspaces = rows.map((r) => ({
    role: r.role,
    department: {
      ...r.department,
      logoUrl: assetUrl(r.department.logoKey),
    },
    faculty: {
      ...r.faculty,
      logoUrl: assetUrl(r.faculty.logoKey),
    },
    school: {
      ...r.school,
      logoUrl: assetUrl(r.school.logoKey),
    },
  }));

  return NextResponse.json({
    user: {
      ...user,
      defaultRole: dbUser?.defaultRole || "student",
      studentId: dbUser?.studentId || null,
      studentIdType: dbUser?.studentIdType || "Matric",
    },
    workspaces,
  });
}
