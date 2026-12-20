import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession } from "@/lib/auth";

function allowedClientIds(): string[] {
  return [
    process.env.GOOGLE_CLIENT_ID || "",
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "",
  ]
    .join(",")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      credential?: string;
      role?: "admin" | "exco" | "class_rep";
    };
    const idToken = (body.credential || "").trim();
    if (!idToken) {
      return NextResponse.json(
        { error: "Missing Google credential token." },
        { status: 400 }
      );
    }

    const tokenRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!tokenRes.ok) {
      return NextResponse.json(
        { error: "Invalid Google token." },
        { status: 401 }
      );
    }

    const payload = (await tokenRes.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
    };

    const allowed = allowedClientIds();
    if (allowed.length > 0 && (!payload.aud || !allowed.includes(payload.aud))) {
      return NextResponse.json(
        { error: "Google token audience mismatch." },
        { status: 401 }
      );
    }

    if (!payload.email || !payload.sub) {
      return NextResponse.json(
        { error: "Google account missing email." },
        { status: 400 }
      );
    }

    const email = payload.email.toLowerCase().trim();
    const fullName = (payload.name || email.split("@")[0]).trim();
    const role =
      body.role === "exco" || body.role === "class_rep" ? body.role : "admin";

    const db = getDb();
    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      [user] = await db
        .insert(users)
        .values({
          email,
          fullName,
          passwordHash: null,
          defaultRole: role,
          googleSub: payload.sub,
        })
        .returning();
    } else if (!user.googleSub) {
      [user] = await db
        .update(users)
        .set({ googleSub: payload.sub })
        .where(eq(users.id, user.id))
        .returning();
    }

    await createSession(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        defaultRole: user.defaultRole,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Google sign-in failed" },
      { status: 500 }
    );
  }
}
