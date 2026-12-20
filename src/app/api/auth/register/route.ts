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
import { createSession, hashPassword } from "@/lib/auth";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      password?: string;
      role?: "admin" | "exco" | "class_rep";
      schoolName?: string;
      schoolShortName?: string;
      schoolAddress?: string;
      facultyName?: string;
      facultyShortName?: string;
      departmentName?: string;
      departmentShortName?: string;
      receiptHeader?: string;
      chapterLabel?: string;
      financialSecretaryName?: string;
      defaultSession?: string;
    };

    const fullName = (body.fullName || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";
    const schoolName = (body.schoolName || "").trim();
    const facultyName = (body.facultyName || "").trim();
    const departmentName = (body.departmentName || "").trim();

    if (!fullName || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (6+ chars) are required." },
        { status: 400 }
      );
    }

    if (!schoolName || !facultyName || !departmentName) {
      return NextResponse.json(
        { error: "School, faculty, and department names are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const [user] = await db
      .insert(users)
      .values({ email, fullName, passwordHash })
      .returning({ id: users.id, email: users.email, fullName: users.fullName });

    const [school] = await db
      .insert(schools)
      .values({
        name: schoolName,
        shortName:
          (body.schoolShortName || schoolName.slice(0, 6)).toUpperCase().trim(),
        address: (body.schoolAddress || schoolName).trim(),
      })
      .returning();

    const [faculty] = await db
      .insert(faculties)
      .values({
        schoolId: school.id,
        name: facultyName,
        shortName:
          (body.facultyShortName || facultyName.slice(0, 6)).toUpperCase().trim(),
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
          body.financialSecretaryName || fullName
        ).trim(),
        defaultSession: (body.defaultSession || "26/27").trim(),
      })
      .returning();

    await db.insert(memberships).values({
      departmentId: department.id,
      userId: user.id,
      role: body.role || "admin",
    });

    await createSession(user.id);

    return NextResponse.json({ user, school, faculty, department }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
