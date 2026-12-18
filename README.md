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
