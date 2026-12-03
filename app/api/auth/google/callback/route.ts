import { NextRequest, NextResponse } from "next/server";
import { getAccount, setActiveId, updateAccount } from "@/lib/store";
import { getOAuth2Client, refreshAccountProfile } from "@/lib/googleDrive";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");
  const accountId = req.nextUrl.searchParams.get("state");
  const origin = req.nextUrl.origin;

  if (error) {
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent(error)}`);
  }
  if (!code || !accountId) {
    return NextResponse.redirect(`${origin}/?error=missing_code`);
  }

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.redirect(`${origin}/?error=unknown_account`);
  }

  try {
    const client = getOAuth2Client(account);
    const { tokens } = await client.getToken(code);
    updateAccount(account.id, { tokens });
    const refreshed = getAccount(account.id);
    if (refreshed) await refreshAccountProfile(refreshed).catch(() => null);
    setActiveId(account.id);
    return NextResponse.redirect(`${origin}/`);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Google sign-in failed.";
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent(message)}`);
  }
}
