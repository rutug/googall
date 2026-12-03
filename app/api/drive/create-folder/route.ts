import { NextRequest, NextResponse } from "next/server";
import { getDriveClient } from "@/lib/googleDrive";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const accountId = body?.accountId;
  const name = body?.name?.trim();
  const folderId = body?.folderId || "root";

  if (!accountId || !name) {
    return NextResponse.json({ error: "accountId and name are required." }, { status: 400 });
  }

  try {
    const drive = getDriveClient(accountId);
    const res = await drive.files.create({
      requestBody: {
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: [folderId],
      },
      fields: "id, name, mimeType, modifiedTime",
    });
    return NextResponse.json({ file: res.data });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to create folder.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
