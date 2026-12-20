# Folio Note contract (frontend <-> Rust)

Shared by every part of the app. Change it only together with both sides.

## Rules
- Offline only. No network call, no CDN, no remote font. Everything bundled.
- Open source: never commit a credential, key, token, `.env` or user database. There is no Folio Note cloud.
- Every source file under 200 lines. Small focused files.
- Bangla must render well: font "Noto Sans Bengali" (bundled via @fontsource), never letter-spacing on user text.

## Data
- Space: `{ id: number, name: string, icon: string, position: number, theme: string }`
  - `theme` is `""` (use the default) or JSON `{ mode: "auto"|"light"|"dark", colors: ["#rrggbb" x1..3], grain: 0..1, angle: 0..1 }`. It colors only the app chrome (sidebar and window background), never the page.
  - First open seeds one space: "Home" (🏠). People make every other space themselves. The last space cannot be deleted.
- Node (tree item inside a space): `{ id, space_id, parent_id: number|null, kind: "folder"|"page"|"file", title, icon, position, attachment_id: string|null, updated_at: number, favorite_at: number|null, trashed_at: number|null, locked: boolean, layout: string }`
  - parent may be a folder or a page (Notion style). Never a file. Never a node of another space. Never itself or a descendant.
  - Nesting limit: 8 levels (a top-level node is level 1). create, move, duplicate and restore never go deeper; the refusal is "Pages can be nested 8 levels deep at most". Older data that is already deeper still loads. The sidebar indent stops growing after level 6.
  - favorite_at: when it was starred (null = not a favorite). Favorites list in starred order.
  - Trash: trashing a node stamps `trashed_at` on its whole subtree. Trashed nodes are hidden from list_nodes, search, get_page and every MCP tool. Restore goes back under the old parent if it is still there and has room, else to the top level. Trash older than 30 days is deleted for good when the app starts. delete_node = delete forever (whole subtree).
  - locked: a locked page refuses body saves, renames and every MCP write (update/append/edit/attach/rename/move) with "This page is locked in Folio Note". The app can still move, star and trash it.
  - layout: per-page JSON `{ font: "default"|"serif"|"mono", small: bool, full: bool }` ("" = default), max 500 chars. Overrides the global editor settings on that page only.
- Template: a page listed in the `templates` table (own table, so Node is unchanged). Trashed pages drop out of the list and return on restore. Dates and times come from the caller (the app sends the computer's local clock; folio-mcp uses UTC when the agent passes no date). Unknown `{{...}}` text stays as typed.
- Page version: `{ id, page_id, title, source: "you"|"agent", created_at }` (body via get_version). Saved on a page save when the newest version is 10+ minutes old, always before and after an MCP write, and before a restore. Empty bodies and unchanged bodies are not saved. Newest 100 per page are kept.
- Page links: `folio://page/<id>`; clicking one inside a page opens that page.
- Page body: TipTap JSON, stored as a string, max 5 MB. `{ id, title, content: string }` ("" = empty page).
- Page markdown (what agents read and write; TipTap `@tiptap/markdown` and `crates/folio-markdown` agree, checked by the golden fixtures):
  - Toggle (`details` = `detailsSummary` + blocks): `<details><summary>Title</summary>`, blank line, content, blank line, `</details>`. Summary is plain text (`&amp; &lt; &gt;` escaped). Open/closed is view-only; toggles nest and may sit in lists and quotes.
  - Math: inline `$x^2$` (`mathInline`, attr `latex`), block `$$` on its own lines (`mathBlock`). A paragraph that is only `$$…$$` is a block. A literal dollar is written `\$`. Rendered with KaTeX (`trust: false`); bad TeX shows its source in red.
  - Diagram: a ```` ```mermaid ```` code block. Drawn by Mermaid (lazy loaded, `securityLevel: "strict"`), source behind "Edit source".
  - Columns (`columns` = 2–3 `column`, each blocks; top level only): `::::columns`, then per column `:::column` … `:::`, then `::::`. Other counts or an unclosed layout stay plain text. Text lines starting `:::` are written `\:::`.
  - Colours: `<span data-color="red">text</span>` (`textColor` mark) and `<mark data-color="yellow">text</mark>` (`highlight` with `color`; plain `==text==` has `color: null`). Colours: gray, brown, orange, yellow, green, blue, purple, red. Any other tag, colour or attribute is plain text, never HTML.
  - Tables: GFM pipe tables; the first row is the header row. Cell attrs in the page JSON: `colspan`, `rowspan`, `colwidth` (px list, set by dragging a column border, min 120 px), `align` (`left`|`center`|`right`|null), `background` (one of the colour names above, or null; other values are not drawn). Markdown keeps only text and one alignment per column (`:---`, `:---:`, `---:`, taken from the first cell in that column that has one, the same in TipTap and Rust). Column widths, cell backgrounds, per-cell alignment, a header column (first cell of every row is `tableHeader`) and merged cells are JSON only: they survive edits that do not touch the table, and are dropped when an agent rewrites the table's lines. A merged cell is written once and the row padded.
- Attachment: `{ id: string (sha256 hex), name, mime, size, kind: "image"|"pdf"|"sheet"|"other", path: string (absolute file path) }`
  - Stored once at `<app data>/files/<sha256>.<ext>`, same bytes = same id. Max 200 MB.
  - Shown in the webview with `convertFileSrc(path)` (asset protocol, scope = that folder only).
  - kind: image = png/jpg/jpeg/gif/webp (svg is "other": it can carry script; viewers decide by kind, never mime) ; pdf = pdf ; sheet = xlsx/xls/csv/ods ; else other.

## Commands (`invoke` names, camelCase args)
| command | args | returns |
| --- | --- | --- |
| list_spaces | - | Space[] |
| create_space | name, icon | Space |
| update_space | id, name, icon | Space |
| delete_space | id | void |
| set_space_theme | id, theme `{ mode, colors, grain, angle }` (checked and cleaned) | Space |
| list_nodes | spaceId | Node[] (no page bodies) |
| create_node | spaceId, parentId (null = root), kind, title, attachmentId (null unless kind=file) | Node |
| rename_node | id, title, icon | Node |
| move_node | id, parentId, index, spaceId? (optional target space for cross-space moves) | void |
| list_agent_changes | nodeId | AgentChange[] (newest first) |
| restore_file_attachment | id, attachmentId | Node |
| delete_node | id | void (delete forever) |
| set_favorite | id, favorite | Node |
| duplicate_node | id | Node (copy right below, "<title> (copy)", whole subtree, files share attachments) |
| list_templates | - | Node[] (live pages marked as templates, all spaces) |
| set_template | id, on | Node[] (the template list; only a page can be one) |
| add_starter_templates | spaceId | Node[] (the template list; makes Meeting notes, Project brief and Weekly review in a "Templates" folder, only the ones missing, only when asked) |
| create_from_template | templateId, spaceId, parentId, title (null = template title), date `YYYY-MM-DD`, time `HH:MM` | Node (copy of the page and its children at the end of the place; `{{date}}`, `{{time}}`, `{{title}}` filled in titles and bodies; the copy is not a template) |
| open_daily_note | spaceId, date, time | `{ node, created }` (page titled `date` in the top-level "Journal" folder of the space; folder and page made when missing; uses a template named "Daily" when there is one) |
| trash_node | id | void |
| restore_node | id | Node |
| list_trash | spaceId | Node[] (trashed roots, newest first) |
| set_locked | id, locked | Node |
| set_layout | id, layout | Node |
| list_versions | pageId | PageVersion[] (newest first) |
| get_version | id | { id, page_id, title, content } |
| restore_version | id | Page |
| get_page | id | { id, title, content } |
| get_backlinks | pageId | { items: { node: Node, snippet: string }[], more: bool } (live pages in any space that link to this page, newest 200 at most; snippet = text of the linking line, 140 chars) |
| save_page | id, content | void |
| save_attachment | RAW body = file bytes; headers `x-file-name` (encodeURIComponent), `x-file-type` (mime) | Attachment |
| get_attachment | id | Attachment |
| data_dir | - | string (absolute app data folder) |
| export_all_markdown | - | `{ path, pages, files, skipped }` or null (cancelled). Save dialog, zip with a folder per space, the tree as folders, pages as .md, attachments in `attachments/` next to the pages with relative links (images png/jpg/jpeg/gif/webp/svg as `![caption or name](attachments/x.png)`, other files as `[📎 name](attachments/x.pdf)`; the MCP/agent markdown keeps `[📎 name](attachment:<id>)`), standalone files included |
| pick_import_source | kind `"folder"\|"zip"\|"markdown"` | `{ name }` or null (cancelled). Open dialog; the picked path stays in Rust, the webview never sends a path |
| run_import | spaceId (null = new space), newSpaceName | `{ space_id, pages, files, links_resolved, links_unresolved, skipped }`. Imports the picked folder / Obsidian vault / Notion Markdown & CSV zip / .md file (`crates/folio-import`) off the UI thread; emits `import-progress` `{ done, total }`. Folders → folders, .md → pages (title = leading `# heading`, else file name without Notion's 32-hex id), a Notion page folder merges under its page, referenced files → attachments, other files → file nodes, levels past 8 flatten into the 8th, front matter → a yaml code block, `[[Page]]` / `[[Page\|alias]]` / `[[Page#h]]` / relative `.md` links → `folio://page/<id>`, `![[file]]` → attachment blocks, unresolved links stay as written. Hidden folders (.obsidian, .git, .trash) skipped; unsafe paths refuse the import, symlinks and files over 200 MB are skipped; caps 5 GB total, 50 000 entries. On failure what was made is trashed (a new space is removed) |
| backup_now | - | path or null. Zip of `folio.db` (SQLite VACUUM INTO copy, never the live file) + `files/` |
| pick_backup_to_restore | - | `{ path, files, bytes }` or null. Checks the zip: only `folio.db` and `files/<sha256>.<ext>`, no path tricks, size caps |
| restore_from_backup | path | void. Re-checks, saves a safety backup in `<app data>/safety-backups/` (newest 3), restores files then the database; the app then asks for a restart |
| restart_app | - | void |
| get_auto_backup / choose_auto_backup_folder / set_auto_backup_enabled | - / - / enabled | `{ enabled, folder, last_backup }`. Off by default; weekly (checked 60 s after start and daily); keeps the newest 5 `folio-auto-backup-<date>.zip` in the chosen folder and touches nothing else. Settings in `<app data>/backup-settings.json` |
| get_quick_capture / set_quick_capture | - / enabled, shortcut | `{ enabled, shortcut, space_id: number \| null, page_name: string, error: string \| null }`. `shortcut` is an app combo (`Mod+Shift+Space`, same words as the in-app shortcuts). Saved in `<app data>/quick-capture.json` (default on, `Mod+Shift+Space` = Cmd+Shift+Space on macOS, Ctrl+Shift+Space elsewhere). `set` refuses a shortcut with fewer than two modifier keys unless it is one modifier plus Space or F1-F12 (so plain typing and Cmd+C are never taken over). If the system or another app already owns the shortcut, `set` still saves and returns `error` (the app keeps running, nothing is registered) |
| set_capture_target | space_id: number \| null, page_name | Same view as `get_quick_capture`. Saves the capture target in `quick-capture.json` (`space_id` null = not chosen yet; a blank `page_name` becomes "Inbox", cut to 100 characters) |
| capture_to_inbox | text | void. Appends the text as new blocks at the BOTTOM of the capture page (see the Inbox rule: the chosen space and page name, default "Inbox") |
| hide_quick_capture | - | void. Hides the quick capture window |
| folio_mcp_path | - | string (folio-mcp next to the app binary; in dev builds target/release then target/debug) |
| list_agent_threads / get_agent_thread / save_agent_thread / delete_agent_thread | - / id / thread / id | JSON files in `<app data>/agent-threads/` (`{ id, title, agent, model, session_id, updated_at, messages }`). Deleting also closes the thread's agent |
| agent commands | see "Agents" below | list_agents, save_agent_secret, clear_agent_secret, start_session, send_prompt, cancel, set_option, set_access_mode, respond_permission, authenticate, close_session |

Errors are plain strings.

## Background, quick capture, Dock
- Quick capture window: label `capture` (520x180, centered, always on top, no title bar, hidden from the taskbar), address `index.html?capture=1`. Opened by the global shortcut or the tray item "Quick capture" (the tray item works even when the shortcut is off). Built on first use, then hidden and shown again; it hides when it loses focus. It is not wrapped in the PIN gate because it shows no notes: only a text box, cleared at every open. Enter or Cmd/Ctrl+Enter saves, Shift+Enter is a new line, Esc closes. After a save it shows "Saved" for under a second, then hides.
- Inbox rule (`Store::append_to_capture_target`, `append_to_inbox` is the same with the defaults): the capture page is the live top-level page whose title equals the saved page name (default "Inbox") in the saved target space. The target is set in Settings > General > Quick capture ("Save to space" dropdown and "Page name"). While no space is saved, the settings screen shows the currently active space and saves it the first time that screen opens; a saved space that was deleted, or none saved, falls back to the FIRST space (lowest position). The page is created when missing (a trashed one does not count). Each capture is parsed as markdown and added as new blocks at the END of the page; existing blocks are never changed. A locked Inbox refuses the capture ("This page is locked in Folio Note") and the window stays open with the text. Empty text and text over 50 000 characters are refused. Works while the app is PIN locked: it is write-only, nothing is read back.
- The shortcut is registered by Rust (`tauri-plugin-global-shortcut`) at startup, before any window loads, so it works with the app hidden in the tray. The frontend only changes it from Settings > General > Quick capture. The plugin's JavaScript permissions are not granted to any window.
- Windows and Linux: `tauri-plugin-single-instance` is registered first. A second launch shows and focuses the main window; its arguments and folder are ignored.
- macOS Dock: the app uses the Accessory policy (no Dock icon, no app menu) while the main window is hidden in background mode, including a `--hidden` start, and the Regular policy whenever the main window is shown (tray Open, Dock reopen, quick open). The rule is `dock_policy` in `src-tauri/src/background/rules.rs`.

## Frontend files and owners
- `src/lib/**`, `src/stores/**`, `src/app/**`, `src/main.tsx`, `src/styles.css` — shared. State lives in Zustand stores in `src/stores/`.
- `src-tauri/**` — backend.
- `src/features/editor/**` — `<PageEditor pageId />`. Opens files through `useViewerStore`.
- `src/features/sidebar/**` — `<Sidebar />`, reads the stores.
- `src/features/viewers/**` — `<AttachmentViewer />` (full-window viewer, `useViewerStore.expand`) and `<ViewerBody />` (renders a file inside any container).
- `src/features/split-view/**` — `<SplitView main />`: main page plus an optional side pane of page/file tabs, state in `usePanesStore`. `useViewerStore.open` / `openById` open a file as a side tab.
- `src/features/agent-panel/**` — the right panel. It drives the user's own agent (Claude Code through the Claude Agent SDK, Gemini CLI over ACP) with Folio Note's MCP server attached. State in `agent-store`, `agent-prefs-store`, `agent-context-store`. Backend in `src-tauri/src/agents/` and `crates/folio-agent*`; the contract is "Agents" below.
- `src/features/page-menu/**` — the page "…" menu (`<PageMenu node at variant>`), Move to picker, Trash view, version history, page shortcuts (⌘D, ⌘⇧R, ⌘⇧P, ⌘⇧↵, ⌘⌥L). `src/features/editor/page-header/**` — breadcrumb, edited time, copy link, star, "…".
- `src/features/templates/**` — template list store (`useTemplatesStore`); "Use as template" is in the page menu. `src/features/new-item/from-template/**` — the "New page from template…" picker (⌘⌥N, sidebar menu). `src/features/daily-note/**` — ⌘⇧D and the sidebar "Today" row open today's page in "Journal"; journal pages get previous/next day arrows in the page header. Both shortcuts are rebindable in Settings.
- `index.html?page=<id>&space=<id>` opens a window (label `page-*`) that shows only that page. Two windows editing the same page: the later save wins.
- The window has `dragDropEnabled: false`, so files dropped from Finder reach the page as normal HTML drops.

## Agents
Folio Note runs the agent the user already has and pays for: their own login, subscription, settings and newest models. Folio Note picks nothing for them; models, modes and efforts come from the agent at runtime.

- Claude Code: `agent-helpers/claude` (TypeScript on the official Claude Agent SDK, run by Bun) drives the user's `claude` binary (env `FOLIO_CLAUDE_PATH`). The user's user/project/local settings load; the `claude_code` system prompt gets Folio Note's short prompt appended.
- Antigravity (catalog id `gemini`): `agy acp` (Antigravity CLI) through Folio Note's generic ACP client (`crates/folio-agent-acp`), using the user's own Google login (`agy login` or Continue with Google) with no API key setup. Folio Note's prompt goes in front of the first message of a new session.
- More ACP agents (Cursor `cursor-agent acp`, OpenCode `opencode acp`, …) are one catalog entry each in `crates/folio-agent/src/catalog.rs`; nothing else changes. The ACP client was checked against `cursor-agent acp`.
- Every session gets one MCP server, `folio` = `folio-mcp --data-dir <app data>`. The agent works in `<app data>/agent-threads/work/<threadId>/`; ACP file reads/writes outside it are refused; ACP terminals are not offered.
- Permission mode (`AccessMode`: `auto` | `manual` | `accept_edits` | `plan` | `bypass`), one picker in the composer footer, in this order: Auto "Runs what it judges lower-risk, blocks the rest, rarely asks", Manual "Asks before edits and most commands", Accept edits "Edits and deletes notes without asking", Plan "Explores and presents a plan before editing", Bypass permissions "Runs even dangerous commands without asking". Kept per thread (`access_mode` in the thread file) and as the default for new threads (`agent-prefs-store.accessMode`; Bypass never becomes the default). The old notes switch migrates: on → Accept edits, off → Manual. The first Bypass pick of an app run asks first ("Bypass permissions lets the agent run any command on your Mac without asking. Turn on?"); Cancel keeps the old mode. Folio Note's rule (`decide_tool` in `folio-agent-protocol`, mirrored in the helper's `access.ts`): Folio Note read tools are always allowed. Folio Note write tools: Manual asks, Accept edits and Auto allow (except `attach_file` and batches holding it, which ask), Plan denies, Bypass allows. Other tools by kind: Manual asks; Accept edits allows read/search/think and edit/delete/move, asks the rest; Auto allows read/search/think, denies execute/fetch/edit/delete/move without asking ("Auto mode in Folio Note blocks…"), asks the rest; Plan allows read/search/think, denies edit/delete/move/execute ("Plan mode is on in Folio Note…"), asks the rest; Bypass allows all. A denial sends `permission_auto_denied`. Write tools: create_page, create_folder, create_file, write_file, update_page, append_to_page, edit_page, edit_lines, insert_lines, delete_lines, replace_section, set_task, edit_table_cell, rename_node, move_node, duplicate_node, attach_file, trash_node, restore_node, batch. Read tools: list_spaces, list_tree, list_trash, search, grep, read_page, read_file, page_outline. Page versions and the changes bar (Revert all, Keep all, per-item Revert/Keep, per-page block diff with per-block Revert; reviewed items saved per reply in `folio-agent-review`) work in every mode. Claude: the SDK's `permissionMode` (Auto `auto`, Manual `default`, Accept edits `acceptEdits`, Plan `plan`, Bypass `bypassPermissions`, started with `allowDangerouslySkipPermissions` so the mode can change mid-session through `setPermissionMode`); Folio Note's rule runs in `canUseTool` and in a PreToolUse hook on `mcp__folio__*`; when Claude Code has no auto mode, Auto keeps Folio Note's rule on top of `default`; approving `ExitPlanMode` or a mode change Claude Code reports (`status.permissionMode`) moves the thread to that mode. ACP: the agent's mode option (category `mode`) is matched by id/name (default/ask → Manual, accept-edits/acceptEdits → Accept edits, auto, plan, bypassPermissions/yolo → Bypass) and set with the mode; modes it lacks come back in `access_modes` without them and show disabled "Not supported by <agent>" (Manual is always offered; an agent with no mode option gets all five from Folio Note's rule alone); a refused or missing mode at start falls back to Manual; the agent switching its own mode moves Folio Note with it. Claude's question forms (AskUserQuestion) are declined and Claude is told to ask in the chat.

### Agent commands (camelCase args; one agent session per thread)
| command | args | returns |
| --- | --- | --- |
| list_agents | - | AgentStatus[] `{ id: "claude"\|"gemini", name, description, transport: "claude_sdk"\|"acp", found, path, version: string\|null, ready, problem: string\|null, install: { label, command, recommended }[], login_command, setup, docs_url, secrets: { name, set }[] }` |
| save_agent_secret / clear_agent_secret | name, value / name | void. Only names an agent lists. Owner-only files in `<app data>/agent-secrets/`, given to the agent as env vars |
| start_session | agent, threadId, accessMode, events: Channel&lt;AgentEvent&gt; | SessionInfo. Starts (or restarts) the thread's agent; resumes the thread file's `session_id` when its `agent` matches. Claude's first start can take a few seconds (up to 90 s) |
| send_prompt | threadId, text, attachments?: Attachment[], events: Channel&lt;AgentEvent&gt; | void. The channel replaces the session's channel; the turn streams there. One turn at a time, 100 000 chars max of text. Attachments are checked again in Rust (see Attachment) and refused, never dropped, when invalid or when the agent's `prompt_support` lacks the kind |
| cancel | threadId | void. The turn ends as `cancelled`; waiting permissions are withdrawn. An ACP agent that ignores it for 10 s is stopped |
| set_option | threadId, optionId, value | SessionInfo (value must be one of the option's `values`) |
| set_access_mode | threadId, mode | SessionInfo (applies from the next tool call; errors "Not supported by <agent>" when the mode is not in `access_modes`) |
| respond_permission | threadId, requestId, optionId | void (optionId from the request's `options`) |
| authenticate | threadId, methodId | SessionInfo. ACP sign-in methods from `auth_methods`; for Claude it errors with "run `claude` in Terminal and use /login" |
| close_session | threadId | void |

### Agent types
- SessionInfo `{ agent, session_id: string|null, options: AgentOption[], auth_methods: { id, name, description? }[], commands: { name, description? }[], needs_sign_in, prompt_support: { images, pdfs }, access_mode, access_modes: AccessMode[] }`. Save `session_id` into the thread file; `session_started` tells when it changes. `commands` are the agent's own slash commands (ACP `available_commands_update`; Claude `supportedCommands()` and `commands_changed`). A prompt that starts with `/name` is sent as plain text with no page context, and on ACP the Folio Note instructions wait for the next normal message. When the agent has no `compact`, the panel offers Folio Note's own `/compact`: it asks the agent for a summary, clears the thread's `session_id`, starts a fresh session and puts the summary in front of the next message. `prompt_support`: Claude is always `{ images: true, pdfs: true }`; an ACP agent gets `images` from its initialize `promptCapabilities.image` and `pdfs` from `promptCapabilities.embeddedContext`.
- Attachment `{ kind: "image"|"pdf"|"text", name, media_type, data }`. `image`: `media_type` png/jpeg/gif/webp, `data` base64, at most 5 MB (the panel shrinks screenshots to 2000 px on the long side). `pdf`: `application/pdf`, base64, at most 20 MB. `text` (a long paste, over 30 lines or 2000 chars): `text/plain`, `data` is the text, at most 200 000 chars. At most 10 per message and 24 MB together; `name` at most 200 chars and never a path. The first bytes must match `media_type` (magic bytes), in the panel and again in Rust. Nothing is written to disk; the thread file keeps only `{ kind, name, size, lines?, thumbnail?, preview? }` per attachment (a 160 px JPEG thumbnail for images, the first 500 chars of a paste). Claude gets them as user-message content blocks before the text (`image` / `document` base64 / `text` wrapped in `<pasted_text>`); ACP gets `image { mimeType, data }`, `resource { uri: "folio-attachment://<n>/<name>", mimeType, blob }` and `text` blocks between Folio Note's first-message instructions and the text. With only attachments and no text, the text sent is "Please look at the attached files."
- AgentOption `{ id, name, description?, category: "model"|"mode"|"thought_level"|"other", current, values: { id, name, description? }[] }`. Claude: `model`, `thought_level` (only when the model has efforts; `default` first); its permission mode is `access_mode`, not an option. ACP: the agent's `configOptions`, or its legacy models/modes as `model` / `mode`.
- ToolCard `{ id, title, kind, status: "pending"|"running"|"completed"|"failed"|"declined", input?, output?, folio_tool? }`. `kind`: read, edit, delete, move, search, execute, think, fetch, other. The same `id` comes again with a newer status/output.
- AgentEvent, tagged by `type`:
  - `session_ready { session }` once after start; `session_updated { session }` when options, commands or the current mode change; `session_started { session_id }`.
  - `turn_started`; `message_delta { item_id, text }` and `thought_delta { item_id, text }` (append to that item; a new `item_id` is a new bubble); `tool { tool }`; `plan { steps: { text, status: "pending"|"in_progress"|"completed" }[] }`; `usage { usage: { input_tokens?, output_tokens?, cost_usd?, context_used?, context_size? } }`.
  - `permission_requested { request: { request_id, tool, options: { id, name, kind: "allow_once"|"allow_always"|"reject_once"|"reject_always" }[] } }`, answered with respond_permission. `permission_auto_denied { tool, reason }` (the permission mode refused it).
  - `notice { text }`; `compacted` when the agent compacted its own context (Claude: the SDK `compact_boundary` message); `setup_needed { issue: { kind: "not_installed"|"sign_in"|"update"|"account"|"config"|"other", message, action? } }`.
  - `turn_ended { end: { status: "completed"|"cancelled"|"failed"|"refused"|"max_tokens", message?, seconds, steps } }`; `exited { reason }` (the agent process ended; call start_session again).
