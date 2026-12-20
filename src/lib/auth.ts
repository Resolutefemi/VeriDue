import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { authSessions, memberships, users } from "@/db/schema";

const SESSION_COOKIE = "deptage_session";
const SESSION_DAYS = 14;

function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(authSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    try {
      const db = getDb();
      await db
        .delete(authSessions)
        .where(eq(authSessions.tokenHash, hashToken(rawToken)));
    } catch {
      // ignore cleanup error
    }
  }
  cookieStore.delete(SESSION_COOKIE);
}

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  try {
    const db = getDb();
    const tokenHash = hashToken(rawToken);
    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
      })
      .from(authSessions)
      .innerJoin(users, eq(users.id, authSessions.userId))
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          gt(authSessions.expiresAt, new Date())
        )
      )
      .limit(1);

    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function getUserMembership(userId: string, departmentId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, userId),
        eq(memberships.departmentId, departmentId)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}
