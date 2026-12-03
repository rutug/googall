import { NextRequest, NextResponse } from "next/server";
import { Readable } from "stream";
import { getDriveClient } from "@/lib/googleDrive";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const accountId = formData.get("accountId") as string | null;
    const folderId = (formData.get("folderId") as string) || "root";
    const file = formData.get("file") as File | null;

    if (!accountId) {
      return NextResponse.json({ error: "accountId is required." }, { status: 400 });
    }
    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const drive = getDriveClient(accountId);
    const buffer = Buffer.from(await file.arrayBuffer());
    const stream = Readable.from(buffer);

    const res = await drive.files.create({
      requestBody: {
        name: file.name,
        parents: [folderId],
      },
      media: {
        mimeType: file.type || "application/octet-stream",
        body: stream,
      },
      fields: "id, name, mimeType, size, modifiedTime, webViewLink",
    });

    return NextResponse.json({ file: res.data });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
