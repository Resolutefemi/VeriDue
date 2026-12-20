import { NextResponse } from "next/server";
import { getFromR2 } from "@/lib/r2";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params;
  const relativeKey = (key || []).join("/");
  if (!relativeKey || relativeKey.includes("..")) {
    return NextResponse.json({ error: "Invalid asset key" }, { status: 400 });
  }

  const file = await getFromR2(relativeKey);
  if (!file) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  return new NextResponse(Buffer.from(file.bytes), {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
