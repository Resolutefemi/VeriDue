import { NextResponse } from "next/server";
import { listNigerianBanks } from "@/lib/paystack";

export async function GET() {
  try {
    const banks = await listNigerianBanks();
    return NextResponse.json({
      banks: banks.map((b) => ({ name: b.name, code: b.code })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load banks" },
      { status: 500 }
    );
  }
}
