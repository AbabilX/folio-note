# Folio Note vs Notion and Obsidian: what is missing

Checked against the code on 2026-12-19 (src/features/*, crates/*, ROADMAP.md, CONTRACT.md, git log). Notion and Obsidian columns come from general knowledge of their core features.

## Summary

Folio Note already has the "everyday" core: spaces, an 8-level page/folder/file tree, a TipTap editor (headings, lists, to-dos, tables, callouts, code blocks, highlight, images with resize/caption/lightbox, file blocks, link cards, `@` page mentions, markdown paste), Essentials pins, favorites, split view with tabs, quick switcher (title search), per-page layout, lock, version history, trash, Markdown/Word/PDF export, PDF/sheet/image viewers, PIN app lock, themes, rebindable shortcuts, and a strong agent story (Claude Code / Antigravity through its own MCP server, with live shimmer, undo and permission modes). Nothing needs a cloud.

The gaps that hurt a normal user are all "second-brain" features: there is no full-text search in the app UI (the agent has `search`/`grep`, the user does not), no backlinks or link graph, no tags or properties, no import from Notion/Obsidian/Markdown folders, no "export everything" / backup, no templates or daily notes, and no find-in-page. The editor is missing math, mermaid, syntax highlighting, toggles and columns. There is no mobile app, no i18n (English UI only), and no plugin system.

Legend: ✅ has, 🟡 partial, ❌ missing. Only rows where Folio is ❌ or 🟡 are listed.

## Editing

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Syntax-highlighted code blocks (language picker) | ✅ | ✅ | ❌ (plain `<pre>` code block) | High |
| Toggle / collapsible blocks | ✅ | 🟡 (folding) | ❌ | Medium |
| Math / LaTeX | ✅ | ✅ | ❌ | Medium |
| Mermaid / diagrams | 🟡 (embed) | ✅ | ❌ | Medium |
| Columns / multi-column layout | ✅ | 🟡 (plugin) | ❌ | Low |
| Text and background colour | ✅ | 🟡 (HTML/CSS) | 🟡 (highlight only) | Medium |
| Underline, sub/superscript | ✅ | 🟡 | 🟡 (underline via StarterKit, not in bubble menu) | Low |
| Drag handles to move/duplicate blocks | ✅ | ❌ | ❌ | Medium |
| Turn-into / block type menu | ✅ | ❌ | 🟡 (slash menu only, no "turn into") | Medium |
| Embeds (YouTube, Figma, maps, web bookmark preview) | ✅ | 🟡 | 🟡 (offline link cards only; embeds clash with offline) | Low |
| Table: sort, filter, column types, resize | ✅ | 🟡 | 🟡 (basic table, `resizable: false`) | Medium |
| Footnotes | ❌ | ✅ | ❌ | Low |
| Table of contents block / outline pane | ✅ | ✅ | ❌ (agent has `page_outline`, UI does not) | High |
| Word / character count | 🟡 | ✅ | ❌ | Low |
| Find (and replace) inside a page, Cmd+F | ✅ | ✅ | ❌ (no find bar in the editor) | High |
| Audio / video playback of attachments | ✅ | ✅ | ❌ (file blocks only) | Medium |
| Emoji picker `:smile:` in text | ✅ | 🟡 | ❌ (icons only) | Low |

## Organisation

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Backlinks panel ("who links here") | ✅ | ✅ | ❌ (`folio://page/<id>` links exist; no reverse index) | High |
| Graph view | ❌ | ✅ | ❌ | Low |
| Tags (`#tag`) and tag pane | 🟡 | ✅ | ❌ | High |
| Page properties / front matter (date, status, select, URL) | ✅ | ✅ | ❌ | High |
| Databases with table / board / calendar / gallery views | ✅ | 🟡 (Bases, plugins) | ❌ (listed under "Later" in ROADMAP) | High |
| Templates (new page from template) | ✅ | ✅ | ❌ | High |
| Daily notes / journal | 🟡 | ✅ | ❌ | High |
| Calendar view | ✅ | 🟡 (plugin) | ❌ | Medium |
| Reminders / due dates | ✅ | 🟡 (plugin) | ❌ | Medium |
| Sort tree (by name, edited, created) | ✅ | ✅ | 🟡 (manual drag order only) | Medium |
| Recent pages list | ✅ | ✅ | 🟡 (quick switcher keeps recents; no sidebar list) | Low |
| Multiple vaults / workspaces | ✅ | ✅ | ✅ (spaces) | n/a |
| Page created date, "last edited by" | ✅ | ✅ | 🟡 (edited time only) | Low |

## Search

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Full-text search of page bodies in the UI | ✅ | ✅ | ❌ (sidebar search and Cmd+K match titles only; body search is MCP-only via LIKE scan) | High |
| Fast index (FTS5) for large vaults | ✅ | ✅ | ❌ (ROADMAP "Later") | High |
| Search inside PDFs and spreadsheets | ✅ | 🟡 (plugin) | ❌ | Medium |
| Search filters and operators (tag:, in:, date) | ✅ | ✅ | ❌ | Medium |
| Saved searches | 🟡 | ✅ | ❌ | Low |
| Quick switcher | ✅ | ✅ | ✅ (title, fuzzy) | n/a |

## Linking

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| `[[wiki link]]` typing | ✅ (`[[`) | ✅ | 🟡 (`@` mention; `[[` not supported) | Medium |
| Link to a heading or block | ✅ | ✅ | ❌ | Medium |
| Aliases for a page | ❌ | ✅ | ❌ | Low |
| Transclusion / synced blocks | ✅ | ✅ (`![[ ]]`) | ❌ | Low |
| Unresolved-link detection, auto-update links on rename | ✅ | ✅ | 🟡 (links are by id, so rename is safe; no broken-link view) | Low |

## Files, import and export

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Import Notion export (zip/HTML/MD) | ✅ | 🟡 (importer plugin) | ❌ | High |
| Import Obsidian vault / a folder of Markdown | 🟡 | ✅ (native) | ❌ | High |
| Import single `.md` / Word / HTML / CSV | ✅ | 🟡 | 🟡 (paste Markdown works; no file import) | High |
| Export all (whole space or app) to Markdown + files | ✅ | ✅ (vault is the files) | ❌ (single page export only) | High |
| Export a folder / space | ✅ | ✅ | ❌ | Medium |
| Open notes as plain `.md` files on disk | ❌ | ✅ | ❌ (SQLite + `files/`; by design) | Medium |
| PDF annotation / highlight | 🟡 | 🟡 (plugin) | ❌ (read-only PDF viewer) | Medium |
| Spreadsheet editing | ✅ | ❌ | ❌ (read-only viewer) | Low |
| Web clipper | ✅ | ✅ | ❌ | Medium |
| Drawing / whiteboard (Canvas) | ❌ | ✅ | ❌ | Low |
| OCR / image text | ❌ | 🟡 | ❌ | Low |

## Backup, sync and history

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| One-click local backup / restore (db + files) | n/a (cloud) | ✅ (copy folder) | ❌ (Settings > Data shows the folder path only) | High |
| Scheduled automatic backup | ✅ (cloud) | 🟡 (plugin) | ❌ | High |
| Page version history | ✅ | ✅ (File Recovery) | ✅ (listed for completeness: 10-min snapshots, 100 per page) | n/a |
| Compare two versions (diff) | ✅ | ✅ | 🟡 (view and restore; no diff view) | Medium |
| Sync across own devices | ✅ (cloud) | ✅ (paid / folder sync) | ❌ (ROADMAP "Later": LAN or user folder) | Medium |
| Encrypted database | ❌ | 🟡 | ❌ (PIN lock only; SQLCipher is "Later") | Medium |

## Collaboration and publishing (single-user app, so mostly not planned)

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Comments / inline discussion | ✅ | ❌ | ❌ | Low |
| Real-time collaboration, sharing, permissions | ✅ | ❌ | ❌ | Low (see "not doing") |
| Publish to web | ✅ | ✅ (paid) | ❌ | Low |
| Share a page as a file (zip with assets) | ✅ | n/a | 🟡 (MD/Word/PDF single page) | Medium |

## Customisation and platform

| Feature | Notion | Obsidian | Folio Note | User need |
| --- | --- | --- | --- | --- |
| Plugins / extensions | 🟡 (integrations) | ✅ | ❌ (agents via MCP take this role) | Low |
| Custom CSS / snippets | ❌ | ✅ | ❌ (themes + accent only) | Low |
| Hotkeys | 🟡 | ✅ | ✅ (14 rebindable actions; no hotkey for most editor actions) | n/a |
| Command palette (Cmd+P, all actions) | ✅ | ✅ | ❌ (Cmd+K finds pages only) | Medium |
| Mobile app | ✅ | ✅ | ❌ | Medium |
| Windows build | ✅ | ✅ | 🟡 (release scripts exist; macOS is the main target) | Medium |
| Global quick-capture hotkey / menu bar | 🟡 | 🟡 | ❌ | Medium |
| Web app | ✅ | ❌ | ❌ | Low |
| AI inside the editor | ✅ | 🟡 (plugins) | 🟡 (agent panel yes; inline ghost text, Cmd+K edit are in ROADMAP phase 4, not built) | High |
| Accessibility (screen reader, keyboard-only, reduced motion) | ✅ | 🟡 | 🟡 (motion setting exists; no audit done) | Medium |
| i18n (translated UI) | ✅ | ✅ | ❌ (English only; Bangla text renders well) | Medium |
| Big-vault performance (10k+ pages) | ✅ | ✅ | 🟡 (LIKE scan search, whole tree loaded per space; load test exists for MCP) | Medium |
| Page width, fonts, small text | ✅ | ✅ | ✅ | n/a |

## Top 10 to build next

Ordered by impact against effort for an offline single-user app. Sizes: S = days, M = 1-2 weeks, L = a month or more.

1. **Full-text search in the app (FTS5)** (M). Today the user can only find titles, while their agent can search bodies. Add an FTS5 table kept in step on save, a "search in pages" mode in Cmd+K and the sidebar, with snippets. Fixes large-vault speed too, and the MCP `search` can reuse it.
2. **Export everything and local backup** (S-M). One button in Settings > Data: zip of every page as Markdown plus `files/`, and a raw db+files backup with restore. Cheapest way to remove the "is my data safe / can I leave?" worry. Weekly auto-backup to a folder the user picks is a small follow-up.
3. **Import Markdown folders, Obsidian vaults and Notion exports** (M). The crates already convert markdown to blocks, so this is mostly a folder walker, `[[link]]` / relative-link rewriting and attachment copying. Biggest lever for getting new users in.
4. **Backlinks panel and `[[` linking** (M). Page links are already `folio://page/<id>` inside content; add a reverse-link table updated on save, a "Linked from" footer, and `[[` as a second trigger for the existing mention menu. Gives the "second brain" feel with no new storage model.
5. **Find in page (Cmd+F) plus outline / table of contents** (S). Both are expected in any editor. The outline logic already exists for agents (`page_outline`); show it as a right-side outline or a `/toc` block.
6. **Syntax-highlighted code blocks** (S). Add lowlight with a language picker and copy button. Pure front end, bundled, offline. Matters for developers, who are the likely first users of an agent-driven notes app.
7. **Tags and page properties** (M). Store a small JSON of properties per page (tags, date, status, URL), show them under the title, and expose them to MCP so agents can read and set them. Keep it simple: no database engine yet, just a properties header and tag filtering in search and the sidebar.
8. **Templates and daily notes** (S-M). "New from template" (any page marked as a template) and a Cmd+shortcut that opens or creates today's page in a Journal folder. Cheap on top of `create_node` and `duplicate_node`.
9. **Database views on top of properties** (L). Table first, then board and calendar, reading the properties from item 7. This is Notion's strongest feature and is already in the ROADMAP "Later". Do it only after properties exist.
10. **Editor blocks: toggles, math (KaTeX), mermaid, drag handles, text colour** (M, each S). Bundled libraries only, stored as Markdown-compatible syntax (`$$ $$`, ```` ```mermaid ````) so agents and exports keep working. Add the matching rules to `folio-markdown` so the round trip stays lossless.

Close behind: command palette (Cmd+P for all actions), inline AI (ROADMAP phase 4: ghost text and Cmd+K edit, using the user's own agent or provider), PDF annotation, version diff view, Windows polish, and a first mobile read-only companion.

## Deliberately not doing

- **Real-time collaboration, shared workspaces, permissions, comments:** need a server and accounts; Folio Note is single-user with no cloud.
- **Folio Note cloud sync or hosted accounts:** breaks "offline first, no Folio Note server". If sync ever ships it is LAN or a user-chosen folder (ROADMAP "Later").
- **Publish to web / public share links:** needs hosting. Offer export to HTML or PDF instead.
- **Web app version:** same reason; the data lives in a local SQLite file.
- **Web embeds (YouTube, Figma, tweets) that load remote content:** the CSP is closed and the app makes no network call on its own. Offline link cards stay.
- **Built-in cloud AI or a bundled model key:** the user's own agent and provider do the AI work; the repo holds no credentials.
- **Community plugin store:** an unreviewed code marketplace is a security risk for a notes vault; MCP agents already cover extensibility.
- **Notion-style workspace analytics, teamspaces, guests:** only make sense with many users.
- **Plain `.md` files as the primary storage (Obsidian style):** the app chose SQLite for transactions, trash, versions and agent undo. A full Markdown export (item 2) covers the "no lock-in" need instead.
