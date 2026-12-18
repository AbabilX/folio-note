# Cairn contract (frontend <-> Rust)

Shared by every part of the app. Change it only together with both sides.

## Rules
- Offline only. No network call, no CDN, no remote font. Everything bundled.
- Open source: never commit a credential, key, token, `.env` or user database. There is no Cairn cloud.
- Every source file under 200 lines. Small focused files.
- Bangla must render well: font "Noto Sans Bengali" (bundled via @fontsource), never letter-spacing on user text.

## Data
- Space: `{ id: number, name: string, icon: string, position: number }`
  - First open seeds one space: "Home" (🏠). People make every other space themselves. The last space cannot be deleted.
- Node (tree item inside a space): `{ id, space_id, parent_id: number|null, kind: "folder"|"page"|"file", title, icon, position, attachment_id: string|null, updated_at: number }`
  - parent may be a folder or a page (Notion style). Never a file. Never a node of another space. Never itself or a descendant.
  - deleting a node deletes its whole subtree.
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
| list_nodes | spaceId | Node[] (no page bodies) |
| create_node | spaceId, parentId (null = root), kind, title, attachmentId (null unless kind=file) | Node |
| rename_node | id, title, icon | Node |
| move_node | id, parentId, index | void |
| delete_node | id | void |
| get_page | id | { id, title, content } |
| save_page | id, content | void |
| save_attachment | RAW body = file bytes; headers `x-file-name` (encodeURIComponent), `x-file-type` (mime) | Attachment |
| get_attachment | id | Attachment |
| data_dir | - | string (absolute app data folder) |

Errors are plain strings.

## Frontend files and owners
- `src/lib/**`, `src/stores/**`, `src/app/**`, `src/main.tsx`, `src/styles.css` — shared. State lives in Zustand stores in `src/stores/`.
- `src-tauri/**` — backend.
- `src/features/editor/**` — `<PageEditor pageId />`. Opens files through `useViewerStore`.
- `src/features/sidebar/**` — `<Sidebar />`, reads the stores.
- `src/features/viewers/**` — `<AttachmentViewer />` (full-window viewer, `useViewerStore.expand`) and `<ViewerBody />` (renders a file inside any container).
- `src/features/split-view/**` — `<SplitView main />`: main page plus an optional side pane of page/file tabs, state in `usePanesStore`. `useViewerStore.open` / `openById` open a file as a side tab.
- The window has `dragDropEnabled: false`, so files dropped from Finder reach the page as normal HTML drops.
