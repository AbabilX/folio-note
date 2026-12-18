# Cairn contract (frontend <-> Rust)

Shared by every part of the app. Change it only together with both sides.

## Rules
- Offline only. No network call, no CDN, no remote font. Everything bundled.
- Open source: never commit a credential, key, token, `.env` or user database. There is no Cairn cloud.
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
  - locked: a locked page refuses body saves, renames and every MCP write (update/append/edit/attach/rename/move) with "This page is locked in Cairn". The app can still move, star and trash it.
  - layout: per-page JSON `{ font: "default"|"serif"|"mono", small: bool, full: bool }` ("" = default), max 500 chars. Overrides the global editor settings on that page only.
- Page version: `{ id, page_id, title, source: "you"|"agent", created_at }` (body via get_version). Saved on a page save when the newest version is 10+ minutes old, always before and after an MCP write, and before a restore. Empty bodies and unchanged bodies are not saved. Newest 100 per page are kept.
- Page links: `cairn://page/<id>`; clicking one inside a page opens that page.
- Page body: TipTap JSON, stored as a string, max 5 MB. `{ id, title, content: string }` ("" = empty page).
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
| move_node | id, parentId, index | void |
| delete_node | id | void (delete forever) |
| set_favorite | id, favorite | Node |
| duplicate_node | id | Node (copy right below, "<title> (copy)", whole subtree, files share attachments) |
| trash_node | id | void |
| restore_node | id | Node |
| list_trash | spaceId | Node[] (trashed roots, newest first) |
| set_locked | id, locked | Node |
| set_layout | id, layout | Node |
| list_versions | pageId | PageVersion[] (newest first) |
| get_version | id | { id, page_id, title, content } |
| restore_version | id | Page |
| get_page | id | { id, title, content } |
| save_page | id, content | void |
| save_attachment | RAW body = file bytes; headers `x-file-name` (encodeURIComponent), `x-file-type` (mime) | Attachment |
| get_attachment | id | Attachment |
| data_dir | - | string (absolute app data folder) |
| detect_agents | - | { name, path, found }[] for claude, gemini, codex, cursor-agent (PATH plus ~/.local/bin, /opt/homebrew/bin, /usr/local/bin, ~/.bun/bin, ~/.npm-global/bin) |
| cairn_mcp_path | - | string (cairn-mcp next to the app binary; in dev builds target/release then target/debug) |
| run_agent | request { threadId, agent: "claude"\|"gemini", prompt, model, effort, allowWrites, sessionId }, events: Channel | void; streams `{ kind: started\|text\|tool_use\|tool_result\|error\|done }` (see agent-panel/model/types.ts). One run per thread, 10 min limit, killed if silent for 60 s |
| stop_agent | threadId | void |
| list_agent_threads / get_agent_thread / save_agent_thread / delete_agent_thread | - / id / thread / id | JSON files in `<app data>/agent-threads/` |

Errors are plain strings.

## Frontend files and owners
- `src/lib/**`, `src/stores/**`, `src/app/**`, `src/main.tsx`, `src/styles.css` — shared. State lives in Zustand stores in `src/stores/`.
- `src-tauri/**` — backend.
- `src/features/editor/**` — `<PageEditor pageId />`. Opens files through `useViewerStore`.
- `src/features/sidebar/**` — `<Sidebar />`, reads the stores.
- `src/features/viewers/**` — `<AttachmentViewer />` (full-window viewer, `useViewerStore.expand`) and `<ViewerBody />` (renders a file inside any container).
- `src/features/split-view/**` — `<SplitView main />`: main page plus an optional side pane of page/file tabs, state in `usePanesStore`. `useViewerStore.open` / `openById` open a file as a side tab.
- `src/features/agent-panel/**` — the right panel. It drives the user's own agent CLI with only the cairn MCP server attached (read tools only unless "Let the agent change my notes" is on). State in `agent-store`, `agent-prefs-store`, `agent-context-store`. Backend in `src-tauri/src/agent_runner/`.
- `src/features/page-menu/**` — the page "…" menu (`<PageMenu node at variant>`), Move to picker, Trash view, version history, page shortcuts (⌘D, ⌘⇧R, ⌘⇧P, ⌘⇧↵, ⌘⌥L). `src/features/editor/page-header/**` — breadcrumb, edited time, copy link, star, "…".
- `index.html?page=<id>&space=<id>` opens a window (label `page-*`) that shows only that page. Two windows editing the same page: the later save wins.
- The window has `dragDropEnabled: false`, so files dropped from Finder reach the page as normal HTML drops.
