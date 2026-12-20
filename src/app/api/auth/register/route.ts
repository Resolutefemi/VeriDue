import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      fullName?: string;
      role?: "admin" | "exco" | "class_rep" | "student";
      email?: string;
      password?: string;
    };

    const fullName = (body.fullName || "").trim();
    const role =
      body.role === "exco" ||
      body.role === "class_rep" ||
      body.role === "student" ||
      body.role === "admin"
        ? body.role
        : "student";
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!fullName || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Full name, valid email, and password (6+ chars) are required." },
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
      .values({ email, fullName, passwordHash, defaultRole: role })
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        defaultRole: users.defaultRole,
      });

    await createSession(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
