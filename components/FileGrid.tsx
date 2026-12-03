"use client";

import { Download, Trash2, ExternalLink, Eye } from "lucide-react";
import { DriveFile } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/format";
import { iconForMime, colorForMime } from "@/lib/fileIcon";
import { isPreviewable } from "@/lib/preview";

export function FileGrid({
  files,
  onOpenFolder,
  onDownload,
  onDelete,
  onPreview,
}: {
  files: DriveFile[];
  onOpenFolder: (file: DriveFile) => void;
  onDownload: (file: DriveFile) => void;
  onDelete: (file: DriveFile) => void;
  onPreview?: (file: DriveFile) => void;
}) {
  if (files.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-16 text-zinc-400">
        <p className="text-sm">This folder is empty.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {files.map((file) => {
        const isFolder = file.mimeType === "application/vnd.google-apps.folder";
        const Icon = iconForMime(file.mimeType);
        return (
          <div
            key={file.id}
            className="group relative flex flex-col rounded-xl border border-zinc-200 bg-white p-3 transition hover:border-blue-300 hover:shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <button
              onClick={() =>
                isFolder ? onOpenFolder(file) : window.open(file.webViewLink ?? "#", "_blank")
              }
              className="flex flex-1 flex-col items-center text-center"
            >
              {file.thumbnailLink && !isFolder ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={file.thumbnailLink}
                  alt=""
                  className="mb-2 h-16 w-16 rounded-lg object-cover"
                />
              ) : (
                <Icon size={40} className={`mb-2 ${colorForMime(file.mimeType)}`} />
              )}
              <p className="line-clamp-2 w-full break-words text-xs font-medium text-zinc-700 dark:text-zinc-200">
                {file.name}
              </p>
              <p className="mt-1 text-[10px] text-zinc-400">
                {isFolder
                  ? `${file.childCount ?? 0} item${file.childCount === 1 ? "" : "s"} · ${formatBytes(
                      file.childSize ?? 0
                    )}`
                  : `${formatBytes(file.size)} · ${formatDate(file.modifiedTime)}`}
              </p>
            </button>

            <div className="mt-2 flex items-center justify-center gap-1 opacity-0 transition group-hover:opacity-100">
              {!isFolder && onPreview && isPreviewable(file.mimeType) && (
                <button
                  onClick={() => onPreview(file)}
                  title="Preview"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700"
                >
                  <Eye size={14} />
                </button>
              )}
              {!isFolder && (
                <button
                  onClick={() => onDownload(file)}
                  title="Download"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700"
                >
                  <Download size={14} />
                </button>
              )}
              {file.webViewLink && (
                <a
                  href={file.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open in Drive"
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700"
                >
                  <ExternalLink size={14} />
                </a>
              )}
              <button
                onClick={() => onDelete(file)}
                title="Delete"
                className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
