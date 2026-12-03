import { NextRequest, NextResponse } from "next/server";
import { getDriveClient } from "@/lib/googleDrive";

export async function DELETE(req: NextRequest) {
  const accountId = req.nextUrl.searchParams.get("accountId");
  const fileId = req.nextUrl.searchParams.get("fileId");

  if (!accountId || !fileId) {
    return NextResponse.json({ error: "accountId and fileId are required." }, { status: 400 });
  }

  try {
    const drive = getDriveClient(accountId);
    await drive.files.delete({ fileId });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Delete failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
