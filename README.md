# Folio Note

Offline notes and boards for people and their own agents. Built with Tauri 2, React and TypeScript.

- Everything is kept in one SQLite file on this computer (`folio.db` in the app data folder). On its own Folio Note makes one network call: the update check, which reads a version list from our download server, sends nothing, and can be turned off in Settings → General. OpenRouter, ChatGPT and the AbabilX sign-in are used only after you set them up. A page leaves this computer only when you press Share, and then only that page and its files.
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

### OpenRouter (only an API key, nothing to install)

If you do not use Claude Code or Antigravity, you can use OpenRouter with your own key:

1. Make a key at https://openrouter.ai/keys and add credits if the models you want are paid.
2. In Folio Note open the agent panel's Agents dialog (or Settings → Agents → OpenRouter), paste the key and press **Test key**, then **Save**.
3. Pick a model from the searchable list (only models that can use tools are shown; a Claude Sonnet is picked by default).
4. Press **Use OpenRouter**. The panel, the permission modes, the review bar and ⌘J inline edits all work the same as with the other agents.

What leaves your Mac: your messages, the pages you attach and whatever the agent reads with Folio Note's tools go to OpenRouter and the model's provider. Nothing else does. The key is kept in `openrouter.json` in Folio Note's data folder (owner-only, mode 0600). It is never in the notes database, never in backups or exports, never shown back in full (only its last 4 characters), and never passed to another program. Remove it with **Remove** in the same card.

Folio Note talks to OpenRouter itself (`crates/folio-agent-openrouter`: OpenRouter's OpenAI-compatible chat API with tool calling, streaming, Stop, bounded retries) and runs `folio-mcp` for the tools, so no Claude Code or other CLI is needed.

### ChatGPT (your own Plus or Pro plan, nothing to install)

1. Open the Agents dialog (or Settings → Agents → ChatGPT) and press **Continue with ChatGPT**.
2. Sign in in your browser and allow Folio Note to use your ChatGPT plan, then come back.
3. Pick a model from the list of your account and press **Use ChatGPT**.

What leaves your computer: your messages, the pages you attach and whatever the agent reads with Folio Note's tools go to OpenAI. ChatGPT can also search the web: the search runs at OpenAI and is shown as a step in the panel. It reads OpenAI's saved copy of the web, and opens live pages only in Bypass mode. Photos cannot be made this way: OpenAI does not offer that for plan use. Any agent can draw a picture itself (saved as PNG in a page) and make a PDF of a page while Folio Note is open. Usage counts towards your ChatGPT plan; **Manage usage** opens the page where you can see it, limit it or disconnect Folio Note. The sign-in is kept in `chatgpt.json` in Folio Note's data folder (owner-only), never in the notes database, backups or exports, and never passed to another program.

This is OpenAI's official "Sign in with ChatGPT" for open-source apps (`crates/folio-agent-chatgpt`). Folio Note does not use the Codex CLI or its files.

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

## Sign in with AbabilX (optional)

Folio Note works without an account. Signing in only shows who you are: name, username and picture. No note, title, setting or file is sent. To build with the sign-in, copy `.env.example` to `.env` and fill in the addresses; without them the build has no sign-in.

## Share by link (optional)

"Share by link" in a page menu sends a copy of that one page and its files to AbabilX and gives you a link at `docs.ababilx.com`. Nothing is sent before you press Share.

- Anyone with the link can read the page and sees your name. It is not encrypted, so AbabilX could read it.
- It is deleted by itself after 7 or 15 days, and you can turn it off sooner. What you write later stays here until you press **Update link**.
- Links to your other notes become plain text and databases become plain tables. Tags, properties, page history and the space's name are never sent.
- The place and camera are taken out of JPEG, PNG and WebP pictures. Other files are sent as they are.

"Open in Folio Note" on a shared page (`folionote://share/<code>`), or Settings → Data → Import → **Open a shared link**, saves a copy of somebody's page here. That needs no account. The code is in `crates/folio-share`.

## GenUI in pages and agent replies

Ask the agent to “show completed tasks by day as GenUI bars” or select GenUI in a code block, paste the JSON below and choose Preview. Edit source changes the saved JSON. Older clients can still read the fenced code.

```genui
{"version":1,"type":"bars","title":"Completed tasks","items":[{"label":"Monday","value":3},{"label":"Tuesday","value":7}]}
```

Type `/genui` on an empty line to choose a template. The first choice inserts a dashboard. Edit source updates the note. Chart switches, selections, expanded answers, filters and sorting are temporary.

- Use `bars`, `line`, `area` or `pie` for nonnegative numbers. Switch the chart using the menu above the plot. Select one or more labels to focus on those items.
- Use `comparison` with a nonnegative number in both `value` and `previous` on each item.
- Use `metrics` and `details` with text or finite numbers.
- Use `table` with `columns` (1–12 names) and `rows` (up to 1,000 arrays of text or numbers, one cell per column) in place of `items`. Sort using column headings, filter across columns and press Escape to clear. Show more adds 25 rows.
- Use `dashboard` with `widgets` in place of `items`. Include 1–12 complete widgets, each with its version, title and type. Nested dashboards are unsupported.

In the main desktop window **Attach to agent** adds a text attachment to the composer. It contains the selected items, or all items when none are selected. Tables attach only displayed rows in their current order. Check the count and any other page context in the composer before sending. Try asking “Compare these values and return a GenUI chart.” Nothing is sent automatically. Shared readers can explore the data locally. PDF exports show the saved chart, all rows and expanded answers.

Each widget uses exactly the fields for its type. The title and labels allow 200 UTF-16 units each, column names 100, text values 2,000 and the entire fence body 65,536. Use 1–100 items per series. Invalid input stays visible as code with a line that says what is wrong, and an agent that saves such a block is told in the answer of its tool. Word exports have the titles and numbers as headings and tables. Widgets show snapshots and cannot execute scripts, fetch data or change notes.
