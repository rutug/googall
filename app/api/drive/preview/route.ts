import { NextRequest, NextResponse } from "next/server";
import { Readable } from "stream";
import convertHeic from "heic-convert";
import { getDriveClient } from "@/lib/googleDrive";

const GOOGLE_PREVIEW_EXPORT_MIME: Record<string, string> = {
  "application/vnd.google-apps.document": "application/pdf",
  "application/vnd.google-apps.spreadsheet": "application/pdf",
  "application/vnd.google-apps.presentation": "application/pdf",
  "application/vnd.google-apps.drawing": "image/png",
};

const HEIC_MIME_TYPES = new Set(["image/heic", "image/heif", "image/heic-sequence", "image/heif-sequence"]);

function headerValue(headers: unknown, key: string): string | undefined {
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(key) ?? undefined;
  }
  const record = headers as Record<string, string>;
  return record[key] ?? record[key.toLowerCase()];
}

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
    const exportMime = GOOGLE_PREVIEW_EXPORT_MIME[mimeType];
    const isStreamable = !exportMime && (mimeType.startsWith("video/") || mimeType.startsWith("audio/"));
    const isHeic =
      HEIC_MIME_TYPES.has(mimeType) || /\.(heic|heif)$/i.test(meta.data.name || "");

    if (isHeic) {
      // Browsers can't decode HEIC/HEIF natively, so transcode to JPEG server-side.
      const res = await drive.files.get(
        { fileId, alt: "media" },
        { responseType: "arraybuffer", signal: req.signal }
      );
      const inputBuffer = Buffer.from(res.data as ArrayBuffer);
      const outputBuffer = await convertHeic({ buffer: inputBuffer, format: "JPEG", quality: 0.9 });

      return new NextResponse(outputBuffer, {
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Disposition": "inline",
          "Cache-Control": "private, max-age=60",
        },
      });
    }

    if (isStreamable) {
      // Stream straight through from Drive as bytes arrive, and forward Range
      // requests so playback can start immediately and seeking works, instead
      // of buffering the whole file in memory first.
      const range = req.headers.get("range") ?? undefined;

      const res = await drive.files.get(
        { fileId, alt: "media" },
        {
          responseType: "stream",
          headers: range ? { Range: range } : undefined,
          signal: req.signal,
        }
      );

      const nodeStream = res.data as unknown as Readable;
      // If the client disconnects or starts a newer request (e.g. seeking to a
      // different range, or switching to preview another file), stop pulling
      // bytes from Drive for this one instead of letting it run to completion
      // in the background.
      req.signal.addEventListener("abort", () => nodeStream.destroy());

      const webStream = Readable.toWeb(nodeStream) as unknown as ReadableStream;

      const upstreamStatus = (res as unknown as { status?: number }).status;
      const contentRange = headerValue(res.headers, "content-range");
      const contentLength = headerValue(res.headers, "content-length");

      const headers = new Headers();
      headers.set("Content-Type", mimeType);
      headers.set("Content-Disposition", "inline");
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cache-Control", "private, max-age=60");
      if (contentRange) headers.set("Content-Range", contentRange);
      if (contentLength) headers.set("Content-Length", contentLength);

      return new NextResponse(webStream, {
        status: range && upstreamStatus === 206 ? 206 : 200,
        headers,
      });
    }

    const res = exportMime
      ? await drive.files.export(
          { fileId, mimeType: exportMime },
          { responseType: "stream", signal: req.signal }
        )
      : await drive.files.get(
          { fileId, alt: "media" },
          { responseType: "stream", signal: req.signal }
        );

    const stream = res.data as unknown as NodeJS.ReadableStream;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      if (req.signal.aborted) break;
      chunks.push(Buffer.from(chunk as Buffer));
    }
    const buffer = Buffer.concat(chunks);

    const finalMime = exportMime || mimeType;

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": finalMime,
        "Content-Disposition": "inline",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Preview failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
