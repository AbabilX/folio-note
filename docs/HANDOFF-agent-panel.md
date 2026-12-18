# Handoff: finish the Folio Note agent panel

You are working on **Folio Note**, an offline Notion-like note app ("Cursor, but for notes"). Repo: `/Users/murad/Developer/lazyhumans/others/cairn` (git, branch `main`). Tauri 2 + React 19 + TypeScript + Zustand + Hugeicons; Rust workspace (`crates/*`, `src-tauri`).

## Read first
- `CONTRACT.md`: especially the **"Agents"** section, which lists the exact Tauri commands, their arguments and the event JSON.
- `ROADMAP.md` and `README.md` (it covers building the Claude helper).
- Backend: `src-tauri/src/agents/`, `crates/folio-agent`, `crates/folio-agent-acp`, `crates/folio-agent-protocol`, `agent-helpers/claude/`.
- Panel UI: `src/features/agent-panel/**`, `src/stores/agent-store.ts`, `src/stores/agent-prefs-store.ts`.
- Run `git status` first. A previous run was stopped mid-way and may have left half-edited, uncommitted files in `src/features/agent-panel/`. Check them, then keep or revert them.

## What is broken
The agent backend was replaced, but the panel still calls the old commands `detect_agents`, `run_agent` and `stop_agent` (in `src/features/agent-panel/model/agent-api.ts`). So the right-hand agent panel does not work.

## Task: rebuild the panel on the new commands
New commands: `list_agents`, `start_session`, `send_prompt` (streams events over a Channel), `cancel`, `set_option`, `set_notes_writes`, `respond_permission`, `authenticate`, `close_session`, `save_agent_secret`, `clear_agent_secret`.

Agents (only these two for now):
- **Claude Code**: the Agent SDK helper, using the user's own `claude` login.
- **Gemini CLI**: run over ACP with `gemini --acp`. Personal Google login is refused, so it needs an API key.

Keep what already works: the thread list, header, markdown rendering, step rows, composer (`@` page mentions, sidebar drag-in chips), the Cursor-style model chip with its "Edit" side popover, the 7 themes, and the panel card layout.

Change:
1. **Setup:** for each agent from `list_agents`, show its state:
   - Ready.
   - Not installed: show the install command with a Copy button.
   - Needs sign-in: one button per auth method, calling `authenticate`. Gemini also gets "Use an API key", which calls `save_agent_secret` (never show the key again; add a Clear button).
   - Auto-pick the first ready agent.
2. **Session per thread:** call `start_session` when a thread starts or the agent changes. Save `session_id` into the thread on `session_started`. On `exited`, show "Agent stopped — Restart".
3. **No hard-coded models:** build the model chip and the Edit popover from the session's options (models, effort/thought levels, modes, and any extra selects). Changes go through `set_option`. Show the agent's own names, and delete the old hard-coded model list files.
4. **Permissions:** render an inline card in the thread with the tool title, a short input preview, and the agent's own option buttons, which call `respond_permission`. When a write is auto-denied (writes are off), show a muted row: "Blocked: writing is off — turn on in the model menu".
5. **Events:**
   - Text deltas.
   - A collapsible "Thinking…" row.
   - Tool cards: status, input/output on expand, and the changed lines for folio edit tools.
   - Plan and usage, if the agent sends them.
   - Errors.
   - Turn end with duration and step count.
   - A Cancel button.
6. **"Let the agent change my notes" switch:** calls `set_notes_writes` per session and is remembered in prefs.
7. **After a write tool completes:** trigger the live-sync check (`src/features/live-sync`).

## Rules (the user's, non-negotiable)
- Simple, beginner-readable code with descriptive names. No AI slop.
- **No code comments.** Every file under **200 lines**. Small, folder-per-feature modules.
- State in Zustand. Icons from Hugeicons only. Theme tokens only (all 7 themes must work). No new dependencies.
- TDD: write tests first for pure logic (event reducer, options → picker rows, permission card model, setup state).
- Never copy any name from the reference agent project (code, env vars, docs); behaviour may follow it, names may not.
- Never commit secrets. No Claude co-author line in commits. Commit once per feature on `main`.
- UI style: Cursor-like, clean. Every list or picker opens in the centered dialog (`src/components/center-dialog`), except anchored menus. Popups must stay inside the window (`src/lib/popup-position`).

## Verify before each commit
- `cargo test --workspace`
- `cargo build -p folio-note` (zero warnings)
- `bunx tsc --noEmit`
- `bun test src`
- `bun run build`

Then build and open the app:

```bash
bun run tauri build --debug --bundles app
```

Open `target/debug/bundle/macos/Folio Note.app` and ask Claude in the panel a **read-only** question (writes off), for example "list my spaces". Report what really happened, and say clearly what you did not check.

## After the panel works (if time allows)
- Icon gallery for pages, folders and files: right-click → "Change icon". It is a Hugeicons set with colors, stored as `hi:<IconName>:<color>` and validated against a fixed list.
- Ship `folio-mcp`, Bun and the Claude helper inside the app bundle (see the README notes).
