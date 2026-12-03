import { NextRequest, NextResponse } from "next/server";
import { getDriveClient, getFolderStats } from "@/lib/googleDrive";

export async function GET(req: NextRequest) {
  const accountId = req.nextUrl.searchParams.get("accountId");
  const folderId = req.nextUrl.searchParams.get("folderId") || "root";
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";

  if (!accountId) {
    return NextResponse.json({ error: "accountId is required." }, { status: 400 });
  }

  try {
    const drive = getDriveClient(accountId);

    const escaped = search.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const q = search
      ? `name contains '${escaped}' and trashed = false`
      : `'${folderId}' in parents and trashed = false`;

    const res = await drive.files.list({
      q,
      fields:
        "files(id, name, mimeType, size, modifiedTime, iconLink, webViewLink, thumbnailLink, parents)",
      orderBy: "folder,name",
      pageSize: 200,
    });

    const files = res.data.files || [];
    const withStats = await Promise.all(
      files.map(async (file) => {
        if (file.mimeType !== "application/vnd.google-apps.folder") return file;
        try {
          const stats = await getFolderStats(drive, file.id!);
          return { ...file, childCount: stats.count, childSize: stats.size };
        } catch {
          return file;
        }
      })
    );

    return NextResponse.json({ files: withStats });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to list files.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
