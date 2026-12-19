# Handoff: Folio Note releases, updates and install (first beta shipped 2026-12-19)

Give this file to the next session and say "finish this". Everything needed is here.

## Goal

Ship Folio Note the way AbabilX Talk desktop ships (reference, read only:
`../../ababilx/ababilxdesktopcode`, its `release:*` scripts), with these
differences decided by the owner:

- **macOS** is built locally on the owner's Mac. **Windows** is built by one
  GitHub Actions workflow (manual run or `v*` tag), downloaded locally with `gh`,
  then uploaded from the Mac.
- **Nothing is signed.** No Tauri updater key, no Apple certificate, no
  notarizing. Every download is checked against a SHA-256 in `latest.json`.
- **Install by one line**, no installer website:
  - macOS: `curl -fsSL https://assetsbox.ababilx.com/folio-note/install.sh | bash`
  - Windows: `irm https://assetsbox.ababilx.com/folio-note/install.ps1 | iex`
- **Same R2 bucket** as AbabilX Talk, own folder `folio-note/`.
- **In-app update**: Settings → "Check for updates" + "Check automatically"
  (default on). This GET of `latest.json` is the app's only network call
  (written down in ROADMAP.md and README.md).
- **Old versions are deleted** after a new one is live (same rule as desktop:
  `release:clean -- --delete`, refuses if the new version is not on R2).

## R2 layout (contract shared with the AbabilX server — do not change)

```
folio-note/
  latest.json        read by the app, install.sh, install.ps1
  release.json       same content as latest.json
  install.sh         macOS one-line installer
  install.ps1        Windows one-line installer
  v<x.y.z>/          files directly inside, no subfolders
    Folio-Note-<v>-darwin-aarch64.app.zip
    Folio-Note-<v>-darwin-aarch64.dmg
    Folio-Note-<v>-darwin-x86_64.app.zip   (only when built)
    Folio-Note-<v>-darwin-x86_64.dmg
    Folio-Note-<v>-windows-x86_64-setup.exe
    release.json     written LAST in the folder
```

`latest.json` / `release.json` (no `signature` fields anywhere):

```json
{
  "version": "0.2.0",
  "notes": "plain text, shown as text, never HTML",
  "pub_date": "2026-12-19T10:00:00.000Z",
  "platforms": {
    "darwin-aarch64": { "url_archive": "...app.zip", "sha256_archive": "<64 lowercase hex>", "url_dmg": "...dmg", "size": 123 },
    "darwin-x86_64":  { "url_archive": "...", "sha256_archive": "...", "url_dmg": "...", "size": 123 },
    "windows-x86_64": { "url_installer": "...setup.exe", "sha256_installer": "...", "size": 123 }
  }
}
```

Rules the server enforces (so the scripts must follow them):
- `url_*` may be a bare file name or a full URL; the file must exist in that
  version's folder. Allowed endings: `.zip` / `.tar.gz` archive, `.dmg`, `.exe`.
- A version is complete only when every platform listed has all its files.
- In the `latest.json` the server writes, `size` is the `.dmg` / `.exe` size,
  not the archive. Never rely on size for the archive; use the SHA-256.

## What is already done (committed and pushed)

- `4a8efc4` — in-app updater: `src-tauri/src/updates/` (fetch latest.json,
  compare versions, download, verify SHA-256, replace the app, relaunch),
  `src/features/updates/` (Settings UI), `RELEASE_URL` =
  `https://assetsbox.ababilx.com/folio-note` in `manifest.rs`, Windows workflow
  `.github/workflows/windows-build.yml` (no secrets, builds the NSIS setup, uploads
  only a workflow artifact), `release:*` entries in `package.json`.
- AbabilX Control Zone "Folio Note" tab (super admin, `/user/admin/folio-note`):
  list versions, publish (writes latest.json, retires old folder), edit live
  notes, delete, shows install one-liners.
  - `ababilx-server` commit `ccf1638`, `Ababil-X-frontend` commit `1c47165`.
  - **Committed locally only, NOT pushed** — pushing `main` deploys both to
    production. Ask the owner before pushing.

## Status 2026-12-19

`0.0.1-beta` is built (mac on this Mac, Windows by the workflow on tag `v0.0.1-beta`) and uploaded to R2. The scripts below are finished and were used for it. Pre-release versions work end to end (`version.mjs`, `version.rs`). Still open: the Control Zone server accepts only `x.y.z`, so the beta is invisible in its Folio Note tab until the server learns the same rule.

## What was unfinished before the first release (kept for history)

`scripts/release/` was written by an agent that was stopped mid-way. Treat it
as an untested draft:

| file | state |
|---|---|
| `bump.mjs`, `version-files.mjs` (+test) | sets one version in package.json, tauri.conf.json, src-tauri/Cargo.toml — check |
| `collect-mac.mjs` | builds locally, makes `.app.zip` + `.dmg`, SHA-256 — check |
| `collect-windows.mjs` | `gh run download` of the workflow artifact — check |
| `manifest.mjs` (+test), `r2-layout.mjs` (+test), `paths.mjs`, `release-folder.mjs` | manifest + key building — check against the contract above |
| `r2-client.mjs`, `env.mjs` | R2 upload/list/delete; credentials from env or a git-ignored `.env.release` |
| `publish.mjs` | **half rewritten** for the layout above — finish it: upload files, then `v<ver>/release.json` last, then `latest.json` + `release.json` + `install.sh` + `install.ps1` at the root; refuse if mac/windows/package.json versions differ |
| `clean.mjs` | dry run by default, `--delete` removes older `folio-note/v*`, refuses if the current version is missing |
| `install.sh`, `install.ps1` | download from latest.json, verify SHA-256, install, remove quarantine (mac) / run NSIS `/S` per-user (win) — review carefully, they run on users' machines |

`RELEASING.md` describes the intended flow; update it once the scripts work.

## Environment (never commit values)

`R2_ACCOUNT_ID` or `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`,
`R2_BUCKET_NAME`, `R2_CUSTOM_URL` (= `https://assetsbox.ababilx.com`). Read
from the shell or from `.env.release` (git-ignored; `FOLIO_RELEASE_ENV_FILE`
can point elsewhere). Same values the desktop release uses.

## Release flow once finished

1. `bun run release:bump 0.2.0` → commit → push (+ `git tag v0.2.0 && git push --tags`).
2. Windows workflow builds (tag or manual run).
3. `bun run release:collect` (mac, local) and `bun run release:collect-windows`.
4. `bun run release:publish` (or upload, then publish from the Control Zone).
5. `bun run release:clean` then `bun run release:clean -- --delete`.
6. Check `https://assetsbox.ababilx.com/folio-note/latest.json` and run the
   two install one-liners on a clean machine.

## Rules for whoever finishes this

- Project rules: files under 200 lines, no code comments, TDD, never write the
  reference project's name, no secrets in git, work on `main`, push each commit.
- Do not upload to the real bucket or run `--delete` without the owner's OK.
- No browser automation for testing; unit tests + the real app only.
- `install.sh` / `install.ps1`: `set -euo pipefail`, temp dir with cleanup,
  quoted paths, refuse on checksum mismatch, never delete outside the exact app
  path, no sudo by default.
