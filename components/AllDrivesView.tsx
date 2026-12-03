"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Search, AlertTriangle } from "lucide-react";
import { DriveFile } from "@/lib/types";
import { FileGrid } from "./FileGrid";
import { PreviewModal } from "./PreviewModal";

interface Section {
  accountId: string;
  label: string;
  files: DriveFile[];
  error: string | null;
}

export function AllDrivesView({
  onOpenAccountFolder,
}: {
  onOpenAccountFolder: (accountId: string, folder: DriveFile) => void;
}) {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [preview, setPreview] = useState<{ accountId: string; file: DriveFile } | null>(null);

  const load = useCallback(async (query?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      const res = await fetch(`/api/drive/list-all?${params.toString()}`);
      const data = await res.json();
      setSections(data.sections || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function runSearch(e: FormEvent) {
    e.preventDefault();
    if (!search.trim()) {
      setSearching(false);
      load();
      return;
    }
    setSearching(true);
    load(search.trim());
  }

  async function handleDownload(accountId: string, file: DriveFile) {
    const params = new URLSearchParams({ accountId, fileId: file.id });
    window.open(`/api/drive/download?${params.toString()}`, "_blank");
  }

  async function handleDelete(accountId: string, file: DriveFile) {
    if (!confirm(`Delete "${file.name}"? This moves it to the Drive trash.`)) return;
    const params = new URLSearchParams({ accountId, fileId: file.id });
    const res = await fetch(`/api/drive/delete?${params.toString()}`, { method: "DELETE" });
    if (res.ok) {
      setSections((prev) =>
        prev.map((s) =>
          s.accountId === accountId
            ? { ...s, files: s.files.filter((f) => f.id !== file.id) }
            : s
        )
      );
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <form onSubmit={runSearch}>
        <div className="relative max-w-sm">
          <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search across all connected drives"
            className="w-full rounded-lg border border-zinc-300 py-1.5 pl-7 pr-2 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
          />
        </div>
      </form>

      {searching && !loading && (
        <p className="-mb-2 text-xs text-zinc-500">
          {sections.reduce((n, s) => n + s.files.length, 0)} result
          {sections.reduce((n, s) => n + s.files.length, 0) === 1 ? "" : "s"} for &quot;{search}
          &quot; across {sections.length} account{sections.length === 1 ? "" : "s"}
        </p>
      )}

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-16">
          <Loader2 className="animate-spin text-zinc-400" size={28} />
        </div>
      ) : sections.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-zinc-400">
          <p className="text-sm">No connected accounts yet.</p>
        </div>
      ) : (
        sections.map((section) => (
          <div key={section.accountId} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                {section.label.slice(0, 1).toUpperCase()}
              </span>
              <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                {section.label}
              </h2>
              <span className="text-xs text-zinc-400">
                {searching ? `${section.files.length} result${section.files.length === 1 ? "" : "s"}` : "My Drive"}
              </span>
            </div>

            {section.error ? (
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <AlertTriangle size={14} />
                {section.error}
              </div>
            ) : (
              <FileGrid
                files={section.files}
                onOpenFolder={(file) => onOpenAccountFolder(section.accountId, file)}
                onDownload={(file) => handleDownload(section.accountId, file)}
                onDelete={(file) => handleDelete(section.accountId, file)}
                onPreview={(file) => setPreview({ accountId: section.accountId, file })}
              />
            )}
          </div>
        ))
      )}

      {preview && (
        <PreviewModal
          accountId={preview.accountId}
          file={preview.file}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
