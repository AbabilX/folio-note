# Folio Note

Offline notes and boards for people and their own agents. Built with Tauri 2, React and TypeScript.

- Everything is kept in one SQLite file on this computer (`folio.db` in the app data folder). Folio Note's only network call is the update check, which reads a version list from our download server, sends nothing, and can be turned off in Settings → General.
- Folio Note was called Cairn. On first start it copies notes from the old `com.lazyhumans.cairn` data folder (`cairn.db`, files, agent threads) into its own folder, writes a `migrated-from-cairn` marker, and leaves the old folder untouched as a backup. Old `cairn://page/<id>` links and a `cairn` MCP registration still work.
- Agents: Folio Note ships a local MCP server over the same file, so an agent you already run (Claude Code, Gemini CLI or any MCP client) can read and change your notes. No agent or model is bundled.

## Develop

```bash
bun install
bun run tauri dev
```

## Test

```bash
bun test src
cd src-tauri && cargo test --lib
```

## Agent panel

The right panel runs the agent you already have, with its own sign-in and subscription: Claude Code (through `agent-helpers/claude`, a small helper on the Claude Agent SDK that Bun runs) or Gemini CLI (`gemini --acp`). Both get Folio Note's MCP server. See "Agents" in `CONTRACT.md`.

In development Folio Note uses `target/release/folio-mcp` (or `target/debug`) and the helper from the repo, so build them first:

```bash
cargo build -p folio-mcp --release
cd agent-helpers/claude && bun install && bun run build
```

Without `dist/`, development runs `agent-helpers/claude/src/main.ts` straight with Bun (after `bun install` there). Folio Note looks for Bun at `FOLIO_JS_RUNTIME`, then next to the app, then on PATH (`~/.bun/bin` included), and for the helper at `FOLIO_CLAUDE_HELPER`, then next to the app, then in the repo.

A release build ships three things with the app:
- `folio-mcp` next to the app binary (`Folio Note.app/Contents/MacOS/folio-mcp`), for example as a Tauri sidecar: copy it to `src-tauri/binaries/folio-mcp-<target-triple>` (`rustc -vV | grep host`) and add `"externalBin": ["binaries/folio-mcp"]` to `bundle` in `tauri.conf.json`.
- the helper bundle `agent-helpers/claude/dist/folio-claude.mjs` at `Folio Note.app/Contents/Resources/agents/claude/folio-claude.mjs` (Tauri `bundle.resources`).
- Bun itself at `Folio Note.app/Contents/Resources/runtime/bun` (the build machine's `bun` binary for the target), so Claude Code works without Node or Bun installed. Node is used only as a last resort for the `.mjs` bundle.

Real end-to-end checks (they use the real CLIs and a temporary notes folder, never your notes):

```bash
cargo test -p folio-note e2e -- --ignored --test-threads=1
FOLIO_ACP_COMMAND="cursor-agent acp" cargo test -p folio-agent-acp real -- --ignored --nocapture
```
