import { NextRequest, NextResponse } from "next/server";
import { getAccount } from "@/lib/store";
import { getAuthUrl } from "@/lib/googleDrive";

export async function GET(req: NextRequest) {
  const accountId = req.nextUrl.searchParams.get("accountId");
  const origin = req.nextUrl.origin;

  if (!accountId) {
    return NextResponse.redirect(`${origin}/?error=missing_account`);
  }

  const account = getAccount(accountId);
  if (!account) {
    return NextResponse.redirect(`${origin}/?error=unknown_account`);
  }

  try {
    const url = getAuthUrl(account);
    return NextResponse.redirect(url);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unable to start Google sign-in.";
    return NextResponse.redirect(`${origin}/?error=${encodeURIComponent(message)}`);
  }
}
