# QA log: feature/notion-grade-editor

Rules: "Definition of done for every feature" in `CLAUDE.md`. Results: `passed`, `fixed` (failed first, passed after a fix), `unit only` (covered by unit tests, not seen in the app), `not run`.

## How the real app was tested
The Mac was locked during the night, so no real mouse or keyboard could be used. A debug build of the app ran with its own data folder (`com.lazyhumans.folionote.propsdev`), the real Rust backend, database and content policy. A script inside that build clicked, typed and dragged with **simulated** events, read the page back, and the stored data was checked in SQLite. Screens were also looked at in screenshots. The script is not part of the branch.

**Still needs a person:** real mouse and trackpad feel, real drag and drop, Cmd+C / Cmd+V with blocks and table cells, Bangla typing with an input method (Avro), animations, sound of audio files, printing to PDF, VoiceOver.

## Results

| Feature | Unit tests | End to end | Six themes | Sizes and panes | Font sizes | Bangla | Agent output | Large and odd data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Database: table | passed | passed: edit, undo, redo, status, new row, filter panel | passed | passed: 900x560, 1280x820, 1700x1000, split | passed | passed | passed | passed: 2000 rows open in about 60 ms, 28 rows drawn |
| Database: board | passed | passed: drag to another column | fixed: faint counts | passed | passed | passed | passed | passed: 2000 rows, 112 ms |
| Database: calendar | passed | passed: drag to another day | fixed: faint day names | passed | passed | passed | passed | passed: 2000 rows, 148 ms |
| Database: gallery | passed | passed: opens and shows text cards | passed | passed | passed | passed | passed | passed: 2000 rows, 48 ms |
| Database: list | passed | passed: opens | passed | passed | passed | passed | passed | passed: 2000 rows, 73 ms |
| Database inside a page | passed | passed: `/board`, rename, trash card, restore | passed | passed | passed | passed | passed | unit only |
| Locked database | passed | passed: no New or Add buttons, agent refused | passed | passed | not run | passed | passed | not run |
| Row page fields | passed | passed: shown and in step with the table; editing there is unit only | nord seen | passed | not run | passed | passed | not run |
| Tasks page | passed | passed: tick, quick add with Bangla date words | fixed: faint dates, name shown twice | passed | passed | passed | passed | passed: 2000 rows with dates, 277 ms |
| Date chips | passed | passed: `@tom` and Enter | fixed: faint in nord and dark | passed | passed | passed | passed | unit only |
| Block selection | passed | passed: pick, move, duplicate, three undos back to the start | seen in light | not run | not run | passed | not relevant | unit only (random tests) |
| Callout looks | passed | passed: change the look | passed | passed | passed | passed | passed | unit only |
| Page covers | passed | passed: gradient; own picture and reposition are unit only | nord and light seen | passed: split | not run | not relevant | not relevant | unit only |
| Emoji menu | passed | passed: `:fire` and Enter, `10:30` left alone | seen in light | not run | not run | unit only | not relevant | unit only |
| Audio and video | passed | passed: a wav shows a player, a broken mp4 shows the file card; playing not heard | paper seen | passed | passed | passed | passed | passed: broken file |
| Command palette | passed | passed: changed the theme, opened history | nord seen | not run | not run | not run | not relevant | unit only |
| Changes in version history | passed | passed: opens with the switch and summary | paper seen | not run | passed | passed | passed | unit only: 2000 blocks |
| Page preview card | passed | see below | not run | not run | not run | not run | not relevant | unit only |
| Close and open again | not relevant | passed: databases, chips, callouts and cover still there | passed | passed | passed | passed | passed | passed |

Theme sweep: seven screens in each of the six themes, checked by script for text contrast under 3:1 and for anything outside or cut off. Left as they were before this branch: finished to-dos, "Edited …" and "Add property" are quiet on purpose, and inline code (2.5:1) and page links (2.8:1) in nord are a little faint.

## Bugs found in the real app and fixed
- An agent adding one line made nearly the whole page light up as changed. Agents and the editor write the same block with its parts in a different order, and the comparison read that as a change. This was on `main` too.
- The table toolbar floated over a page that ends with a table, without the cursor being in it. On `main` too.
- The table icon was a piece of furniture. Now a real table grid.
- Tasks that are pages showed their own name twice. Now the place they live in.
- Faint counts, day names and date chips in several themes.
- A new database inside a page could not be named without opening it.
- A file dropped beside the text could have been opened by the window itself.
- Found by the engineers' own tests: making a page from a template inside that template crashed the app (on `main` too), and clearing one column of 3000 rows froze the view for 35 seconds.
