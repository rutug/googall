import { NextRequest, NextResponse } from "next/server";
import { getAccounts } from "@/lib/store";
import { getDriveClientForAccount, getFolderStats } from "@/lib/googleDrive";

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const connected = getAccounts().filter((a) => a.tokens);

  const sections = await Promise.all(
    connected.map(async (account) => {
      try {
        const drive = getDriveClientForAccount(account);
        const escaped = search.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const q = search
          ? `name contains '${escaped}' and trashed = false`
          : `'root' in parents and trashed = false`;

        const res = await drive.files.list({
          q,
          fields:
            "files(id, name, mimeType, size, modifiedTime, iconLink, webViewLink, thumbnailLink, parents)",
          orderBy: "folder,name",
          pageSize: 100,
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

        return {
          accountId: account.id,
          label: account.label,
          files: withStats,
          error: null as string | null,
        };
      } catch (e) {
        return {
          accountId: account.id,
          label: account.label,
          files: [],
          error: e instanceof Error ? e.message : "Failed to load files.",
        };
      }
    })
  );

  return NextResponse.json({ sections });
}
