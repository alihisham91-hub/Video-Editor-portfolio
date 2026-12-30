# Muzzainy Studio sign-in

Use [the hosted preview editor](https://studio-thumbnails-12.muzzainyfilms.pages.dev/Muzzainy-Editor-1.2.html). GitHub file previews, local downloads, individual deployment hashes and the live hostname cannot run this login. Export any local draft before switching origins. IndexedDB drafts stay with their original origin.

## One-time owner setup

1. Under alihisham91-hub, [register a private GitHub App](https://github.com/settings/apps/new). Choose a unique name such as Muzzainy Studio 1509071799. Use the hosted preview editor as the homepage. For **Callback URL** enter exactly `https://studio-thumbnails-12.muzzainyfilms.pages.dev/api/studio`. Keep expiring user tokens enabled. Leave device flow and webhooks off. Select **Only on this account** and grant only repository **Contents → Read and write** plus automatic Metadata read.
2. Install the app under **Install App → Only select repositories → Video-Editor-portfolio**. On the app settings page copy the Client ID and generate a client secret. No private key or personal access token is needed.
3. Under Cloudflare Workers & Pages → muzzainyfilms → Settings, ensure Preview deployments include studio-thumbnails-12. Only trusted code should run with preview secrets. Restrict preview deployments to trusted branches before adding credentials. Leave Production settings untouched.
4. In **Preview** variables and secrets set `STUDIO_CLIENT_ID` to the Client ID, encrypt `STUDIO_CLIENT_SECRET` as a secret and encrypt `STUDIO_SESSION_KEY` as a separate secret. Use a password manager to generate 64 random characters for the latter. Keep these values out of chat, logs and Git. Changing the session key signs out all browsers.
5. Retry the latest studio-thumbnails-12 **preview** deployment after saving settings. Open the hosted editor, select Publish → Sign in with GitHub and approve the app. Reopen Publish to verify the session. Review Preview and close it without publishing to test read access.

## Behavior

The server accepts the numeric repository owner only. It uses OAuth authorization code with PKCE and state, refreshes expiring user tokens, and stores encrypted credentials in a Secure, HttpOnly host cookie with a 90-day lifetime renewed at refresh. Sign out clears this browser's cookie. Revoke the app in GitHub to invalidate its grant. Cleared cookies, expired sessions, revoked access and other browser profiles can require another sign-in.

Preview is always selected on opening Publish. Each ten-minute review is bound to the session, branch, exact submitted gallery, covers and current head. Live requires a fresh review, typing LIVE and pressing Publish to Live. Only projects.json and referenced thumbnail files are written. Never merge the studio branch into main to publish a gallery.

A 503 means settings are missing. For a 403, check the exact preview hostname, owner, installed repository, Contents permission and branch rules. If a refresh fails, sign in again. Export before clearing browser storage.

## Editor 1.3

`/Muzzainy-Editor-1.3.html` on the same host adds reels inside a project. It starts from the live gallery and keeps its own draft, separate from 1.2. Sign-in is shared and returns to the editor it started from. Reels are stored as text in a project's `reels` field, one per line: link | name | shape | cover.

Editor 1.3 also edits the website text and contact links. Only changed wording is saved, under `site` in projects.json. The original wording is the `siteText` JSON in index.html. Editor 1.2 does not know about `site`, so publishing from it would drop those changes; the review step warns first.
