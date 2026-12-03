import { NextRequest, NextResponse } from "next/server";
import { addAccount, getAccount, getAccounts, getActiveId } from "@/lib/store";
import { refreshAccountProfile } from "@/lib/googleDrive";

function serialize(account: ReturnType<typeof getAccounts>[number]) {
  return {
    id: account.id,
    label: account.label,
    connected: !!account.tokens,
    profile: account.profile,
    storageQuota: account.storageQuota,
  };
}

export async function GET() {
  const accounts = getAccounts();

  await Promise.all(
    accounts
      .filter((a) => a.tokens)
      .map((a) => refreshAccountProfile(a).catch(() => null))
  );

  const refreshed = getAccounts().map(serialize);
  return NextResponse.json({ accounts: refreshed, activeId: getActiveId() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const label = body?.label?.trim();
  const clientId = body?.clientId?.trim();
  const clientSecret = body?.clientSecret?.trim();
  const redirectUri = body?.redirectUri?.trim();

  if (!label || !clientId || !clientSecret || !redirectUri) {
    return NextResponse.json(
      { error: "Label, Client ID, Client Secret, and Redirect URI are all required." },
      { status: 400 }
    );
  }

  const account = addAccount({ label, clientId, clientSecret, redirectUri });
  const created = getAccount(account.id);
  return NextResponse.json({ account: created ? serialize(created) : null });
}
