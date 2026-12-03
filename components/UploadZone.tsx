"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { CloudUpload, CheckCircle2, XCircle, Loader2 } from "lucide-react";

interface UploadItem {
  id: string;
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
}

export function UploadZone({
  accountId,
  folderId,
  onUploaded,
}: {
  accountId: string;
  folderId: string;
  onUploaded: () => void;
}) {
  const [items, setItems] = useState<UploadItem[]>([]);

  const uploadFile = useCallback(
    async (file: File) => {
      const id = `${file.name}-${Date.now()}-${Math.random()}`;
      setItems((prev) => [...prev, { id, name: file.name, status: "uploading" }]);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("accountId", accountId);
        formData.append("folderId", folderId);
        const res = await fetch("/api/drive/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed.");
        setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status: "done" } : it)));
        onUploaded();
        setTimeout(() => {
          setItems((prev) => prev.filter((it) => it.id !== id));
        }, 2500);
      } catch (e) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? { ...it, status: "error", error: e instanceof Error ? e.message : "Upload failed." }
              : it
          )
        );
      }
    },
    [accountId, folderId, onUploaded]
  );

  const onDrop = useCallback(
    (accepted: File[]) => {
      accepted.forEach((file) => uploadFile(file));
    },
    [uploadFile]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    noClick: true,
  });

  return (
    <div {...getRootProps()}>
      <input {...getInputProps()} />
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3 transition ${
          isDragActive
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
            : "border-zinc-300 dark:border-zinc-700"
        }`}
      >
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
          <CloudUpload size={18} className="text-blue-600" />
          Drag files here to upload, or
        </div>
        <button
          onClick={open}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Browse files
        </button>
      </div>

      {items.length > 0 && (
        <ul className="mt-2 space-y-1">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-1.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
            >
              {it.status === "uploading" && (
                <Loader2 size={13} className="animate-spin text-blue-500" />
              )}
              {it.status === "done" && <CheckCircle2 size={13} className="text-emerald-500" />}
              {it.status === "error" && <XCircle size={13} className="text-red-500" />}
              <span className="truncate">{it.name}</span>
              {it.error && <span className="ml-auto text-red-500">{it.error}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
