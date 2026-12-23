# Design: databases, tasks and the editor pack

Branch `feature/notion-grade-editor`, started 2026-12-24. Goal: everything a Notion user expects from the editor, offline, in the current Folio Note style, and smoother.

## House rules for this work
- Offline only. No new network call, no CDN, the CSP stays closed.
- No comments in code. Every source file under 200 lines. One folder per feature, `index.tsx` as the entry.
- State in Zustand stores or small hooks. Pure logic in `model/` files with tests beside them (`bun:test`).
- Colours, radii and shadows only from the theme variables in `src/styles.css` and `src/features/settings/themes/`. Named colours (gray, brown, orange, yellow, green, blue, purple, red) reuse the variables in `src/features/editor/text-color/text-colors.css`.
- Waiting states use `LiquidFill`. Reduced motion is respected. Hugeicons for every icon.
- Popups use `usePopupPosition`, close on Escape and outside click, and give the focus back.
- User text never gets letter-spacing. Long Bangla text must wrap or end with an ellipsis, never overflow.
- User text is rendered as text, never as HTML.

## 1. Databases
A database is a normal **page** with a row in the `databases` table. Its live child **pages** are its rows. Move, trash, search, export, backup, versions and agents keep working, and an older app version still opens everything as plain pages. The page body stays: it is the description above the views.

### Fields
Built-in columns, from data every page already has: `title`, `status`, `date`, `tags`, `url`, `edited`. Custom fields are stored per database. A field is named in a view by a `FieldRef`: a built-in name, or `f:<id>`.

| kind | stored text | rule |
| --- | --- | --- |
| text | as typed | at most 2000 characters, no control characters except a line break |
| number | plain decimal such as `-12.5` | finite, at most 15 digits before and 10 after the point |
| select | option id | must be an option of the field |
| multi_select | JSON list of option ids, in order, no repeats | same |
| date | `YYYY-MM-DD` | `property_rules::date` |
| checkbox | `1` | unchecked = no stored value |
| url | link | `property_rules::url` |

An empty value is no row in `database_values`. Options are JSON on the field: `[{ "id": 1, "name": "High", "color": "red" }]`, at most 100, names 1 to 40 characters and unique without letter case. Removing an option removes it from every row. Limits: 50 fields and 30 views per database, field and view names 1 to 60 characters, field names unique without letter case.

### Tables
`databases(page_id PK)`, `database_fields(id, database_id, name, kind, options, position)`, `database_values(page_id, field_id, value, PK(page_id, field_id))`, `database_views(id, database_id, name, kind, config, position)`. All cascade on delete. `kind` is checked in Rust, not by SQL, so kinds can be added later.

### Behaviour
- Values belong to a page and a field. A page moved out of the database keeps its values; they show again when it returns.
- Duplicating a row copies its values. Duplicating a database copies fields, views and rows, with every field id in values and view configs changed to the new fields.
- A locked database page refuses changes to fields and views. A locked row refuses value changes. Both use the "This page is locked in Folio Note" message.
- `updated_at` of the row changes with a value, of the database page with a field or view.
- After a restore from a backup, damaged fields, values and views are dropped, like `drop_bad_properties`.
- A view config is JSON kept by the app (`ViewConfig`). Rust checks that it is a JSON object of at most 20 000 characters. The frontend cleans every config it reads, so an unknown or damaged part never breaks a view.

### Views
Table, Board, Calendar, Gallery, List. Every view has filters (match all or any), sorts, and shown properties. Filter, sort and group run in TypeScript as pure functions in `src/features/database/model/`.

### Where it lives
- `src/features/database/` : `<DatabaseView databaseId />`, used by the database page and by inline blocks.
- A database page shows title, description (the editor), then the views, at full width.
- Inline: a paragraph holding only a link to `folio://database/<id>` is drawn as the live database (a decoration, like the table of contents block). In markdown it stays `[Title](folio://database/<id>)`, so agents, exports and older versions keep working.
- The sidebar shows a database with a table icon and hides its rows.
- A row page shows the custom fields next to its tags, status, date and link.

## 2. Tasks and dates
- A date in text is `@YYYY-MM-DD`. The editor draws it as a chip ("Today", "Tomorrow", "Fri 2 Jan"); a click opens a calendar. It stays plain text in the page and in markdown, so agents just write `- [ ] Pay rent @2026-12-30`.
- The `@` menu offers dates first when the words fit one: today, tomorrow, next monday, fri, 30 dec, 2026-12-30.
- Tasks page (sidebar row, `Mod+Shift+T`): every to-do of every page, plus pages with a status, in Overdue, Today, Next 7 days, Later, No date, Done. Tick, change the date, open the page, filter by space, add a task.
- A task is named by page id, its place among the to-dos of the page and its text; a change is refused when the text at that place is different, so a wrong line is never ticked.

## 3. Editor pack
- Block selection: Escape selects the block, arrows move it, Shift extends, Mod+Shift+Up/Down moves blocks, Backspace deletes, Mod+D duplicates, Enter goes back to typing. A plus button next to the drag handle opens the slash menu.
- Callouts with eight looks. The first character of the quote picks the look: 💡 ℹ️ ✅ ⚠️ ❗ 📌 ❓ 🔥.
- Page covers: gradients and own pictures, kept in the page layout JSON.
- `:smile:` emoji menu. Audio and video files play inside the page.
- Slash menu in groups, with database views, date and link to page.
- Preview card when the pointer rests on a page link.
- Command palette: `>` in the quick switcher lists every action.
- Version history shows what changed.
