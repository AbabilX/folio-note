# Folio Note contract (frontend <-> Rust)

Shared by every part of the app. Change it only together with both sides.

## Rules
- Offline only. No network call, no CDN, no remote font. Everything bundled. Four exceptions, all off until the user turns them on: OpenRouter with their own key and ChatGPT with their own plan (see "Agents"; without a saved key or sign-in Folio Note never contacts them), and the optional AbabilX sign-in (see "Account"; signed out Folio Note never contacts it), and one page at a time when the person presses Share or opens a shared link (see "Share by link").
- Open source: never commit a credential, key, token, `.env` or user database. There is no Folio Note cloud: signing in only shows who the user is, and lets them share a page by link.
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
- Page properties: `{ tags: string[], status: ""|"todo"|"doing"|"done", date: string|null, url: string|null }`. Pages only. Own tables (`page_properties`, `page_tags`), so Node and the page body are unchanged. A page without a row has empty properties.
  - tags: at most 20 per page, 1 to 40 characters each. Trimmed, one leading `#` dropped, inner spaces collapsed; commas, line breaks, control and invisible characters are refused. Same tag in other letter case = same tag (Unicode lowercase); the first spelling in the page wins and order is kept.
  - date: a real calendar day, `YYYY-MM-DD`, year 1900 to 2999. url: http or https only, at most 2000 characters, no spaces or control characters.
  - A change is partial: a field that is left out stays; `[]`, `""` or null clears it. It is all or nothing, refused on a locked page, and updates `updated_at`. Duplicates and pages from a template copy the properties; trashed pages drop out of tag lists and searches and return on restore.
  - Tags have no stored colour: `src/lib/tag-color.ts` picks one of 8 from the tag key, so one tag has one colour everywhere. Agent tools: `set_properties`, `list_tags`, `find_pages`.
- Database: a page with a row in the `databases` table; its live child pages are its rows. The page itself, its body and Node are unchanged, so an older app version shows plain pages. Own tables: `databases`, `database_fields`, `database_values`, `database_views` (all cascade on delete).
  - Field: `{ id, database_id, name, kind: "text"|"number"|"select"|"multi_select"|"date"|"checkbox"|"url", options: { id, name, color }[], position }`. At most 50 per database, names 1 to 60 characters, unique without letter case. Options only on select kinds: at most 100, names 1 to 40 characters, own id from 1 up, one of the 8 colour names. Field ids are never reused.
  - Value: text by kind (text at most 2000 characters; number a plain decimal, stored without extra zeros; option id; JSON list of option ids; `YYYY-MM-DD`; `1`; http or https link). Empty = no stored value. Control characters (except a line break in text) and direction overrides are refused.
  - View: `{ id, database_id, name, kind: "table"|"board"|"calendar"|"gallery"|"list", config, position }`. At most 30, the last one cannot be deleted. `config` is a JSON object of at most 20 000 characters; Rust checks only that, the app cleans it on read. A field is named `f:<id>` inside it.
  - Row in a snapshot: `{ node, tags, status, date, url, values: { [fieldId]: string }, preview (first 140 characters of the body text), image (attachment id of the first image block, or null) }`.
  - A page moved out keeps its values and shows them again when it returns. Duplicating a row copies its values; duplicating a database (or using one as a template) makes new fields and views and changes `f:<id>` in values and configs to the new ids. A locked database refuses field and view changes but its unlocked rows still take values. Removing an option clears it from every row, locked and trashed ones too. A restore drops damaged parts and leaves at least one view.
- Dates in text: `@YYYY-MM-DD` (real date, 1900-2999) is a date only in plain text: not in code, code blocks or links. The character before `@` must not be a letter, mark, digit or one of `_ . @ / \ : # = ? & % + -`. The character after the date must not be a letter, mark, digit, `_`, `@`, or `-` followed by a digit. It stays plain text in the page and in markdown; the editor only draws it as a chip.
- Page links: `folio://page/<id>`; clicking one inside a page opens that page.
- Page body: TipTap JSON, stored as a string, max 5 MB. `{ id, title, content: string }` ("" = empty page).
- Page markdown (what agents read and write; TipTap `@tiptap/markdown` and `crates/folio-markdown` agree, checked by the golden fixtures):
  - Reading only, in `folio-markdown` (never written back): `<summary>` may sit on the next line and `<details open>` works; `> [!TIP]`-style GitHub and Obsidian callouts map onto the callout icons, a title becomes bold first text, a foldable one (`-` or `+`) becomes a toggle, unknown types stay quotes; footnote definitions stay readable text. Code and math are never touched. Plain style tags in a summary (`<b>`, `<strong>`, `<h3>` …) are left out. The editor reads pasted markdown the same way: the names in `callout-node/named-callout.ts` and `to_doc/dialect/callouts.rs` must stay the same.
  - Toggle (`details` = `detailsSummary` + blocks): `<details><summary>Title</summary>`, blank line, content, blank line, `</details>`. Summary is plain text (`&amp; &lt; &gt;` escaped). Open/closed is view-only; toggles nest and may sit in lists and quotes.
  - Math: inline `$x^2$` (`mathInline`, attr `latex`), block `$$` on its own lines (`mathBlock`). A paragraph that is only `$$…$$` is a block. A literal dollar is written `\$`. Rendered with KaTeX (`trust: false`); bad TeX shows its source in red.
  - Diagram: a ```` ```mermaid ```` code block. Drawn by Mermaid (lazy loaded, `securityLevel: "strict"`), source behind "Edit source".
  - Columns (`columns` = 2–3 `column`, each blocks; top level only): `::::columns`, then per column `:::column` … `:::`, then `::::`. Other counts or an unclosed layout stay plain text. Text lines starting `:::` are written `\:::`.
  - Colours: `<span data-color="red">text</span>` (`textColor` mark) and `<mark data-color="yellow">text</mark>` (`highlight` with `color`; plain `==text==` has `color: null`). Colours: gray, brown, orange, yellow, green, blue, purple, red. Any other tag, colour or attribute is plain text, never HTML.
  - Tables: GFM pipe tables; the first row is the header row. Cell attrs in the page JSON: `colspan`, `rowspan`, `colwidth` (px list, set by dragging a column border, min 120 px), `align` (`left`|`center`|`right`|null), `background` (one of the colour names above, or null; other values are not drawn). Markdown keeps only text and one alignment per column (`:---`, `:---:`, `---:`, taken from the first cell in that column that has one, the same in TipTap and Rust). Column widths, cell backgrounds, per-cell alignment, a header column (first cell of every row is `tableHeader`) and merged cells are JSON only: they survive edits that do not touch the table, and are dropped when an agent rewrites the table's lines. A merged cell is written once and the row padded.
- Attachment: `{ id: string (sha256 hex), name, mime, size, kind: "image"|"pdf"|"sheet"|"other", path: string (absolute file path) }`
  - Stored once at `<app data>/files/<sha256>.<ext>`, same bytes = same id. Max 200 MB. `files/.unsaved/` holds empty marks for files an unfinished atomic batch wrote; only marked files may be removed, never a file just because no record names it.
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
| get_page_properties | pageId | PageProperties |
| set_page_properties | pageId, change (only the fields to change) | PageProperties |
| list_tags | spaceId (null = every space) | { tag, count }[] |
| find_pages | tag, status, spaceId (each may be null) | Node[] (live pages, newest edited first) |
| list_databases | - | number[] (page ids of live databases) |
| create_database | spaceId, parentId, title | Node (page + one "Table" view) |
| make_database | pageId | Node (an unlocked page becomes a database; already one = no change) |
| get_database | pageId | `{ node, fields, views, rows }` (rows in tree order; runs off the UI thread) |
| get_row_fields | pageId | `{ database, fields, values }` or null when the page is not a row |
| set_row_value | pageId, fieldId, value (null or "" clears) | void |
| add_database_field | databaseId, name, kind | DatabaseField |
| update_database_field | id, name, options (the whole list) | DatabaseField |
| move_database_field / delete_database_field | id, index / id | void |
| add_database_view | databaseId, kind, name, config | DatabaseViewInfo |
| update_database_view | id, name, config | DatabaseViewInfo |
| move_database_view / delete_database_view | id, index / id | void |
| list_page_tasks | spaceId (null = every space) | TaskEntry[] `{ page, index, text, done, date }` |
| set_page_task | pageId, index, text, done | void |
| set_page_task_date | pageId, index, text, date (null removes it) | void |
| add_page_task | spaceId, text, date | TaskEntry |
| save_page | id, content, expected (body the editor last saw, or null) | null when saved. If the stored body is no longer `expected`, nothing is saved and the stored body comes back. With `expected` null it always saves and keeps the replaced body in the page history |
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

## Account (optional AbabilX sign-in)
Code: `crates/folio-account` (everything), `src-tauri/src/commands/account.rs`, `src/features/account`. It learns who the user is and nothing else; no note, title, setting or file is sent by it.

| command | args | returns |
| --- | --- | --- |
| account_status | - | AccountStatus (from this computer only) |
| account_sign_in | - | AccountStatus after the browser is back; fails with `unavailable`, `cancelled`, `too_late` (5 minutes), `no_browser`, `refused`, `unreachable` or `not_saved` |
| account_open_again | - | boolean (the waiting sign-in's page, once more) |
| account_cancel | - | void |
| account_refresh | - | AccountStatus (asks the server; does nothing when signed out) |
| account_sign_out | - | `{ reached_server }` (signed out here at once, then the server is told). When ChatGPT is signed in too, the panel first asks: both, only AbabilX, or cancel |
| account_forget | - | void (removes what is left of an ended sign-in) |

- AccountStatus: `{ available, state: "signed_out"|"signed_in"|"ended", name, username, picture: data URL|null }`. `available` is false in a build without the three `FOLIO_ACCOUNT_*` values (`.env.example`); the screen then shows no sign-in.
- The way: authorization code with PKCE (S256) and state, in the user's own browser. It comes back to `http://127.0.0.1:<port the system picks>/oauth`, open for that one sign-in. A visit without the right state changes nothing.
- The server is asked only when signing in or out, at app start while signed in, and when Settings → Profile opens while signed in. No internet, 429 and 5xx never sign anyone out; only `invalid_grant` does, and then the tokens are deleted and the state is `ended`.
- Tokens live in `<app data>/account.key`, readable by the owner only. They never reach the webview, the MCP server (`attach_file` refuses `.key` files), backups, exports, logs or error texts. A new field with a token must not derive `Debug`.
- The picture is fetched over https without a token, at most 2 MB, png, jpeg, gif or webp by its first bytes, and kept as `<app data>/account-picture`.

## Share by link
The server side and the document are in `ababilx/FOLIO_SHARE.md`. Code: `crates/folio-share` (all network work, files, EXIF), `src-tauri/src/shares`, `src/features/share`, `src/features/open-shared`. Errors are the words of `folio_share::Problem`.

| command | args | returns |
| --- | --- | --- |
| share_ready | - | `{ share, open }`: `share` needs the `FOLIO_ACCOUNT_*` values and `FOLIO_SHARE_CDN_URL`, `open` only the API address and `FOLIO_SHARE_CDN_URL` |
| share_link | pageId | LiveLink or null (from this computer only) |
| share_preview | page | `{ files, bytes, too_large: [{ name, size }], too_many, too_much }`, asks nobody |
| share_send | pageId, title, page, days: 7, 15 or null | LiveLink. With days it makes the link, with null it updates the one there is |
| share_set_days / share_turn_off | pageId, days / pageId | LiveLink / void |
| share_cancel | - | void (stops what is sent or fetched) |
| take_shared_link | - | the code Folio Note was opened with, once, or null |
| look_at_shared | link (code or pasted link) | `{ title, owner, files, bytes, page }`, saves nothing |
| save_shared | spaceId, page | Node. One new page with all its files, or nothing |
| close_shared | - | void |

- LiveLink: `{ url, days, updated_at, expires_at }` in milliseconds. `page` is JSON text `{ icon, layout, doc }`. Events: `share-progress` `{ page_id: number|null, done, total }` in bytes, `folio://shared-link` when a link arrived.
- The link of a page is in the table `page_shares`. It is forgotten when its end date passed or the server says `not_found`, never for `unavailable` or no internet. A copy of a page has no link. Exports never hold it.
- The token goes only to the API. Uploads, downloads and `/docs/v1/public` carry none, and no redirect is followed. Files come only from `<cdn>/docs/<name>`.
- File ids in a shared page are the hashes of the files as sent, not the local ids.
- A shared page is a stranger's data: `cleanPage` keeps only what the editor schema knows, links to notes and databases become plain text, sizes and sha256 are checked before anything is stored.
- A locked app, and a page in the Trash, share nothing. A link that arrives while the app is locked or the welcome is open waits in Rust.

## Background, quick capture, Dock
- Quick capture window: label `capture` (520x180, centered, always on top, no title bar, hidden from the taskbar), address `index.html?capture=1`. Opened by the global shortcut or the tray item "Quick capture" (the tray item works even when the shortcut is off). Built on first use, then hidden and shown again; it hides when it loses focus. It is not wrapped in the PIN gate because it shows no notes: only a text box, cleared at every open. Enter or Cmd/Ctrl+Enter saves, Shift+Enter is a new line, Esc closes. After a save it shows "Saved" for under a second, then hides.
- Inbox rule (`Store::append_to_capture_target`, `append_to_inbox` is the same with the defaults): the capture page is the live top-level page whose title equals the saved page name (default "Inbox") in the saved target space. The target is set in Settings > General > Quick capture ("Save to space" dropdown and "Page name"). While no space is saved, the settings screen shows the currently active space and saves it the first time that screen opens; a saved space that was deleted, or none saved, falls back to the FIRST space (lowest position). The page is created when missing (a trashed one does not count). Each capture is parsed as markdown and added as new blocks at the END of the page; existing blocks are never changed. A locked Inbox refuses the capture ("This page is locked in Folio Note") and the window stays open with the text. Empty text and text over 50 000 characters are refused. Works while the app is PIN locked: it is write-only, nothing is read back.
- The shortcut is registered by Rust (`tauri-plugin-global-shortcut`) at startup, before any window loads, so it works with the app hidden in the tray. The frontend only changes it from Settings > General > Quick capture. The plugin's JavaScript permissions are not granted to any window.
- Windows and Linux: `tauri-plugin-single-instance` is registered first. A second launch shows and focuses the main window; its arguments and folder are ignored.
- macOS Dock: the app uses the Accessory policy (no Dock icon, no app menu) while the main window is hidden in background mode, including a `--hidden` start, and the Regular policy whenever the main window is shown (tray Open, Dock reopen, quick open). The rule is `dock_policy` in `src-tauri/src/background/rules.rs`.

## Tasks
- A task is page id + index (its place among all taskItems of the page, nested ones count) + text (the item's own first paragraph). A different text at that place is refused with "This task changed. Look at the page and try again."; locked pages are refused.
- A task date is the first real `@YYYY-MM-DD` (1900 to 2999) at a word edge, outside code and links. Setting replaces it or appends ` @date`; null removes it.
- The list also holds one entry with `index: null` for every live page with a status (text = title, date = page date). At most 5000 entries; open ones are kept first.
- `add_page_task` takes one line of 1 to 500 characters and puts it in the last task list at the end of the top-level page "Tasks" of the space (made when missing).
- Tasks page: sidebar row "Tasks" and Mod+Shift+T (`toggle-tasks`); it replaces the main pane, only one of Tasks and the file map is open, and selecting a page closes it. Sections: Overdue, Today, Next 7 days (1-7 days ahead), Later, No date, Done (folded, 50 most recently edited pages first). Quick add always adds to the active space; a trailing date phrase is taken as the date (single words only: today, tomorrow, yesterday, a full weekday name, আজ, কাল, পরশু, YYYY-MM-DD, or any word with `@`). A page-status entry is ticked as status `done` and unticked as `todo`.

## Database views
- Database view config (`ViewConfig`): `{ group, dateField, filters: [{ id, field, op, value }], match: "all"|"any", sorts: [{ field, direction: "asc"|"desc" }], hidden, order, widths, calculations, cardSize: "small"|"medium"|"large", wrap }`. Field refs are a built-in name or `f:<id>`. Every read is cleaned: damaged parts and refs to deleted fields are dropped. A field not in `order` shows in tables and is hidden in the other view kinds. "Next 7 days" is tomorrow to today + 7.
- Database views in the app: changing the kind of a view adds a new view with the same settings, moves it to the same place and deletes the old one, so its id changes. The last opened view of each database is kept in localStorage `folio-database-views` as `{ [databaseId]: viewId }`.
- Table keys: arrows move, Shift+arrows extend, Mod+arrows jump to the edge, Enter or typing edits, Tab and Shift+Tab move, Backspace clears, Space toggles a checkbox, Mod+Enter opens the row beside, Mod+C / Mod+X / Mod+V use tab separated text, Mod+Z and Mod+Shift+Z undo and redo. Pasted rows past the end become new rows (at most 500 in one paste).
- Typed numbers are cleaned before saving: Bangla and other digits, thousands separators and a leading currency sign become a plain decimal. Text that is not a number is refused.
- View config may hold `hiddenGroups` and `foldedGroups`: lists of `"<field ref>:<group key>"` strings (at most 200 each, left out when empty). A folded group shows folded only while it is empty.
- Board keys: arrows move the focus between cards, Mod+arrows move the card (a locked row cannot move), Enter or Space opens beside, Mod+Enter in the main pane. With a sort on, dropping changes only the group. A locked database keeps group changes but not reordering.
- Calendar keys: arrows move the day, Enter adds a row on the day, Mod+arrows on a chip move its date by a day or a week. A calendar by "Edited" cannot add or move rows.

## Agent database tools (folio-mcp)
- `read_database`, `create_database`, `add_database_row`, `set_row_values`, `add_database_field`, `update_database_field`, `delete_database_field`, `add_database_view`. Fields and options are named, never numbered; names match without letter case, and a custom field wins over a built-in of the same name. Missing select options are created; null clears. Each call is one write (`Store::in_one_write`).
- `delete_database_field` always asks for permission (with `attach_file`); its field and values are kept in the agent change record.
- In `read_database` table cells `\|` is a pipe, `\n` a line break and `\\` a backslash; option names with a comma or quote are JSON-quoted. Rows are paged (50, at most 200) and a reply stops near 200 000 bytes of rows.
- `list_tasks` shows `date YYYY-MM-DD` and takes `due` = overdue | today | week (today and 7 days) | none, with `today` (UTC when missing).

## Editor pack
- Database links: `folio://database/<id>`, optionally `?view=<viewId>`. A top-level paragraph holding only such a link is drawn as the live database (`src/features/editor/database-block/`); anywhere else it is a normal link that opens the database page. The view choice of an inline block lives in its link and is saved outside undo; a missing or unknown view means the first one. Inside its own description, its rows or pages under them the block is only a link card; a missing or trashed database shows "This database is not here any more".
- `useDatabaseIdsStore` (`{ ids, isLoaded, load }`) says which pages are databases. It loads at app start, in page windows, when the number of pages in the tree changes and on every live-sync tick. Code that creates a database or turns a page into one must call `load()`; `makeDatabase`, `createDatabase` and `turnIntoDatabase` in `src/features/new-item/create-database.ts` do.
- `<TreeNodeIcon node>` (`src/features/sidebar/tree-row/`) is the icon of a tree item everywhere: own icon, else table for a database, else page, folder or file.
- `<DatabaseView databaseId locked? inline? viewId? onView? />`: with `inline` the open view comes from `viewId` and changes are told through `onView`; without it the last view is remembered per database in localStorage. Mod+Z / Mod+Shift+Z anywhere inside `.db`, except in a typing field, undo and redo cell changes of that database.
- `buildExtensions(pickFile, pageId?)`: `pageId` is needed by the slash items that make something inside the page.
- Export of a database page (Markdown, Word, PDF) = description + a table of the first table view with its columns, filters and sorts, or every field when there is no table view.
- Callout node: attr `icon`, one of 💡 ℹ️ ✅ ⚠️ ❗ 📌 ❓ 🔥, default 💡; a missing or unknown value reads as 💡. Markdown is `> <icon> text`; U+FE0F is optional when reading; any other first emoji stays a quote. The lists in `editor/callout-node/callout-looks.ts` and `folio-markdown/src/callout_marker.rs` must stay the same. In HTML: `data-icon`, `data-look`.
- MCP `list_tree` and `read_page` mark a database with "database, N rows, use read_database"; rows are its live child pages.
- `Store::list_page_tasks` leaves out template pages and all pages below them.
Page cover: the page layout JSON may hold `cover`: `{"kind":"gradient","name":<dawn|sea|forest|lavender|peach|sand|dusk|mint|rose|slate|meadow|ember>}` or `{"kind":"image","id":<attachment id, [A-Za-z0-9_-]{1,100}>,"y":0-100}` (y = vertical object-position, default 50). The frontend ignores unknown or damaged values; the whole layout stays within 500 characters.
- Editor emoji: ":" plus two or more letters at a word start suggests emoji (English and some Bangla words); "word:" inserts an exact match; off in code and links. Recent choices are kept in localStorage `folio.recentEmoji` (30).
- Media attachments: names ending mp3, m4a, wav, ogg, aac, flac (audio) or mp4, m4v, mov, webm (video) play in the page and in the viewer through the asset protocol. `kind` stays "other" and mime is not used. CSP has `media-src 'self' asset: http://asset.localhost`. Markdown and exports keep the ordinary file link.
- Quick switcher: a query starting with ">" lists actions (`features/quick-switcher/palette`). Every `useShortcut` handler is registered in `lib/shortcuts/runners.ts`; a new shortcut appears in the palette by itself, and `shortcut-commands.ts` says when it fits.
- Elements with `data-mention-page-id` or `data-preview-page-id` inside a page editor get the hover preview card (`features/editor/page-preview`).

## Frontend files and owners
- `src/lib/**`, `src/stores/**`, `src/app/**`, `src/main.tsx`, `src/styles.css` — shared. State lives in Zustand stores in `src/stores/`.
- `src-tauri/**` — backend.
- `src/features/editor/**` — `<PageEditor pageId />`. Opens files through `useViewerStore`.
- `src/features/sidebar/**` — `<Sidebar />`, reads the stores.
- `src/features/viewers/**` — `<AttachmentViewer />` (full-window viewer, `useViewerStore.expand`) and `<ViewerBody />` (renders a file inside any container).
- `src/features/split-view/**` — `<SplitView main />`: main page plus an optional side pane of page/file tabs, state in `usePanesStore`. `useViewerStore.open` / `openById` open a file as a side tab.
- `src/features/agent-panel/**` — the right panel. It drives the user's own agent (Claude Code through the Claude Agent SDK, Gemini CLI over ACP, or OpenRouter with the user's key) with Folio Note's MCP server attached. The OpenRouter card (`setup/openrouter/`, also in Settings → Agents) has the masked key (`••••` + last 4), Test key, Replace, Remove, a searchable list of tool-capable models and Use OpenRouter. State in `agent-store`, `agent-prefs-store`, `agent-context-store`. Backend in `src-tauri/src/agents/` and `crates/folio-agent*`; the contract is "Agents" below.
- `src/features/editor/block-selection/**` — picking whole blocks. State is a ProseMirror plugin (`currentPick`, `pickedRange`), edits are pure functions that return a transaction, one undo step each. Keys while blocks are picked: arrows, Shift+arrows, Mod+A, Mod+Shift+Up/Down, Backspace/Delete, Mod+D, Tab, Enter, Escape, Mod+/ (block menu). Mod+Shift+Up/Down also moves the current block while typing. Mod+D belongs to picked blocks only while they are picked, otherwise it duplicates the page. A locked page allows picking and copying only.
- `src/features/editor/drag-handle/**` — plus button, handle, drag and drop, block menu. The handle targets list items and the content of toggles and columns, not only top-level blocks. Copied blocks carry `data-folio-blocks` in their HTML and markdown as plain text.
- PDF and Word export go through `documentForExport` (`src/features/export/readable/`): dates in words, databases inside the page as title and table, `[[toc]]` as a list. Markdown export uses `pageForExport` and keeps all of these as written.
- Audio and video: a file that is playing but has not moved for 6 seconds in a visible window is shown as a file that cannot be played.
- Agent request cards never show JSON: `batchChanges` gives one line per change and `readableInput` names the values. A step whose request has no answer yet shows a clock, not the liquid. Tables in the chat scroll sideways inside themselves.
- `src/features/page-menu/**` — the page "…" menu (`<PageMenu node at variant>`), Move to picker, Trash view, version history, page shortcuts (⌘D, ⌘⇧R, ⌘⇧P, ⌘⇧↵, ⌘⌥L). `src/features/editor/page-header/**` — breadcrumb, edited time, copy link, star, "…".
- `src/features/templates/**` — template list store (`useTemplatesStore`); "Use as template" is in the page menu. `src/features/new-item/from-template/**` — the "New page from template…" picker (⌘⌥N, sidebar menu). `src/features/daily-note/**` — ⌘⇧D and the sidebar "Today" row open today's page in "Journal"; journal pages get previous/next day arrows in the page header. Both shortcuts are rebindable in Settings.
- `index.html?page=<id>&space=<id>` opens a window (label `page-*`) that shows only that page. Two windows editing the same page: the later save wins.
- The window has `dragDropEnabled: false`, so files dropped from Finder reach the page as normal HTML drops.

## Agents
Folio Note runs the agent the user already has and pays for: their own login, subscription, settings and newest models. Folio Note picks nothing for them; models, modes and efforts come from the agent at runtime.

- Claude Code: `agent-helpers/claude` (TypeScript on the official Claude Agent SDK, run by Bun) drives the user's `claude` binary (env `FOLIO_CLAUDE_PATH`). The user's user/project/local settings load; the `claude_code` system prompt gets Folio Note's short prompt appended.
- Antigravity (catalog id `gemini`): `agy acp` (Antigravity CLI) through Folio Note's generic ACP client (`crates/folio-agent-acp`), using the user's own Google login (`agy login` or Continue with Google) with no API key setup. Folio Note's prompt goes in front of the first message of a new session.
- OpenRouter (catalog id `openrouter`, transport `openrouter`): no program; Folio Note's own small agent loop (`crates/folio-agent-openrouter`) calls `https://openrouter.ai/api/v1/chat/completions` (OpenAI-compatible, `stream: true`, `usage.include`, function tools) with the user's key and runs the same `folio` MCP server over stdio for the tools (all of its tools, as function tools; kind `read` when the tool is in the read list or has `readOnlyHint`, `delete` for trash_node, `move` for move_node, else `edit`). Every tool call goes through `decide_tool` (the same rule as above; "Always allow" only turns an Ask into Allow, never a Plan/Auto denial into Allow). Ask sends `permission_requested` with options `allow_once` "Allow", `allow_always` "Always allow", `reject_once` "Deny". `found` is always true; `ready`/`signed_in` = a key is saved; `problem` "Add your OpenRouter API key to use it." until then. The session offers all five access modes, `prompt_support { images: true, pdfs: true }`, no slash commands, and one `model` option (the saved model first, then up to 40 tool-capable models from `/models`, cached 10 minutes). Model at start: the saved model, else the newest `anthropic/claude-sonnet*`, then `anthropic/claude*`, `openai/gpt-5*`, `google/gemini*`, else the first tool model, else `anthropic/claude-sonnet-4.5`. Conversation: kept in memory and in `<work dir>/openrouter-history.json` (`{ session_id, messages }`, images/PDFs replaced by a placeholder on disk); `session_id` is `or-<16 hex>` and resuming loads that file when the id matches; the request keeps the newest whole exchanges up to 400 000 chars; tool output is cut at 20 000 chars; at most 40 model rounds per turn. Stop ends the turn as `cancelled` at once; the request thread is dropped and nothing more is sent for that turn; tool calls it cut short are answered "The user stopped this before it ran." before the next message. Timeouts: connect 15 s, read 180 s (models list 10 s). Retries: up to 2 more tries (after 1 s and 4 s) on 408/429/5xx/connection errors before any output. Errors are short and plain (`ApiError::friendly`): 401/403 bad key and 402 no credits (both also send `setup_needed`, kinds `sign_in` / `account`), 429 too many requests, 5xx provider busy, "This model cannot use tools…" when OpenRouter says the model has no tool support, offline, timeout; any `sk-` word in OpenRouter's message is hidden. `usage` per turn: summed `input_tokens`/`output_tokens`/`cost_usd` (OpenRouter's `cost`), `context_used` = last prompt + completion, `context_size` from the model list.
  - Key file: `<app data>/openrouter.json` `{ api_key, model }`, written atomically with mode 0600 (owner only) on macOS/Linux. Never in the SQLite database, so backups (which copy only `folio.db` and `files/<hash>.<ext>`) and exports never hold it. The key never goes to the webview after saving (only `set` + `last4`), is never logged, never put in argv or a child's env (the HTTP request is made in-process; `folio-mcp` gets no key).
- ChatGPT (catalog id `chatgpt`, transport `chatgpt`): no program; the person's own ChatGPT Plus or Pro plan through OpenAI's official "Sign in with ChatGPT, plan usage" for open-source apps (developers.openai.com/siwc). Never the Codex CLI, its app-server or `~/.codex`. `crates/folio-agent-chatgpt` holds the sign-in, the request, the stream and the words for errors; the turn loop is OpenRouter's (`ToolAgent` in `folio-agent-openrouter`), and the two services differ only behind its `Provider` trait. So tools, `decide_tool`, all five access modes, Stop, resume, rewind, limits and retries are as described above; history file `chatgpt-history.json`, session ids `gpt-<16 hex>`.
  - Sign-in: system browser, `https://auth.openai.com/api/accounts/authorize`, back to `http://127.0.0.1:<port the system picks>/auth/callback` (the listener, PKCE, state and private files are those of `crates/folio-account`), open 10 minutes. First time `client_id=dynamic_agent_client` with `agent_name_hint=Folio Note`; the issued `client_id` from the way back is saved and used from then on. `ext_agent_host_id` is a random `urn:uuid:` made once. Checked before anything is saved: state, the issued `client_id`, `iss` when present, the ID token (RS256 against OpenAI's JWKS, issuer, audience, expiry, nonce), the same subject as before for a known account, and the scope `chatgpt.tokens.use.direct`. Without that scope the registration is kept, the tokens are not, and the next try asks for consent again.
  - Requests: `GET /v1/models` (only `visibility: "list"`, OpenAI's order, the first is the default, asked at each session start) and `POST /v1/responses` with `store: false`, `stream: true`, `instructions`, the tools in one `folio` namespace and `reasoning.summary: "auto"` (left out for the session when a model refuses it). Option `thought_level` "Thinking": `default` (nothing is sent, OpenAI decides), then the model's own `supported_reasoning_levels[].effort` in OpenAI's order; `low`, `medium`, `high` when the list does not say (OpenAI does not document that field for plan use); no option when that list is empty. It goes out as `reasoning.effort`, follows the model on a switch, and stays when the new model has it too. A refused level is told to the person, never dropped silently. A reply counts only after `response.completed`. The reply's own items, encrypted reasoning included, are kept in the history as `output_items` and sent back unchanged. `prompt_support` is `{ images: true, pdfs: true }`: the model list does not say which model takes files, so a refusal becomes a plain message.
  - Pictures from tools (`read_attachment` on a picture): ChatGPT gets them as a `function_call_output` whose `output` is a list of `input_text` and `input_image` (data URL). The rules for attached pictures hold (real PNG, JPEG, GIF or WebP, 5 MB); anything else is named as left out. They are never in the history file, the tool card or an event; a picture counts for 6 000 chars when a conversation is cut, and the newest 32 MB (base64) stay in memory. OpenRouter still gets the text only.
  - Tokens: `<app data>/chatgpt.json`, owner only, written atomically, a link is never followed. Never in SQLite, backups, exports, logs, events, error texts or the webview; `attach_file` refuses the file. Renewed 2 minutes before they run out and once after a 401; the refresh token works once, so all sessions wait for one another and the new one is saved before it is used. `invalid_grant` and its relatives delete the tokens and the state becomes `ended`; network trouble never does. Error messages hold only our own words, the status, a checked machine code and the request id.
  - `setup_needed.issue.action` is `sign_in`, `open_setup` or `manage_usage` for ChatGPT; the panel shows the sign-in card, the way to the setup dialog or the usage-limit card for it and does not repeat the text as an error.
- More ACP agents (Cursor `cursor-agent acp`, OpenCode `opencode acp`, …) are one catalog entry each in `crates/folio-agent/src/catalog.rs`; nothing else changes. The ACP client was checked against `cursor-agent acp`.
- Every session gets one MCP server, `folio` = `folio-mcp --data-dir <app data>`. The agent works in `<app data>/agent-threads/work/<threadId>/`; ACP file reads/writes outside it are refused; ACP terminals are not offered.
- Permission mode (`AccessMode`: `auto` | `manual` | `accept_edits` | `plan` | `bypass`), one picker in the composer footer, in this order: Auto "Runs what it judges lower-risk, blocks the rest, rarely asks", Manual "Asks before edits and most commands", Accept edits "Edits and deletes notes without asking", Plan "Explores and presents a plan before editing", Bypass permissions "Runs even dangerous commands without asking". Kept per thread (`access_mode` in the thread file) and as the default for new threads (`agent-prefs-store.accessMode`; Bypass never becomes the default). The old notes switch migrates: on → Accept edits, off → Manual. The first Bypass pick of an app run asks first ("Bypass permissions lets the agent run any command on your Mac without asking. Turn on?"); Cancel keeps the old mode. Folio Note's rule (`decide_tool` in `folio-agent-protocol`, mirrored in the helper's `access.ts`): Folio Note read tools are always allowed. Folio Note write tools: Manual asks, Accept edits and Auto allow (except `attach_file` and batches holding it, which ask), Plan denies, Bypass allows. Other tools by kind: Manual asks; Accept edits allows read/search/think and edit/delete/move, asks the rest; Auto allows read/search/think, denies execute/fetch/edit/delete/move without asking ("Auto mode in Folio Note blocks…"), asks the rest; Plan allows read/search/think, denies edit/delete/move/execute ("Plan mode is on in Folio Note…"), asks the rest; Bypass allows all. A denial sends `permission_auto_denied`. Write tools: create_page, create_folder, create_file, write_file, update_page, append_to_page, edit_page, edit_lines, insert_lines, delete_lines, replace_section, set_task, edit_table_cell, rename_node, move_node, duplicate_node, attach_file, trash_node, restore_node, batch. Read tools: list_spaces, list_tree, list_trash, search, grep, read_page, read_file, page_outline. Page versions and the changes bar (Revert all, Keep all, per-item Revert/Keep, per-page block diff with per-block Revert; reviewed items saved per reply in `folio-agent-review`) work in every mode. Claude: the SDK's `permissionMode` (Auto `auto`, Manual `default`, Accept edits `acceptEdits`, Plan `plan`, Bypass `bypassPermissions`, started with `allowDangerouslySkipPermissions` so the mode can change mid-session through `setPermissionMode`); Folio Note's rule runs in `canUseTool` and in a PreToolUse hook on `mcp__folio__*`; when Claude Code has no auto mode, Auto keeps Folio Note's rule on top of `default`; approving `ExitPlanMode` or a mode change Claude Code reports (`status.permissionMode`) moves the thread to that mode. ACP: the agent's mode option (category `mode`) is matched by id/name (default/ask → Manual, accept-edits/acceptEdits → Accept edits, auto, plan, bypassPermissions/yolo → Bypass) and set with the mode; modes it lacks come back in `access_modes` without them and show disabled "Not supported by <agent>" (Manual is always offered; an agent with no mode option gets all five from Folio Note's rule alone); a refused or missing mode at start falls back to Manual; the agent switching its own mode moves Folio Note with it. Claude's question forms (AskUserQuestion) are declined and Claude is told to ask in the chat.

### Agent commands (camelCase args; one agent session per thread)
| command | args | returns |
| --- | --- | --- |
| list_agents | - | AgentStatus[] `{ id: "claude"\|"gemini"\|"openrouter"\|"chatgpt", name, description, transport: "claude_sdk"\|"acp"\|"openrouter"\|"chatgpt", found, path, version: string\|null, ready, problem: string\|null, install: { label, command, recommended }[], login_command, setup, docs_url, secrets: { name, set }[] }` |
| openrouter_status | - | `{ set, last4, model }` (never the key) |
| save_openrouter_key / clear_openrouter_key | key / - | `{ set, last4, model }`. The key must be one line of printable ASCII, at most 512 chars |
| set_openrouter_model | model | `{ set, last4, model }` (the model new OpenRouter sessions start with) |
| test_openrouter_key | key?: string | `{ limit_remaining: number\|null, usage: number\|null, free_tier }` from `GET /api/v1/key` (the typed key, or the saved one when none is given); errors are the friendly texts above |
| list_openrouter_models | - | ModelInfo[] `{ id, name, context_length, images, prompt_per_million, completion_per_million }`, only models whose `supported_parameters` include `tools`, in OpenRouter's order |
| chatgpt_status | - | `{ state: "signed_out"\|"signed_in"\|"ended", email, model, show_welcome }` from this computer only (`email` is also the last used one) |
| chatgpt_sign_in | another: boolean | the status once the browser is back; fails with `cancelled`, `declined`, `too_late`, `no_browser`, `refused`, `wrong_account`, `not_trusted`, `unreachable` or `not_saved`. `another` registers a different account |
| chatgpt_open_again / chatgpt_cancel | - | boolean / void, for the waiting sign-in |
| chatgpt_sign_out | - | `{ reached_server }` (signed out here at once, then the refresh token is revoked) |
| chatgpt_welcome_seen | - | the status |
| list_chatgpt_models / set_chatgpt_model | - / model | `{ id, name }[]` / the status |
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
