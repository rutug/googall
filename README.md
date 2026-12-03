# Drive Collab

A small Next.js app for browsing, uploading to, and managing files across **multiple Google Drive accounts** from one interface.

## Features

- Add any number of Google accounts by uploading the `credentials.json` you download from Google Cloud Console (or pasting a Client ID / Secret manually).
- A top-left **Accounts** menu to switch between connected accounts, see per-account storage usage, reconnect, disconnect, rename, or remove them.
- Drive browser: folders, breadcrumbs, search, create folder, open-in-Drive.
- Drag-and-drop (or click-to-browse) upload straight into the current folder.
- Download any file (Google Docs/Sheets/Slides are exported to Word/Excel/PowerPoint automatically).

All credentials and tokens are stored locally in `data/` (gitignored) — nothing is sent anywhere except directly to Google's APIs.

## 1. Install dependencies

```bash
npm install
```

## 2. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Since there are no accounts yet, you'll land on the setup screen.

## 3. Create a Google OAuth client (per Google account, or reuse one for several)

1. Go to the [Google Cloud Console credentials page](https://console.cloud.google.com/apis/credentials) and create/select a project.
2. Enable the **Google Drive API** for that project (APIs & Services → Library).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
4. Choose **Web application**.
5. Under **Authorized redirect URIs**, add exactly what the app shows you:
   `http://localhost:3000/api/auth/google/callback`
6. Create it, then click **Download JSON** — that's your `credentials.json`.
7. If the OAuth consent screen is in "Testing" mode, add your Google account's email under **Test users** or you won't be able to sign in.

## 4. Add the account in the app

In the setup screen (or the **Accounts** menu once you have one account), give the account a label (e.g. "Personal" or "Work"), then either:

- **Upload credentials.json** — the file you downloaded, or
- Use **"enter Client ID / Secret manually"** and paste the values yourself.

You'll be redirected to Google to sign in and grant access, then dropped back into the app connected to that Drive.

Repeat for as many Google accounts as you want — each can use its own OAuth client (its own `credentials.json`), or you can reuse the same client for multiple Google accounts.

## Notes

- Scope requested: full Drive access (`https://www.googleapis.com/auth/drive`), needed to browse and upload across all of a user's files.
- Local storage: `data/accounts.json` holds each account's label, OAuth client ID/secret, tokens, and cached profile/storage info. Delete this file (or remove accounts from the Accounts menu) to disconnect everything.
- This is intended for local/personal use. If you deploy it anywhere public, put `data/` on a persistent, private volume and restrict access to the app.
