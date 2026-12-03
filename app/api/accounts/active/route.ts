import { NextRequest, NextResponse } from "next/server";
import { getAccount, setActiveId } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const id = body?.id;
  if (!id || !getAccount(id)) {
    return NextResponse.json({ error: "Unknown account." }, { status: 400 });
  }
  setActiveId(id);
  return NextResponse.json({ ok: true });
}
