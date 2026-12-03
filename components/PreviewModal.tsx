"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { DriveFile } from "@/lib/types";

export function PreviewModal({
  accountId,
  file,
  onClose,
}: {
  accountId: string;
  file: DriveFile;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
  }, [file.id]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const url = `/api/drive/preview?${new URLSearchParams({
    accountId,
    fileId: file.id,
  }).toString()}`;
  const mime = file.mimeType;
  const stopLoading = () => setLoading(false);

  function renderBody() {
    const hiddenUntilLoaded = loading ? "invisible" : "visible";

    if (mime.startsWith("image/") || mime === "application/vnd.google-apps.drawing") {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={file.name}
          onLoad={stopLoading}
          onError={stopLoading}
          className={`max-h-[80vh] max-w-full rounded-lg object-contain ${hiddenUntilLoaded}`}
        />
      );
    }
    if (mime.startsWith("video/")) {
      return (
        <video
          src={url}
          controls
          autoPlay
          onLoadedData={stopLoading}
          onError={stopLoading}
          className={`max-h-[80vh] max-w-full rounded-lg ${hiddenUntilLoaded}`}
        />
      );
    }
    if (mime.startsWith("audio/")) {
      return (
        <audio
          src={url}
          controls
          autoPlay
          onLoadedData={stopLoading}
          onError={stopLoading}
          className={`w-full min-w-[320px] ${hiddenUntilLoaded}`}
        />
      );
    }
    return (
      <iframe
        src={url}
        onLoad={stopLoading}
        className={`h-[80vh] w-[80vw] max-w-5xl rounded-lg bg-white ${hiddenUntilLoaded}`}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-full max-w-[90vw] flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="truncate text-sm font-medium text-white">{file.name}</p>
          <button
            onClick={onClose}
            title="Close"
            className="shrink-0 rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
          >
            <X size={16} />
          </button>
        </div>
        <div className="relative flex min-h-[40vh] min-w-[40vw] items-center justify-center">
          {loading && (
            <div className="absolute flex flex-col items-center gap-2 text-white">
              <Loader2 className="animate-spin" size={32} />
              <p className="text-xs text-white/70">Loading preview…</p>
            </div>
          )}
          {renderBody()}
        </div>
      </div>
    </div>
  );
}
