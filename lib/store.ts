import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const ACCOUNTS_PATH = path.join(DATA_DIR, "accounts.json");

export interface StorageQuota {
  limit?: string | null;
  usage?: string | null;
  usageInDrive?: string | null;
  usageInDriveTrash?: string | null;
}

export interface AccountProfile {
  email?: string | null;
  displayName?: string | null;
  photoLink?: string | null;
}

export interface Tokens {
  access_token?: string | null;
  refresh_token?: string | null;
  scope?: string;
  token_type?: string | null;
  expiry_date?: number | null;
}

export interface Account {
  id: string;
  label: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  tokens: Tokens | null;
  profile: AccountProfile | null;
  storageQuota: StorageQuota | null;
}

interface AccountsFile {
  accounts: Account[];
  activeId: string | null;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readFile(): AccountsFile {
  try {
    const raw = fs.readFileSync(ACCOUNTS_PATH, "utf-8");
    const parsed = JSON.parse(raw) as AccountsFile;
    if (!Array.isArray(parsed.accounts)) return { accounts: [], activeId: null };
    return parsed;
  } catch {
    return { accounts: [], activeId: null };
  }
}

function writeFile(data: AccountsFile) {
  ensureDataDir();
  fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function getAccounts(): Account[] {
  return readFile().accounts;
}

export function getActiveId(): string | null {
  const data = readFile();
  if (data.activeId && data.accounts.some((a) => a.id === data.activeId)) {
    return data.activeId;
  }
  return data.accounts[0]?.id ?? null;
}

export function setActiveId(id: string) {
  const data = readFile();
  if (!data.accounts.some((a) => a.id === id)) throw new Error("Unknown account.");
  data.activeId = id;
  writeFile(data);
}

export function getAccount(id: string): Account | null {
  return readFile().accounts.find((a) => a.id === id) ?? null;
}

export function getActiveAccount(): Account | null {
  const id = getActiveId();
  if (!id) return null;
  return getAccount(id);
}

export function addAccount(input: {
  label: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Account {
  const data = readFile();
  const account: Account = {
    id: crypto.randomUUID(),
    label: input.label,
    clientId: input.clientId,
    clientSecret: input.clientSecret,
    redirectUri: input.redirectUri,
    tokens: null,
    profile: null,
    storageQuota: null,
  };
  data.accounts.push(account);
  if (!data.activeId) data.activeId = account.id;
  writeFile(data);
  return account;
}

export function updateAccount(id: string, patch: Partial<Account>) {
  const data = readFile();
  const idx = data.accounts.findIndex((a) => a.id === id);
  if (idx === -1) return;
  data.accounts[idx] = { ...data.accounts[idx], ...patch };
  writeFile(data);
}

export function removeAccount(id: string) {
  const data = readFile();
  data.accounts = data.accounts.filter((a) => a.id !== id);
  if (data.activeId === id) {
    data.activeId = data.accounts[0]?.id ?? null;
  }
  writeFile(data);
}

export function disconnectAccount(id: string) {
  updateAccount(id, { tokens: null, profile: null, storageQuota: null });
}
