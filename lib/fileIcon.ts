import {
  Folder,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  File as FileIcon,
} from "lucide-react";

export function iconForMime(mimeType: string) {
  if (mimeType === "application/vnd.google-apps.folder") return Folder;
  if (mimeType === "application/vnd.google-apps.spreadsheet") return FileSpreadsheet;
  if (mimeType === "application/vnd.google-apps.presentation") return Presentation;
  if (mimeType === "application/vnd.google-apps.document") return FileText;
  if (mimeType === "application/pdf") return FileText;
  if (mimeType.startsWith("image/")) return ImageIcon;
  if (mimeType.startsWith("video/")) return FileVideo;
  if (mimeType.startsWith("audio/")) return FileAudio;
  if (mimeType.includes("zip") || mimeType.includes("compressed")) return FileArchive;
  if (
    mimeType.startsWith("text/") ||
    mimeType.includes("json") ||
    mimeType.includes("javascript") ||
    mimeType.includes("xml")
  ) {
    return FileCode;
  }
  return FileIcon;
}

export function colorForMime(mimeType: string): string {
  if (mimeType === "application/vnd.google-apps.folder") return "text-amber-500";
  if (mimeType === "application/vnd.google-apps.spreadsheet") return "text-emerald-600";
  if (mimeType === "application/vnd.google-apps.presentation") return "text-orange-500";
  if (mimeType === "application/vnd.google-apps.document") return "text-blue-600";
  if (mimeType === "application/pdf") return "text-red-600";
  if (mimeType.startsWith("image/")) return "text-purple-500";
  if (mimeType.startsWith("video/")) return "text-pink-500";
  if (mimeType.startsWith("audio/")) return "text-cyan-600";
  return "text-zinc-500";
}
