import { NextRequest, NextResponse } from "next/server";
import { getDriveClient } from "@/lib/googleDrive";

const GOOGLE_EXPORT_MIME: Record<string, string> = {
  "application/vnd.google-apps.document":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.google-apps.spreadsheet":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.google-apps.presentation":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.google-apps.drawing": "image/png",
};

export async function GET(req: NextRequest) {
  const accountId = req.nextUrl.searchParams.get("accountId");
  const fileId = req.nextUrl.searchParams.get("fileId");

  if (!accountId || !fileId) {
    return NextResponse.json({ error: "accountId and fileId are required." }, { status: 400 });
  }

  try {
    const drive = getDriveClient(accountId);
    const meta = await drive.files.get({ fileId, fields: "name, mimeType" });
    const mimeType = meta.data.mimeType || "application/octet-stream";
    const exportMime = GOOGLE_EXPORT_MIME[mimeType];

    const res = exportMime
      ? await drive.files.export({ fileId, mimeType: exportMime }, { responseType: "stream" })
      : await drive.files.get({ fileId, alt: "media" }, { responseType: "stream" });

    const stream = res.data as unknown as NodeJS.ReadableStream;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk as Buffer));
    const buffer = Buffer.concat(chunks);

    const fileName = meta.data.name || "download";
    const finalMime = exportMime || mimeType;

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": finalMime,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Download failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
