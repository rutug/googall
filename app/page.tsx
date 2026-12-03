"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, CloudOff, Layers } from "lucide-react";
import { AccountsMenu } from "@/components/AccountsMenu";
import { DriveBrowser } from "@/components/DriveBrowser";
import { AllDrivesView } from "@/components/AllDrivesView";
import { AccountSummary, Breadcrumb, DriveFile } from "@/lib/types";

export default function Home() {
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [view, setView] = useState<"all" | string>("all");
  const [jumpFolder, setJumpFolder] = useState<Breadcrumb | undefined>(undefined);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/accounts");
    const data = await res.json();
    setAccounts(data.accounts || []);
    setActiveId(data.activeId || data.accounts?.[0]?.id || null);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("error");
    if (err) {
      setBannerError(err);
      window.history.replaceState({}, "", window.location.pathname);
    }
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="animate-spin text-zinc-400" size={28} />
      </div>
    );
  }

  const activeAccount = accounts.find((a) => a.id === activeId) ?? null;
  const connectedAccounts = accounts.filter((a) => a.connected);

  function openInAccount(accountId: string, folder?: DriveFile) {
    setJumpFolder(folder ? { id: folder.id, name: folder.name } : undefined);
    setView(accountId);
    setActiveId(accountId);
  }

  if (accounts.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-zinc-50 p-6 dark:bg-zinc-950">
        {bannerError && (
          <div className="w-full max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {bannerError}
          </div>
        )}
        <AccountsMenu
          accounts={accounts}
          activeId={activeId}
          onRefresh={refresh}
          onActiveChange={setActiveId}
          variant="inline"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <AccountsMenu
          accounts={accounts}
          activeId={activeId}
          onRefresh={refresh}
          onActiveChange={setActiveId}
          variant="corner"
        />
        <h1 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Drive Collab</h1>

        {connectedAccounts.length > 0 && (
          <nav className="ml-4 flex items-center gap-1 overflow-x-auto">
            <button
              onClick={() => setView("all")}
              className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                view === "all"
                  ? "bg-blue-600 text-white"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Layers size={13} />
              All accounts
            </button>
            {connectedAccounts.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  setJumpFolder(undefined);
                  setView(a.id);
                  setActiveId(a.id);
                }}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  view === a.id
                    ? "bg-blue-600 text-white"
                    : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {a.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {bannerError && (
        <div className="m-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {bannerError}
        </div>
      )}

      <main className="flex flex-1 flex-col gap-4 p-4">
        {view === "all" ? (
          connectedAccounts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-zinc-500">
              <CloudOff size={32} />
              <p className="text-sm">No accounts connected yet.</p>
              <p className="text-xs">Open the accounts menu in the top-left corner to connect one.</p>
            </div>
          ) : (
            <AllDrivesView onOpenAccountFolder={openInAccount} />
          )
        ) : !activeAccount?.connected ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-zinc-500">
            <CloudOff size={32} />
            <p className="text-sm">
              {activeAccount
                ? `"${activeAccount.label}" isn't connected yet.`
                : "Pick or connect an account."}
            </p>
            <p className="text-xs">Open the accounts menu in the top-left corner to connect it.</p>
          </div>
        ) : (
          activeId && <DriveBrowser key={activeId} accountId={activeId} initialFolder={jumpFolder} />
        )}
      </main>
    </div>
  );
}
