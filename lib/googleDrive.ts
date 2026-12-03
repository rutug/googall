import { google, drive_v3 } from "googleapis";
import { Account, getAccount, updateAccount } from "./store";

const SCOPES = [
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export function getOAuth2Client(account: Account) {
  const client = new google.auth.OAuth2(
    account.clientId,
    account.clientSecret,
    account.redirectUri
  );

  if (account.tokens) client.setCredentials(account.tokens);

  client.on("tokens", (newTokens) => {
    const current = getAccount(account.id);
    const merged = { ...(current?.tokens || {}), ...newTokens };
    updateAccount(account.id, { tokens: merged });
  });

  return client;
}

export function getAuthUrl(account: Account) {
  const client = getOAuth2Client(account);
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state: account.id,
  });
}

export function getDriveClientForAccount(account: Account) {
  const auth = getOAuth2Client(account);
  return google.drive({ version: "v3", auth });
}

export function getDriveClient(accountId: string) {
  const account = getAccount(accountId);
  if (!account) throw new Error("Unknown Google Drive account.");
  if (!account.tokens) throw new Error("This account is not connected yet.");
  return getDriveClientForAccount(account);
}

export function getOAuth2ClientById(accountId: string) {
  const account = getAccount(accountId);
  if (!account) throw new Error("Unknown Google Drive account.");
  return getOAuth2Client(account);
}

export async function getFolderStats(drive: drive_v3.Drive, folderId: string) {
  let count = 0;
  let size = 0;
  let pageToken: string | undefined;

  do {
    const res = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken, files(id, size, mimeType)",
      pageSize: 1000,
      pageToken,
    });
    const items = res.data.files || [];
    count += items.length;
    for (const item of items) {
      if (item.size) size += Number(item.size);
    }
    pageToken = res.data.nextPageToken ?? undefined;
  } while (pageToken);

  return { count, size };
}

export async function refreshAccountProfile(account: Account) {
  const auth = getOAuth2Client(account);
  const oauth2 = google.oauth2({ version: "v2", auth });
  const drive = google.drive({ version: "v3", auth });

  const [userInfo, about] = await Promise.all([
    oauth2.userinfo.get().catch(() => null),
    drive.about.get({ fields: "storageQuota" }).catch(() => null),
  ]);

  const profile = userInfo
    ? {
        email: userInfo.data.email ?? null,
        displayName: userInfo.data.name ?? null,
        photoLink: userInfo.data.picture ?? null,
      }
    : account.profile;

  const storageQuota = about?.data.storageQuota
    ? {
        limit: about.data.storageQuota.limit ?? null,
        usage: about.data.storageQuota.usage ?? null,
        usageInDrive: about.data.storageQuota.usageInDrive ?? null,
        usageInDriveTrash: about.data.storageQuota.usageInDriveTrash ?? null,
      }
    : account.storageQuota;

  updateAccount(account.id, { profile, storageQuota });
  return { profile, storageQuota };
}
