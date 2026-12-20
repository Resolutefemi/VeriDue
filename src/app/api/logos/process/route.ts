import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { departments, faculties, schools } from "@/db/schema";
import { getSessionUser, getUserMembership } from "@/lib/auth";
import { extractAndNormalizeLogo } from "@/lib/logo";
import { assetUrl, uploadToR2 } from "@/lib/r2";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const targetType = String(formData.get("targetType") || "");
    const departmentId = String(formData.get("departmentId") || "");
    const file = formData.get("file");

    if (
      !departmentId ||
      !["school", "faculty", "department"].includes(targetType) ||
      !(file instanceof File)
    ) {
      return NextResponse.json(
        { error: "Missing targetType, departmentId, or image file." },
        { status: 400 }
      );
    }

    const membership = await getUserMembership(user.id, departmentId);
    if (!membership) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const db = getDb();
    const [dept] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, departmentId))
      .limit(1);

    if (!dept) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const processedPng = await extractAndNormalizeLogo(inputBuffer);

    const targetId =
      targetType === "school"
        ? dept.schoolId
        : targetType === "faculty"
          ? dept.facultyId
          : dept.id;

    const objectKey = `logos/${targetType}/${targetId}-${Date.now()}.png`;
    await uploadToR2(objectKey, processedPng, "image/png");

    if (targetType === "school") {
      await db
        .update(schools)
        .set({ logoKey: objectKey })
        .where(eq(schools.id, dept.schoolId));
    } else if (targetType === "faculty") {
      await db
        .update(faculties)
        .set({ logoKey: objectKey })
        .where(eq(faculties.id, dept.facultyId));
    } else {
      await db
        .update(departments)
        .set({ logoKey: objectKey })
        .where(eq(departments.id, dept.id));
    }

    return NextResponse.json({
      targetType,
      objectKey,
      logoUrl: assetUrl(objectKey),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Logo processing failed" },
      { status: 500 }
    );
  }
}
