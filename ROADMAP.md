# Folio Note roadmap

Folio Note is an offline, Notion-like note app with Arc-style spaces. People write notes here, and agents work in the same notes. This page lists what comes after the first version, in the order we plan to build it. Each phase ships on its own.

## Now (phase 1, in progress)

- Spaces (Home, Work, …). Two-finger swipe on the sidebar moves between spaces.
- A tree of folders, pages and files in each space, nested to any depth, with drag-and-drop.
- A Notion-style page editor: markdown shortcuts, a slash menu, tables, to-do lists, code blocks and callouts.
- Files inside pages and inside folders: images, PDF, Excel and any other file.
- Viewers built into the app: a PDF reader, a spreadsheet viewer and an image viewer.
- Everything is stored on this computer in one SQLite file plus a `files/` folder. The only network call that Folio Note makes by itself is the update check (see the rules below).

## Phase 2: MCP server for agents

Goal: an agent the user already runs (Claude Code, Codex, Cursor, any MCP client) can read and write Folio Note quickly, in Folio Note's own format. Folio Note does not ship its own agent for this.

- The MCP server is a small binary shipped with the app (`folio-mcp`, stdio). It opens the same `folio.db` and `files/` folder the app uses.
- The app has a "Connect an agent" screen. It shows the one command to run, for example `claude mcp add folio -- <path>/folio-mcp`, and a Copy button.
- Tools:
  - `list_spaces`, `list_tree(space)`, `search(query)` (titles and text)
  - `read_page(id)`, which returns markdown
  - `create_page(space, parent, title, markdown)`, `create_folder(...)`
  - `update_page(id, markdown)` to replace a page, and `append_to_page(id, markdown)` to add to it
  - `edit_page(id, find, replace)` for small, exact edits
  - `move`, `rename`, `delete` (delete asks the user first; see below)
  - `attach_file(page, path)`, which copies the file into `files/` and adds a file block
- Format: agents read and write markdown. Folio Note converts it to and from its block format in one place, `markdown <-> TipTap JSON` in Rust, so the app and the MCP server always agree. Pinned test vectors cover tables, to-do lists, code, callouts and file blocks.
- Live updates: the app watches the database (SQLite `data_version` or a change table). A page an agent changed reloads in the app. If the user is editing that same page, the agent's change arrives as a suggestion to accept or reject, and never overwrites what the user is typing.
- Safety:
  - Every agent write is logged in an `agent_changes` table, with the page, the before and after, and the time.
  - Each change can be undone from the page's history.
  - Deletes go to Trash and are never permanent.

## Phase 3: bring your own AI model (opt-in)

Some features need a model. The user picks one; Folio Note never ships a key or calls a model on its own.

- Providers:
  - OpenRouter
  - DeepSeek (personal API)
  - any OpenAI-compatible endpoint, given a base URL, an API key and a model name
  - later, a local model (Ollama or LM Studio) for fully offline AI
- Offline promise: AI is off by default. The app makes no network call until the user adds a provider, and then only to that endpoint. The CSP allows that one origin and nothing else.
- Keys live in the macOS Keychain (the Windows Credential Manager on Windows), never in the database or a file. Calls go through Rust, so the webview never sees the key.
- Settings → AI: add or remove a provider, test the connection, pick the default model for each feature, and see a monthly token count.

## Phase 4: AI in the editor (the "Cursor feel")

The goal is for writing with AI to feel like coding in Cursor: fast and inline, and the user is always in control.

- **Ghost suggestions**: while typing, a grey continuation appears after a short pause. Tab accepts it, Esc dismisses it, and typing over it replaces it. It can be turned off per space.
- **Edit a selection** (⌘K on selected text): a small box asks what to do. Quick chips: Improve, Simplify, Make detailed, Fix grammar, Shorter, Translate (বাংলা ↔ English), plus a custom instruction. The result shows as a diff (old struck out, new highlighted), with Accept (⌘↵), Reject (Esc) and Retry buttons.
- **Send to agent** (⌘L on a selection or a block): adds it to the agent panel as context.
- **Ask about this page**: the agent panel with the current page already attached.
- Bangla is first-class in every prompt and diff. Text is never split mid-grapheme.

## Phase 5: agent panel (right side)

- A side panel that can be toggled and resized, like Cursor's chat.
- Drag pages, folders, files, PDFs and spreadsheets from the sidebar, or text from the page, into the panel to give the agent context. PDF and Excel text is extracted locally.
- The agent can:
  - write a new page
  - edit pages, shown as diffs to accept or reject one block at a time
  - fill a table
  - summarize a PDF into a page
  - turn a spreadsheet into a page and back
- Two engines behind one panel:
  1. The user's own model from phase 3, with tool calling over the same tools as the MCP server.
  2. An external agent connected over MCP. Text sent from Folio Note lands in an "inbox" the agent reads, and its edits come back through the MCP tools.
- Every agent action appears in the panel as a step the user can see, undo or stop.

## Later

- Full-text search over pages and the text of PDFs and spreadsheets (SQLite FTS5).
- Page history and Trash.
- Export a page or folder to Markdown or PDF; import Notion and Markdown exports.
- Database views (table, board, calendar) on top of pages.
- Sync between the user's own devices (LAN or a folder they choose). This is never a Folio Note server.
- An encrypted database (SQLCipher) with an app lock.

## Rules that do not change

- Offline first. A network call happens only for a provider the user added, and only to that provider, or for a page the person shares or opens by link.
- The one built-in network call is the update check: a plain GET of `folio-note/latest.json` from our R2 download server (and, when the user presses Update, the download itself). It sends no data, no ID and no notes. It runs in Rust, so the CSP stays closed, and Settings → General → "Check for updates automatically" turns it off.
- A page is sent only when the person presses Share, and then only that page and its files (`crates/folio-share`). The app says before the first share who can read it and that it is not encrypted. The link ends by itself after 7 or 15 days. Opening a link of somebody else asks before it saves. Nothing is ever shared, updated or looked up in the background.
- The user's agent does the agent work. Folio Note gives it good tools and gets out of the way.
- Every AI or agent change can be seen and undone.
- Code style: simple, beginner-readable, every file under 200 lines, folders by feature, state in Zustand.
- Open source, no Folio Note cloud: nothing is synced or backed up to a server, and a shared page is a copy that goes away. The repo holds no credential of any kind: no API key, token, signing key, or default provider. Every user brings their own provider and key.
- A user's keys live only in the OS keychain. They are never written to the database, logs, crash output, exports, or the MCP server, and the webview never sees them.
- `.gitignore` blocks `.env*`, key files, databases and `files/`. Before every release, run a secret scan (gitleaks) over the whole history.
