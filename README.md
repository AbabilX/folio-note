# Cairn

Offline notes and boards for people and their own agents. Built with Tauri 2, React and TypeScript.

- Everything is kept in one SQLite file on this computer (`cairn.db` in the app data folder). Cairn never talks to a network.
- Agents: Cairn will ship a local MCP server over the same file, so an agent you already run (Claude Code or any MCP client) can read and change your notes. No agent is bundled.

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

The right panel runs the agent CLI you already have (Claude Code or Gemini CLI) with Cairn's MCP server attached. In development it uses `target/release/cairn-mcp` (or `target/debug`), so build it first:

```bash
cargo build -p cairn-mcp --release
```

For a release build, copy the binary next to the app binary (`Cairn.app/Contents/MacOS/cairn-mcp`), for example as a Tauri sidecar: build `cairn-mcp`, copy it to `src-tauri/binaries/cairn-mcp-<target-triple>` (`rustc -vV | grep host`), and add `"externalBin": ["binaries/cairn-mcp"]` to `bundle` in `tauri.conf.json`.

Real end-to-end checks (they call the CLI and use a temporary notes folder):

```bash
cargo test -p cairn e2e -- --ignored
```
