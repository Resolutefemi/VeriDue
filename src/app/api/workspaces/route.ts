import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  departments,
  faculties,
  memberships,
  schools,
  users,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      role?: "admin" | "exco" | "class_rep" | "student";
      schoolName?: string;
      schoolShortName?: string;
      schoolAddress?: string;
      facultyName?: string;
      departmentName?: string;
      departmentShortName?: string;
      receiptHeader?: string;
      chapterLabel?: string;
      financialSecretaryName?: string;
      defaultSession?: string;
    };

    const schoolName = (body.schoolName || "").trim();
    const facultyName = (body.facultyName || "").trim();
    const departmentName = (body.departmentName || "").trim();

    if (!schoolName || !facultyName || !departmentName) {
      return NextResponse.json(
        { error: "School, faculty, and department names are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [dbUser] = await db
      .select({ defaultRole: users.defaultRole })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    const shortName = (
      body.schoolShortName ||
      schoolName
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 6)
    )
      .toUpperCase()
      .trim();

    const [school] = await db
      .insert(schools)
      .values({
        name: schoolName,
        shortName,
        address: (body.schoolAddress || schoolName).trim(),
      })
      .returning();

    const [faculty] = await db
      .insert(faculties)
      .values({
        schoolId: school.id,
        name: facultyName,
        shortName: facultyName
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
          .slice(0, 6),
      })
      .returning();

    const baseSlug = slugify(`${school.shortName}-${departmentName}`);
    const deptSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 899)}`;

    const [department] = await db
      .insert(departments)
      .values({
        schoolId: school.id,
        facultyId: faculty.id,
        slug: deptSlug,
        name: departmentName,
        shortName: (
          body.departmentShortName ||
          departmentName
            .split(/\s+/)
            .map((w) => w[0])
            .join("")
            .slice(0, 5)
        )
          .toUpperCase()
          .trim(),
        receiptHeader: (body.receiptHeader || departmentName).toUpperCase().trim(),
        chapterLabel: (body.chapterLabel || `${school.shortName} CHAPTER`)
          .toUpperCase()
          .trim(),
        addressLine: (body.schoolAddress || schoolName).trim(),
        financialSecretaryName: (
          body.financialSecretaryName || user.fullName
        ).trim(),
        defaultSession: (body.defaultSession || "26/27").trim(),
      })
      .returning();

    const chosenRole =
      body.role === "admin" ||
      body.role === "exco" ||
      body.role === "class_rep" ||
      body.role === "student"
        ? body.role
        : dbUser?.defaultRole || "student";

    await db
      .update(users)
      .set({ defaultRole: chosenRole })
      .where(eq(users.id, user.id));

    await db.insert(memberships).values({
      departmentId: department.id,
      userId: user.id,
      role: chosenRole,
    });

    return NextResponse.json({ school, faculty, department }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Workspace creation failed" },
      { status: 500 }
    );
  }
}
