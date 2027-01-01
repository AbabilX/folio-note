# Releasing Folio Note

Folio Note ships for macOS (built on our own Mac) and Windows (built by one GitHub Actions workflow). Nothing is signed: there is no updater key, no Apple certificate and no notarizing. Every download is checked against the SHA-256 in `latest.json` instead.

## Where the files live

Same R2 bucket as AbabilX Talk, under its own folder:

```
folio-note/
  latest.json                 what the app and the install scripts read
  release.json                same content as latest.json
  install.sh                  macOS: curl -fsSL https://folio.ababilx.com/install.sh | bash
  install.ps1                 Windows: irm https://folio.ababilx.com/install.ps1 | iex
  v0.2.0/
    Folio-Note-0.2.0-darwin-aarch64.app.zip
    Folio-Note-0.2.0-darwin-aarch64.dmg
    Folio-Note-0.2.0-darwin-x86_64.app.zip     (only when built)
    Folio-Note-0.2.0-darwin-x86_64.dmg
    Folio-Note-0.2.0-windows-x86_64-setup.exe
    release.json              written last in the folder
```

`latest.json`:

```json
{
  "version": "0.2.0",
  "notes": "Plain text release notes",
  "pub_date": "2026-12-19T10:00:00.000Z",
  "platforms": {
    "darwin-aarch64": {
      "url_archive": "https://assetsbox.ababilx.com/folio-note/v0.2.0/Folio-Note-0.2.0-darwin-aarch64.app.zip",
      "sha256_archive": "<64 lowercase hex>",
      "url_dmg": "https://assetsbox.ababilx.com/folio-note/v0.2.0/Folio-Note-0.2.0-darwin-aarch64.dmg",
      "size": 12345678
    },
    "windows-x86_64": {
      "url_installer": "https://assetsbox.ababilx.com/folio-note/v0.2.0/Folio-Note-0.2.0-windows-x86_64-setup.exe",
      "sha256_installer": "<64 lowercase hex>",
      "size": 9876543
    }
  }
}
```

`size` is the size of the `.dmg` or setup `.exe`. The app and the install scripts keep only the file name of each `url_*` and rebuild the address as `https://folio.ababilx.com/folio-note/v<version>/<name>`, so a manifest can never send them to another server.

Files are uploaded to R2 and served at `https://assetsbox.ababilx.com/folio-note/`. Apps from 0.0.6-beta on, the install scripts and the website reach them through the website's proxy at `https://folio.ababilx.com` (Next.js rewrites in the folio-note-site repo: `/install.sh`, `/install.ps1` and `/folio-note/*`). Apps up to 0.0.5-beta still read `https://assetsbox.ababilx.com/folio-note/latest.json` directly, so keep that path live.

## Pre-release versions

A version may carry a pre-release suffix such as `0.0.1-beta` or `0.0.2-beta.1`. The R2 folder is `v0.0.1-beta/`, the app and the install scripts accept it, and a pre-release counts as older than the same version without the suffix (`0.0.1-beta` < `0.0.1`; `beta.2` < `beta.10`). The macOS app is named after `productName` in `tauri.conf.json` (`Folio Note-beta.app` for the beta). The in-app updater in `install_mac.rs` has the same name as a constant: change both together when the beta label goes away.

Known limit: the AbabilX Control Zone server only accepts `x.y.z`, so a pre-release does not appear in its Folio Note tab until the server is deployed with the same rule.

## Sign in with AbabilX

The addresses of the sign-in are not in the code. Before a release put `FOLIO_ACCOUNT_SITE_URL`, `FOLIO_ACCOUNT_API_URL`, `FOLIO_ACCOUNT_CLIENT_ID` and `FOLIO_SHARE_CDN_URL` (the server of the files in shared pages) in a git-ignored `.env` at the repo root (see `.env.example`) for the Mac build, and set the same four as repository variables on GitHub for the Windows build. A build without them works but has no sign-in and no "Share by link", so look for "AbabilX account" in Settings → Profile and for "Share by link" in a page menu before you publish. Sharing needs the server and the Docs site first: server, then Docs site, then Folio Note. They are addresses, not secrets.

## Credentials

Only `release:publish` and `release:clean` need them. Set them in the shell, or in a git-ignored `.env.release` file at the repo root (`FOLIO_RELEASE_ENV_FILE` points somewhere else):

```
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_ENDPOINT=          (or R2_ACCOUNT_ID)
R2_CUSTOM_URL=        (optional, defaults to https://assetsbox.ababilx.com)
```

These are the same names AbabilX Talk's desktop scripts use. Never commit them.

## Cutting a release

1. **Bump the version** in all three places at once:
   ```
   bun run release:bump 0.2.0
   cargo build -p folio-note
   ```
   The build updates `Cargo.lock`. Commit, then push to `main` and push a tag:
   ```
   git tag v0.2.0 && git push origin main v0.2.0
   ```
2. **Windows** builds by itself: the tag starts the "Windows build" workflow (or run it by hand from the Actions tab). It uploads `folio-note-windows-0.2.0` as a workflow artifact and nothing else. Before that it starts the built app and has it make a PDF; the artifact `pdf-check` holds that PDF, so look at it. It needs no secrets.
3. **macOS**, on our Mac, from a clean checkout of the tag:
   ```
   RELEASE_NOTES="What changed" bun run release:collect
   ```
   This runs `bun tauri build` for this Mac's chip, zips the `.app` named by `productName` and copies the DMG into `release/`. Add `-- --both` to also build the other chip (needs `rustup target add x86_64-apple-darwin` or `aarch64-apple-darwin`). `-- --skip-build` collects an existing build.
4. **Fetch the Windows build** once the workflow is green (needs the `gh` CLI, logged in):
   ```
   bun run release:collect-windows
   ```
5. **Check, then publish**:
   ```
   bun run release:publish -- --dry-run
   bun run release:publish
   ```
   Publish refuses when `package.json`, `tauri.conf.json`, `Cargo.toml`, `release/latest.json` or any built file disagree on the version, or when a file changed after collecting. It uploads the version folder first, `v<ver>/release.json` last in that folder, then the install scripts, then `release.json` and `latest.json` at the root. From that moment apps see the update. The Control Zone can publish too; it writes the same format.
   Never ask for a file of the new version at `folio.ababilx.com` before publish said `✔ live`: Cloudflare keeps that 404 for up to 4 hours and updates fail. If it happened, give the files another name after `Folio-Note-<version>-…`, in `release/` and in `release/latest.json`, and publish again (0.0.13-beta did).
6. **Remove old versions**:
   ```
   bun run release:clean
   bun run release:clean -- --delete
   ```
   The first lists what would go. `--delete` removes every `folio-note/v*` folder except the current version and refuses if that version is not on R2 yet. It never touches the root files.

## What users see

- macOS: the curl one-liner installs into `/Applications` (or `~/Applications` without write access, never with sudo), removes the quarantine flag because the app is unsigned, and opens it.
- Windows: the PowerShell one-liner installs per user, no admin. SmartScreen may warn because the installer is unsigned: "More info" → "Run anyway".
- In the app: Settings → About → "Check for updates". "Update" downloads in Rust, checks the SHA-256, replaces the app (macOS) or runs the installer silently (Windows), then "Restart". If replacing fails, the app shows the one-liner to copy. Settings → General → "Check for updates automatically" (on by default) checks once at launch and stays silent when offline.
