"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Plus,
  Upload,
  Copy,
  Check,
  Trash2,
  LogOut,
  RefreshCcw,
  Pencil,
  X,
  Loader2,
  CloudUpload,
} from "lucide-react";
import { AccountSummary } from "@/lib/types";
import { initials } from "@/lib/format";
import { StorageBar } from "./StorageBar";

function parseCredentialsJson(raw: string): { clientId: string; clientSecret: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  const obj = data as Record<string, { client_id?: string; client_secret?: string }>;
  const block = obj.web || obj.installed;
  if (!block?.client_id || !block?.client_secret) {
    throw new Error("Couldn't find a client_id/client_secret in this credentials.json.");
  }
  return { clientId: block.client_id, clientSecret: block.client_secret };
}

interface AccountsMenuProps {
  accounts: AccountSummary[];
  activeId: string | null;
  onRefresh: () => Promise<void>;
  onActiveChange: (id: string) => void;
  variant?: "corner" | "inline";
}

export function AccountsMenu({
  accounts,
  activeId,
  onRefresh,
  onActiveChange,
  variant = "corner",
}: AccountsMenuProps) {
  const [open, setOpen] = useState(variant === "inline");
  const [showAddForm, setShowAddForm] = useState(variant === "inline" && accounts.length === 0);
  const [manualMode, setManualMode] = useState(false);
  const [label, setLabel] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [redirectUri, setRedirectUri] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const active = useMemo(
    () => accounts.find((a) => a.id === activeId) ?? null,
    [accounts, activeId]
  );

  useEffect(() => {
    setRedirectUri(`${window.location.origin}/api/auth/google/callback`);
  }, []);

  async function createAndConnect(id: string, secret: string) {
    if (!label.trim()) {
      setError('Give this account a label first (e.g. "Personal" or "Work").');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim(), clientId: id, clientSecret: secret, redirectUri }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add account.");
      window.location.href = `/api/auth/google?accountId=${data.account.id}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add account.");
      setBusy(false);
    }
  }

  async function handleFilePicked(file: File) {
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseCredentialsJson(text);
      await createAndConnect(parsed.clientId, parsed.clientSecret);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that file.");
    }
  }

  function connect(id: string) {
    window.location.href = `/api/auth/google?accountId=${id}`;
  }

  async function switchActive(id: string) {
    onActiveChange(id);
    await fetch("/api/accounts/active", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await onRefresh();
  }

  async function disconnect(id: string) {
    setBusy(true);
    await fetch(`/api/accounts/${id}/disconnect`, { method: "POST" });
    await onRefresh();
    setBusy(false);
  }

  async function remove(id: string) {
    if (
      !confirm(
        "Remove this account and its saved credentials from this app? You can add it again later."
      )
    )
      return;
    setBusy(true);
    await fetch(`/api/accounts/${id}`, { method: "DELETE" });
    await onRefresh();
    setBusy(false);
  }

  async function rename(id: string, newLabel: string) {
    if (!newLabel.trim()) {
      setEditingId(null);
      return;
    }
    await fetch(`/api/accounts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: newLabel.trim() }),
    });
    setEditingId(null);
    await onRefresh();
  }

  function copyRedirectUri() {
    navigator.clipboard?.writeText(redirectUri).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  const addForm = (
    <div className="mt-3 rounded-xl border border-dashed border-zinc-300 p-3 dark:border-zinc-600">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Add a Google Drive account</p>
        {variant === "corner" && (
          <button
            onClick={() => setShowAddForm(false)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <label className="mt-2 block text-xs font-medium text-zinc-500">Label</label>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder='e.g. "Personal" or "Work"'
        className="mt-1 w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
      />

      <details className="mt-3 rounded-lg bg-zinc-50 p-2 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
        <summary className="cursor-pointer font-medium">How do I get credentials.json?</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-4">
          <li>Open Google Cloud Console → APIs & Services → Credentials.</li>
          <li>Create an OAuth client ID of type &quot;Web application&quot;.</li>
          <li>
            Add this exact Authorized redirect URI:
            <div className="mt-1 flex items-center gap-1">
              <code className="flex-1 overflow-x-auto rounded bg-white px-1.5 py-1 dark:bg-zinc-900">
                {redirectUri}
              </code>
              <button
                onClick={copyRedirectUri}
                className="rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                title="Copy"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </li>
          <li>Download the credentials.json and upload it below.</li>
        </ol>
      </details>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFilePicked(file);
          e.target.value = "";
        }}
      />

      <button
        disabled={busy}
        onClick={() => fileInputRef.current?.click()}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
        Upload credentials.json
      </button>

      <button
        onClick={() => setManualMode((v) => !v)}
        className="mt-2 w-full text-center text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
      >
        {manualMode ? "Hide manual entry" : "or enter Client ID / Secret manually"}
      </button>

      {manualMode && (
        <div className="mt-2 space-y-2">
          <input
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            placeholder="Client ID"
            className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
          />
          <input
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            placeholder="Client Secret"
            type="password"
            className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
          />
          <button
            disabled={busy || !clientId.trim() || !clientSecret.trim()}
            onClick={() => createAndConnect(clientId.trim(), clientSecret.trim())}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-60 dark:hover:bg-blue-950"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Add &amp; connect
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );

  const panelBody = (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">Google Drive accounts</p>
        {variant === "corner" && (
          <button
            onClick={() => setOpen(false)}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {accounts.length === 0 && (
        <p className="mt-2 text-sm text-zinc-500">
          No accounts yet. Add your first Google Drive account below to get started.
        </p>
      )}

      <ul className="mt-3 space-y-2">
        {accounts.map((account) => {
          const isActive = account.id === activeId;
          const displayName = account.profile?.displayName || account.label;
          return (
            <li
              key={account.id}
              className={`rounded-xl border p-2.5 transition ${
                isActive
                  ? "border-blue-400 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30"
                  : "border-zinc-200 dark:border-zinc-700"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {account.profile?.photoLink ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={account.profile.photoLink}
                    alt=""
                    className="h-8 w-8 flex-shrink-0 rounded-full"
                  />
                ) : (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-zinc-300 text-xs font-semibold text-zinc-700 dark:bg-zinc-600 dark:text-zinc-100">
                    {initials(displayName)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  {editingId === account.id ? (
                    <input
                      autoFocus
                      value={editingLabel}
                      onChange={(e) => setEditingLabel(e.target.value)}
                      onBlur={() => rename(account.id, editingLabel)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") rename(account.id, editingLabel);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="w-full rounded border border-blue-400 px-1 py-0.5 text-sm outline-none dark:bg-zinc-800"
                    />
                  ) : (
                    <div className="flex items-center gap-1">
                      <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-100">
                        {account.label}
                      </p>
                      {isActive && (
                        <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          Active
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setEditingId(account.id);
                          setEditingLabel(account.label);
                        }}
                        className="ml-auto rounded p-0.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                      >
                        <Pencil size={12} />
                      </button>
                    </div>
                  )}

                  {account.profile?.email && (
                    <p className="truncate text-xs text-zinc-500">{account.profile.email}</p>
                  )}

                  <div className="mt-1.5">
                    {account.connected ? (
                      <StorageBar quota={account.storageQuota} />
                    ) : (
                      <p className="text-[11px] text-zinc-400">Not connected yet.</p>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-1.5">
                    {!account.connected && (
                      <button
                        onClick={() => connect(account.id)}
                        className="rounded-md bg-blue-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-blue-700"
                      >
                        Connect
                      </button>
                    )}
                    {account.connected && !isActive && (
                      <button
                        onClick={() => switchActive(account.id)}
                        className="rounded-md border border-zinc-300 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      >
                        Switch to this account
                      </button>
                    )}
                    {account.connected && (
                      <button
                        onClick={() => connect(account.id)}
                        title="Reconnect"
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                      >
                        <RefreshCcw size={13} />
                      </button>
                    )}
                    {account.connected && (
                      <button
                        onClick={() => disconnect(account.id)}
                        title="Disconnect"
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                      >
                        <LogOut size={13} />
                      </button>
                    )}
                    <button
                      onClick={() => remove(account.id)}
                      title="Remove account"
                      className="ml-auto rounded-md p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {showAddForm ? (
        addForm
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3 py-2.5 text-sm font-medium text-zinc-600 hover:border-blue-400 hover:text-blue-600 dark:border-zinc-600 dark:text-zinc-300"
        >
          <Plus size={15} />
          Add another account
        </button>
      )}
    </div>
  );

  if (variant === "inline") {
    return (
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <div className="mb-3 flex items-center gap-2 text-zinc-800 dark:text-zinc-100">
          <CloudUpload size={20} className="text-blue-600" />
          <h1 className="text-lg font-semibold">Set up Google Drive</h1>
        </div>
        {panelBody}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white/90 px-3 py-1.5 shadow-sm backdrop-blur hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/90 dark:hover:bg-zinc-900"
      >
        {active?.profile?.photoLink ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={active.profile.photoLink} alt="" className="h-6 w-6 rounded-full" />
        ) : (
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-300 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-600 dark:text-zinc-100">
            {initials(active?.profile?.displayName || active?.label)}
          </div>
        )}
        <span className="max-w-[120px] truncate text-sm font-medium text-zinc-700 dark:text-zinc-200">
          {active?.label || "Accounts"}
        </span>
        <ChevronDown size={14} className="text-zinc-400" />
      </button>

      {open && (
        <>
          <button
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute left-0 top-full z-50 mt-2 max-h-[80vh] w-[380px] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
            {panelBody}
          </div>
        </>
      )}
    </div>
  );
}
