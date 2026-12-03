import { NextRequest, NextResponse } from "next/server";
import { disconnectAccount, getAccount } from "@/lib/store";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const account = getAccount(id);
  if (!account) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  disconnectAccount(id);
  return NextResponse.json({ ok: true });
}
