"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ChevronRight, Home, FolderPlus, Search, Loader2, RefreshCcw } from "lucide-react";
import { Breadcrumb, DriveFile } from "@/lib/types";
import { UploadZone } from "./UploadZone";
import { FileGrid } from "./FileGrid";
import { PreviewModal } from "./PreviewModal";

export function DriveBrowser({
  accountId,
  initialFolder,
}: {
  accountId: string;
  initialFolder?: Breadcrumb;
}) {
  const [crumbs, setCrumbs] = useState<Breadcrumb[]>(
    initialFolder ? [{ id: "root", name: "My Drive" }, initialFolder] : [{ id: "root", name: "My Drive" }]
  );
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);

  const currentFolder = crumbs[crumbs.length - 1];

  const load = useCallback(
    async (folderId: string, query?: string) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ accountId, folderId });
        if (query) params.set("q", query);
        const res = await fetch(`/api/drive/list?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load files.");
        setFiles(data.files || []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load files.");
      } finally {
        setLoading(false);
      }
    },
    [accountId]
  );

  useEffect(() => {
    load(currentFolder.id, searching ? search : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolder.id, accountId]);

  function openFolder(file: DriveFile) {
    setSearching(false);
    setSearch("");
    setCrumbs((prev) => [...prev, { id: file.id, name: file.name }]);
  }

  function goToCrumb(index: number) {
    setSearching(false);
    setSearch("");
    setCrumbs((prev) => prev.slice(0, index + 1));
  }

  function runSearch(e: FormEvent) {
    e.preventDefault();
    if (!search.trim()) {
      setSearching(false);
      load(currentFolder.id);
      return;
    }
    setSearching(true);
    load(currentFolder.id, search.trim());
  }

  function handleDownload(file: DriveFile) {
    const params = new URLSearchParams({ accountId, fileId: file.id });
    window.open(`/api/drive/download?${params.toString()}`, "_blank");
  }

  async function handleDelete(file: DriveFile) {
    if (!confirm(`Delete "${file.name}"? This moves it to the Drive trash.`)) return;
    const params = new URLSearchParams({ accountId, fileId: file.id });
    const res = await fetch(`/api/drive/delete?${params.toString()}`, { method: "DELETE" });
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
    }
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;
    const res = await fetch("/api/drive/create-folder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, name: newFolderName.trim(), folderId: currentFolder.id }),
    });
    if (res.ok) {
      setNewFolderName("");
      setCreatingFolder(false);
      load(currentFolder.id);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <UploadZone
        accountId={accountId}
        folderId={currentFolder.id}
        onUploaded={() => load(currentFolder.id)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 text-sm text-zinc-500">
          {crumbs.map((c, i) => (
            <span key={c.id} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} />}
              <button
                onClick={() => goToCrumb(i)}
                className={`flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                  i === crumbs.length - 1 ? "font-medium text-zinc-800 dark:text-zinc-100" : ""
                }`}
              >
                {i === 0 && <Home size={13} />}
                {c.name}
              </button>
            </span>
          ))}
        </div>

        <form onSubmit={runSearch} className="ml-auto">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this drive"
              className="w-48 rounded-lg border border-zinc-300 py-1.5 pl-7 pr-2 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
        </form>

        {creatingFolder ? (
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") createFolder();
                if (e.key === "Escape") setCreatingFolder(false);
              }}
              placeholder="Folder name"
              className="w-36 rounded-lg border border-zinc-300 px-2 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
            />
            <button
              onClick={createFolder}
              className="rounded-lg bg-blue-600 px-2 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Create
            </button>
          </div>
        ) : (
          <button
            onClick={() => setCreatingFolder(true)}
            className="flex items-center gap-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <FolderPlus size={14} />
            New folder
          </button>
        )}

        <button
          onClick={() => load(currentFolder.id, searching ? search : undefined)}
          title="Refresh"
          className="rounded-lg border border-zinc-300 p-1.5 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
        >
          <RefreshCcw size={14} />
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {searching && !loading && (
        <p className="text-xs text-zinc-500">
          {files.length} result{files.length === 1 ? "" : "s"} for &quot;{search}&quot;
        </p>
      )}

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-16">
          <Loader2 className="animate-spin text-zinc-400" size={28} />
        </div>
      ) : (
        <FileGrid
          files={files}
          onOpenFolder={openFolder}
          onDownload={handleDownload}
          onDelete={handleDelete}
          onPreview={setPreviewFile}
        />
      )}

      {previewFile && (
        <PreviewModal
          accountId={accountId}
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
}
