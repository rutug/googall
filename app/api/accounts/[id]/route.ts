import { NextRequest, NextResponse } from "next/server";
import { getAccount, removeAccount, updateAccount } from "@/lib/store";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const account = getAccount(id);
  if (!account) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const label = body?.label?.trim();
  if (!label) {
    return NextResponse.json({ error: "Label is required." }, { status: 400 });
  }

  updateAccount(id, { label });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const account = getAccount(id);
  if (!account) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  removeAccount(id);
  return NextResponse.json({ ok: true });
}
