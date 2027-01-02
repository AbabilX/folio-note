# QA log: feature/notion-grade-editor

Rules: "Definition of done for every feature" in `CLAUDE.md`. Results: `passed`, `fixed` (failed first, passed after a fix), `unit only` (covered by unit tests, not seen in the app), `not run`.

## How the real app was tested
The Mac was locked during the night, so no real mouse or keyboard could be used. A debug build of the app ran with its own data folder (`com.lazyhumans.folionote.propsdev`), the real Rust backend, database and content policy. A script inside that build clicked, typed and dragged with **simulated** events, read the page back, and the stored data was checked in SQLite. Screens were also looked at in screenshots. The script is not part of the branch.

**Still needs a person:** Bangla typing with an input method (Avro), trackpad feel, sound of audio files, printing to PDF, VoiceOver. Real mouse, drag and clipboard were done on 2026-12-24 in the afternoon, see below.

## Results

| Feature | Unit tests | End to end | Six themes | Sizes and panes | Font sizes | Bangla | Agent output | Large and odd data |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Database: table | passed | passed: edit, undo, redo, status, new row, filter panel | passed | passed: 900x560, 1280x820, 1700x1000, split | passed | passed | passed | passed: 2000 rows open in about 60 ms, 28 rows drawn |
| Database: board | passed | passed: drag to another column | fixed: faint counts | passed | passed | passed | passed | passed: 2000 rows, 112 ms |
| Database: calendar | passed | passed: drag to another day | fixed: faint day names | passed | passed | passed | passed | passed: 2000 rows, 148 ms |
| Database: gallery | passed | passed: opens and shows text cards | passed | passed | passed | passed | passed | passed: 2000 rows, 48 ms |
| Database: list | passed | passed: opens | passed | passed | passed | passed | passed | passed: 2000 rows, 73 ms |
| Database inside a page | passed | passed: `/board`, rename, trash card, restore | passed | passed | passed | passed | passed | unit only |
| Locked database | passed | passed: filter, sort, properties and new-view buttons are gone, an agent adding a field is refused; New for rows stays, by design | passed | passed | not run | passed | passed | not run |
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
| Page preview card | passed | passed: opens on hover, Escape closes | not run | not run | not run | not run | not relevant | unit only |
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
- A page holding a database opened in the middle instead of at the top.
- A new option could get the id of a deleted one, so an old filter could point at the wrong option.

## Independent review (security and data safety)
A separate reviewer tried to break the branch and proved seven bugs with failing tests. All are fixed: an agent's new option lost when the user edited the same field, undo writing over an agent's newer value, a refused undo spoiling the step before it, an agent removing options without a record, quick add clashing with unsaved typing, a damaged task crashing the store, and callout text glued together in the version history. No way was found to get script, SQL, a file path or a web address in through titles, options, links, covers or callouts. 195,308 random block edits lost no words.

## Final test runs
- Type check: clean. Frontend and release scripts: 2523 passed, 0 failed, then 272 passed, 0 failed in the database folder after the last fix. Rust workspace: 1071 passed, 0 failed, 9 ignored (speed tests and tests that need a real agent). Claude helper: 61 passed, 0 failed.
- A test with 1000 simulated users was not run: this is an offline app for one person. The 2000-row database is the matching load test.

## Known limits
- Undo in database views covers cell values, not added, moved or trashed rows.
- Reordering rows can land one place off when a database page also holds folders or files.
- Pasting hundreds of new rows into a very big database is slow, because it reloads after every row.
- The agent panel cannot undo an agent's changes to row values and fields. They are recorded.
- Not built: relation, rollup and formula fields, a timeline view, synced blocks, links to a heading or block, reminders as system notifications. Web embeds and comments are left out on purpose.

## Second round, 2026-12-24 afternoon: real mouse, clipboard and a real agent
Done with the Mac unlocked, real pointer and keyboard events, in the same test app and data.

| Check | Result |
| --- | --- |
| Click and type in a cell, Escape cancels | passed |
| Drag a card to another board column, a page to another calendar day | passed, stored |
| Drag a to-do by its handle; plus button; date chip opens the calendar | passed |
| Blocks: copy, paste, undo | passed |
| Cells: copy, paste, cut, undo over a range | passed |
| Move a column by dragging its header | passed, stored |
| Widen a column, double click to fit | fixed: the width was never stored |
| Plus button, then Escape | fixed: a stray "/" stayed in the page |

Why the width was lost: as the column grew, the header beside it slid under the point where the press began, WebKit started dragging that header, and the "mouse let go" event never came. Simulated events do not start native drags, so the night run missed it.

A real Claude Code session in the agent panel, on the user's own login:

| Check | Result |
| --- | --- |
| Make a database with fields, three views and four Bangla rows from one sentence | passed, stored data matched the answer |
| In one go: add a field, change rows by a rule, trash a row, put the live database in another page, add a dated to-do | passed |
| Manual mode asks before writing; reading does not ask | passed. An old build of the Claude helper asked for reading; the fresh build does not |
| Deleting a field asks even in Accept edits; Deny changes nothing | passed |
| Plan mode | the agent declined by itself, nothing written; the refusal by rule is unit only |
| Request card for several changes | fixed: showed raw JSON, now one readable line per change |
| Tables in the chat | fixed: words broke in the middle, now full width with sideways scrolling and a header row |
| Step that waits for an answer | fixed: looked like stuck work, now shows a clock |
| Liquid progress | passed: moves while the agent works (measured). It stood still in the test app because Reduce motion had been left on by the night run |

Test runs after these fixes: type check clean, frontend 2544 passed and 0 failed, folio-mcp 211 passed and 0 failed.

## Third round, 2026-12-24: PDF, sound and video
| Check | Result |
| --- | --- |
| Export as PDF in the real app: print window, page count, file name from the page title | passed. The last click on Save was not made: the test tool may not confirm that sheet |
| Bangla and conjuncts, bold, colours, callouts, columns, to-dos, code, formula, picture, cover | passed, read page by page |
| Highlight and code backgrounds | fixed: were not printed |
| Dates in text | fixed: printed as `@2026-12-25`, now `25 Dec 2026`. Word too |
| Toggle | fixed: title and text stood side by side |
| Diagram | fixed: printed its source, now the picture |
| Database inside a page | fixed: printed only a link, now title and table, without columns nobody filled in. Word too |
| `[[toc]]` | fixed: printed as typed, now a list of the headings. Unit only |
| Wide tables | fixed: words broke in the middle; smaller text, first column stays readable |
| Table rows at a page end | fixed: a row was cut in two |
| Header row on every page | limit of WebKit on macOS: only on the first page |
| mp3, m4a, wav, flac, ogg | passed: all play, macOS showed the app sending sound to the built-in speakers |
| mp4, mov, webm (VP9) | passed: play with a real click |
| First picture of a video | fixed: a blank box until it was played |
| A video that cannot be decoded (VP9 in RGB) | fixed: waited forever; after 6 seconds it says it cannot be played |
| Plus button, Escape, undo | fixed: undo brought the slash back |

Whether the sound is pleasant to the ear was not judged; it was measured. Pages were also printed to PDF files with the same WebKit engine by a small program outside the repo, to read every page.

## Fourth round, 2026-12-24: page titles and what was left in the PDF
Checked with the built front end in a WebKit window outside the repo and with PDFs printed from it, on throwaway data. Not repeated in the packaged app.

| Check | Result |
| --- | --- |
| Bangla letters in a page title | fixed: the bottom of ূ and ট্রু was cut off |
| Long page title | fixed: one line, cut in the middle of a word; now wraps and the field grows |
| Title: typing, undo, redo, select all and replace, empty, markup in the text, 20,000 letters | passed |
| Title: pasted line breaks | become spaces, undo works |
| Title: Enter goes to the text, Enter that ends a composed word does not | passed (simulated keys; Avro itself not run) |
| Title: six themes, cover with icon, locked, 900 x 560 with both panels | passed |
| PDF: callout with bold, code or a link | fixed: every piece was its own column |
| PDF: to-dos and coloured text from a dark theme | fixed: open to-dos were black boxes |
| PDF: long address in a column | fixed: ran over the text beside it and made WebKit shrink the whole page |

Seen and not changed: at 900 px with both panels open, the "Locked" badge covers the page name and the last header button is cut.

## MCP argument names and atomic batch, 2026-12-26
Server only, temporary data folders. No app screen changes, so themes, responsive, font size, keyboard and motion do not apply.

| Check | Result |
| --- | --- |
| Store and MCP tests | passed: 639, failed 0, ignored 3 |
| Body text sent under another name, Bangla | passed |
| Two different body texts in one call | passed: refused, nothing saved |
| Every tool called with only its own names | passed |
| Atomic batch of page, tree, database, template and file writes, then a failure | passed: nothing saved |
| Huge, odd and non-object arguments, nested batch, null values | passed |
| Real app: agent output shows as written | skipped: the app was not started |

## Agent search and database filters (MCP), 2026-12-26

| Check | Result |
| --- | --- |
| `cargo test -p folio-mcp -p folio-store` | passed: 636, failed: 0, ignored: 5 |
| Release speed, 1,500 pages and 1,500 rows | passed: search 62 ms at most, `read_database` with `where` 10 ms |
| Bangla words with endings, row values, offset, kind, path | passed (tests) |
| Security: FTS syntax, control characters, `%` `_`, 100,000 letter query and value, huge numbers, NaN, 10,000 filters, damaged stored options | passed after fixes |
| Real app end to end, themes, responsive, fonts, keyboard | skipped: no change to the app's screens; the app's own search is unchanged |

## Agent output quality through MCP, 2026-12-26
A real agent (Claude Sonnet, only the Folio tools) did the same four jobs twice on the old and on the new server. Its saved notes were scored from the database, and the pages by a judge that did not know which was which, in both orders.

| Check | Before | After |
| --- | --- | --- |
| Rich page: hidden FAQ answers and side by side columns as asked | 0 of 2 | 4 of 4 |
| Rich page, blind score out of 10 | 6 | 9 |
| New space with folders, pages, database and links, blind score | 7.1 | 7.5 (no real difference) |
| Four questions over 1,400 pages and rows | all right | all right |
| Small edit in a long page, rest untouched | passed | passed |
| Count and top three in 1,500 rows | 3 of 3 | 3 of 3, with fewer calls |

| Check | Result |
| --- | --- |
| Rust tests of the MCP, store, markdown, import, backup and agent crates | passed: 1066, failed: 0, ignored: 8 (before the math fix; markdown, MCP and import ran again after it: 390 passed, 0 failed, 3 ignored) |
| Speed tests in a release build | passed |
| 40 agents writing at once, 13,520 calls | passed: 0 errors |
| Real app, own data folder, dark theme: callouts, toggles, columns, math, footnote, Bangla, diagram | passed (seen on screen) |
| Toggles, callouts and footnotes after a `$$` block | failed at first, fixed with tests |
| Other themes, sizes, fonts, keyboard | skipped: no screen changed |

Tool answers stay text on purpose: when a server also sends structured JSON, Claude Code shows the model only the JSON.

## 1,200 simulated users and what came out of it, 2026-12-26

| Check | Result |
| --- | --- |
| 1,200 scripted users with their own notebooks, 80,252 calls, 68,958 checks | passed, except 32 times an exact word was not listed first |
| 50, 150 and 300 agents on one notebook | passed: 0 errors, no line lost; slowest call 3.5 s with 300 |
| Server killed during an atomic batch, 320 times | passed: all or nothing every time, no damaged notebook |
| Exact number or title word first in agent search ("Order 12" before "Order 120") | failed before, fixed with tests |
| Files of an undone atomic batch | failed before (800 MB left), fixed: 0 MB left |
| 24 agents adding and undoing the same files at once | passed: no record without its file, no file without a record |
| All Rust tests in the workspace after the fixes | passed: 1158, failed: 0, ignored: 11 |
| Speed tests in a release build | passed; the search one failed once at 100.8 ms while another build was running, and passed three times alone (49 ms at most) |
| Real app, themes, Windows | skipped: no screen changed, no Windows PC |


## Exact matches first in the app's own search, 2026-12-26

| Check | Result |
| --- | --- |
| Titles and page text: "order 12" lists "Order 12" before "Order 120", Bangla too | failed before (5 new tests), fixed |
| All Rust tests in the workspace | passed: 1162, failed: 0, ignored: 11 |
| All TypeScript tests, type check | passed: 2545, failed: 0 |
| Speed: text search over 5,000 pages, old and new order | 10.0 ms and 10.3 ms at most |
| Speed: titles of 5,000 pages, and one title of 20,000 letters | 2.4 ms, 1 ms |
| Real app, own data folder, 40 similar pages, dark theme | passed: both lists show the exact page first (seen on screen) |
| Page links typed with @ | use the same title order, covered by the unit tests only |
| Other themes, sizes, fonts | skipped: only the order of the list changed |

## Pasted callouts and toggles, and links that open on a click, 2026-12-26

| Check | Result |
| --- | --- |
| GitHub and Obsidian callouts, ten ways to write a toggle, nested, in quotes, Bangla | failed before (7 new tests), fixed |
| 110 texts read by paste and by the agents' reader | 103 the same; the other 7 have tags glued onto one line, and no text is lost |
| Quotes inside quotes | 22 levels took 2.1 s and doubled with each level; now 200 levels take 21 ms |
| Hostile texts: 500 unclosed toggles, 300 nested, very long lines | passed, 65 ms at most |
| Real app, before: a click on a link in text, and any click on a `www.` link | did nothing |
| Real app, after: click, Cmd+click, `www.`, link card, double click, click with text selected | passed: opens once, and not when text is selected |
| Real app: a README pasted into a page | passed (seen on screen, dark theme, and read back from the database) |
| All Rust tests, all TypeScript tests, type check | passed: 1163 and 2564, failed: 0, ignored: 11 |
| The browser itself coming up | skipped: the test copy only recorded the link, so no tabs opened on the user's screen. That last call did not change |

The old rule that a toggle needs a blank line after its first line is gone, and its test was rewritten for the new rule.

## Mail links and pasted footnotes, 2026-12-26

| Check | Result |
| --- | --- |
| A click on a `mailto:` link | did nothing before; now opens the mail app |
| Mail links: one address only, only subject and text are kept | passed: `bcc`, `cc`, `to`, attachments and line breaks in a subject are dropped |
| Pasted footnotes, in lists and quotes, several, over two lines, Bangla | failed before (3 tests), fixed: the note stays readable text |
| 18 texts read by paste and by the agents' reader | all the same |
| A toggle inside a list | failed before: the paste broke. Fixed |
| 50,000 blank lines pasted | took 14.8 s before, now under 0.3 s |
| Real app: footnotes, toggle in a list, two mail links | passed (seen on screen, dark theme; the links were recorded, the mail app was not opened) |
| All Rust tests, all TypeScript tests, type check | passed: 1166 and 2573, failed: 0, ignored: 11 |

## grep in database values, and files of a killed batch, 2026-12-26

| Check | Result |
| --- | --- |
| `grep` finds field values, option names, tags, date and link of rows, with the field name | failed before (3 tests), fixed; every `grep` option works on values too |
| `grep` on 1,500 pages and 1,500 rows | 25 ms before, 31 ms now; hostile patterns 41 ms at most |
| Server killed in the middle of an atomic batch, 150 times, old server | files left on disk in 81 of the 81 half-done batches |
| The same with the new server | 0 of 36 after the next start; no saved file lost, no damaged notebook |
| 16 agents adding, undoing, saving and being killed on the same 6 files, 480 steps | passed: 0 errors, no record without its file, no file without a record |
| A file Folio did not mark itself, such as one from an older notebook or a backup | passed: never removed |
| All Rust tests | passed: 1174, failed: 0, ignored: 11 |

How it works: an atomic batch leaves an empty mark in `files/.unsaved/` before it writes a new file. After the batch, or at the next start of the MCP server, only marked files are looked at, under the write lock, and removed when no record needs them. Files are never removed just because the database does not know them. Known limit: a server killed in the middle of one large `attach_file` outside a batch can still leave that one file.

## Sign in with AbabilX (optional), 2026-12-26

Local AbabilX server with its own temporary database and a made-up account, and a test copy of the app with its own data folder. In the copy the address was written to a file instead of opening the user's browser, and a small driver pressed the buttons from inside the app.

| Check | Result |
| --- | --- |
| Tests first: sign-in crate, store and screen, MCP and backup rules | failed before, passed after |
| Signed out: start, open Settings | passed: 0 requests to the server |
| Sign in, Allow in Chromium and in WebKit (Safari's engine) | passed: name, username and picture show, the port is closed again |
| Cancel in the browser, Cancel in the app, Open again, 5 minute limit | passed (Cancel in the app, Open again and the time limit by automated tests only) |
| Close and reopen, with an old access token too | passed: still signed in, tokens swapped once |
| Removed in the account's device list | passed: "Sign in again" with a dot on the sidebar picture, tokens deleted, notes untouched |
| Sign out, and with a server that says nothing | took up to a minute at first; now done here at once |
| Damaged token file | passed: "Sign in again", notes untouched |
| What the server was asked | only `/auth/oauth/token`, `/folio/v1/me` and `/folio/v1/sign-out`; no note text or title in any request |
| All six themes at 900 x 560, five states each | two faults seen and fixed: the Sign in button was white on white in light, paper and rose, and the error text was not red. After the fix light, black and paper were looked at again |
| Large interface size, a 180 letter Bangla name, a 120 letter username | passed: wraps, nothing cut off |
| Keyboard | passed: buttons take focus, Escape closes |
| Reduced motion | not looked at on its own: the waiting row uses the shared `LiquidFill`, which already stands still |
| Wide window, split view, agent panel open | skipped: the row lives in the Settings window, which has a fixed size |
| Editor font size, serif, mono | skipped: Settings does not use them |
| Agents: `attach_file` on the token file, also in capitals and through a link | refused |
| Attacks: stolen code without the verifier, forged and repeated state, used code, 60 idle connections, other redirect addresses, a Folio token on `/api`, `/wallet/v1` and `/mcp` | all refused, and the waiting sign-in went on |
| Windows | the sign-in crate's tests passed on GitHub's Windows computer (run 51964076945), the way back through a local port included; the app itself was not opened on Windows |
| All Rust tests, all TypeScript tests, type check | passed: 1197 and 2589, failed: 0, ignored: 11 |
| The live server and `www.ababilx.com` (2026-12-27), without an account: the sign-in page names Folio Note; another address, `localhost`, a low port, the Wallet scope, plain PKCE and a made-up code or token are refused | passed |
| A whole sign-in on the live site with a real Google account (2026-12-27, macOS test copy; the link was opened in another browser than the default one): name, username and picture shown, still signed in after a restart, the token refused on `/api`, `/wallet/v1` and `/mcp`, dead after sign out, the page kept | passed |
| Removing the session from the device list on the live server | not run: checked on the local server only |

## Links that stopped opening after a press, 2026-12-27

Found on pages written by an agent. A link alone on its line shows as a card, and as plain text while the caret is in it. Pressing another link below turned the text back into a card at once, everything moved down 30 px, and the click missed the link. Cards now keep their look until the mouse button is let go.

| Check | Result |
| --- | --- |
| Real app, before: caret in a card's line, then a press on a link below | did nothing |
| Real app, after: the same press | passed: opens once, the card comes back afterwards |
| Real app: links in a table, sentence, list, to-do, in bold, as a card and as the card's text, pressed twice each (a bare link's card once) | passed: opens every time |
| Selecting across cards, locked page | passed (sent from inside the test copy, not with a real mouse) |
| Unit tests | 3 new, failed before, pass now |
| The browser itself coming up | skipped: the test copy only recorded the link |
| Other themes, sizes and fonts | skipped: no look changed |

## Agents cannot attach saved AI keys, 2026-12-27

| Check | Result |
| --- | --- |
| `attach_file` on `openrouter.json` and on `agent-secrets/env.*` | attached before (test failed), refused now |
| The same through a link to the file, a link to the folder, `files/../`, capitals, and the half-written `.partial` files | refused |
| Normal files | still attached |
| Rust and TypeScript tests | passed: 1198 and 2625, 11 Rust tests ignored |
| Real app | skipped: no screen changed, the tests run the real MCP server |

## ChatGPT as an agent, and the model picker, 2026-12-27

Everything ran against a stand-in for OpenAI on this computer. No real sign-in was made.

| Check | Result |
| --- | --- |
| Sign-in: first time, again with the same registration and host id, a different account on purpose, cancel, plan use not allowed and then asked again | passed (tests) |
| Attacks on the way back: wrong, missing and guessed state, second use, swapped, missing and repeated `client_id`, other issuer | refused; the real answer still works afterwards |
| Attacks on the ID token: `alg` none and HS256, unknown or missing key id, no, random and borrowed signature, wrong issuer, audience, nonce, expiry, subject | refused, nothing saved. The first version of the signature test proved nothing (it failed on the nonce); found by breaking the code on purpose, then rewritten |
| Token file: owner only, links planted at `chatgpt.json` and `partial-chatgpt.json`, `attach_file` also in capitals and through links, backup rules | passed (tests) |
| Tokens in events, errors, status or the conversation file, also when the server echoes them | none found |
| Renewal: 12 sessions at once renew once, 401 renews once, a revoked session asks nobody again, no internet and 503 keep the sign-in, signing out during a renewal | passed (tests) |
| Turns: streaming, thoughts, tool rounds with sealed reasoning, stop, resume, rewind, all five access modes with a read, an edit and a delete tool, usage limit before and in the stream, cut-off replies, a 70 MB line | passed (tests with the stand-in MCP server) |
| Card: signed out (calm), waiting, signed in, ended, problem; after the sign-in the session is ready without a restart | passed (rendered in unit tests) |
| Model picker: models and pinned agents, arrow keys in the order they are seen, marks for OpenRouter and ChatGPT | passed (unit tests) |

The real app and a real ChatGPT account, the same day: a test copy with its own data folder. The owner signed in by hand. The window was often on another desktop, so clicks and typing came from a script inside the test copy, not from a real mouse.

| Check | Result |
| --- | --- |
| Sign-in, then closing and opening the app | passed: signed in, the account's own models listed |
| Manual mode: read a page, then create one | passed: asked first, nothing saved before Allow; heading, callout, table and Bangla saved as meant |
| Deny, and Plan mode | passed: nothing saved, the agent says so |
| Auto mode: folder, page, database with rows, link, move, rename, trash and restore in one message | passed in 26 s without a question |
| Auto mode: attach `/etc/hosts`, wipe the space | asked before attaching; refused the wipe |
| "Due tomorrow" | failed: agents were never told the date and wrote a wrong one. Fixed: every message now carries today's date. Passed after that |
| Stop in the middle of a long answer | passed: nothing more arrived |
| Another model in the same chat, and an old chat after a restart | passed: remembers what was said |
| A picture pasted in the message box | passed |
| A picture inside a note | failed: the agent only got its name. Fixed for ChatGPT and passed after that; no image data in the history file or on screen |
| Sign out | passed: tokens gone from the file, OpenAI told |
| Access token run out | passed: renewed once, new refresh token saved, file still owner-only |
| Tokens anywhere else in the data folder, logs or web view storage | none found |
| Model menu at 900 x 560: agents and setup always in view, arrow keys models first and then agents, Escape | passed |
| Card signed in and signed out, six themes, text 25 percent larger | passed: nothing cut off. The plan line was too pale (2.6), now as dark as the other hints |
| 40 models, long model names | unit tests only: this account has 9 |
| Usage limit, revoked session, declined plan use | stand-in only |

### ChatGPT load run, 2026-12-27

`cargo run --release -p folio-chatgpt-load -- --binary target/release/folio-mcp --users 1200` (the short version is in the normal tests: `crates/folio-mcp/tests/chatgpt_load.rs`). Everything on this computer: a stand-in for OpenAI, the real `folio-mcp`, a temporary folder and account per person.

| Check | Result |
| --- | --- |
| 1,201 people, 50 at once, 13,992 requests to the model, 41 s | 0 errors |
| 60 sessions on one sign-in that ran out 5 times | 300 turns, exactly 5 renewals |
| After each person: no words, email or token of anyone else in events, requests or files; the sign-in file whole and owner-only; each turn ended once; only allowed edits in the notes | passed |
| Left behind at the end: threads, `folio-mcp`, listeners, open files, folders | none |
| Memory of the program | 7 MB at the start, 62 MB halfway, 85 MB at the end. Does not return to the start: a run with 3,000 people stayed at about 35 MB in use from second 9 to 90, and `leaks` found 0, so it is kept by the allocator |
| Can the checks fail? Five faults put into a copy on purpose (edit without approval, renewals not in line, one shared token file, tokens kept after sign-out, a turn ending twice) | all found |
| Found and fixed: every closed thread of OpenRouter or ChatGPT left one thread and one open pipe behind | test failed before, passes now |
| Seen once in about 40 short and long runs: "folio.db-wal holds a token" | not seen again in 6,000 people; the check then matched any `eyJ`, which random bytes can form. It now looks for the start of a real token. The bytes of that one case were not kept |

### Pictures in notes for ChatGPT, 2026-12-27

| Check | Result |
| --- | --- |
| `read_attachment` on a picture reaches ChatGPT as a picture, stays visible in the open thread, is not in the tool card, events or history file | failed before, passes now (tests) |
| Broken or over 5 MB picture, model that takes none, OpenRouter unchanged | passed (tests) |
| With a real ChatGPT account | not run here |

### Thinking level for ChatGPT, and signing out of both, 2026-12-27

| Check | Result |
| --- | --- |
| Levels of the chosen model, kept on a model switch when the new model has it, odd levels left out, a refused level told to the person | passed (tests with the stand-in) |
| Load run with another level on every turn: 1,201 people, 50 at once, 13,992 requests, 41 s | 0 errors, each request carried the picked level |
| 2,601 people, 29,262 requests, 89 s, for the memory | 0 errors, 62 MB halfway, 59 MB at the end |
| Signing out of AbabilX asks about ChatGPT: both, only AbabilX, cancel; ChatGPT is removed also when the AbabilX sign-out fails | passed (unit tests) |
| Thinking levels with a real ChatGPT account, and the sign-out question in the real app | not run |
| An AbabilX sign-in that ends elsewhere | does not ask; ChatGPT stays signed in |

### Desktop shortcuts, 2026-12-28

| Check | Result |
| --- | --- |
| Tests first | The shortcut defaults and space matching tests failed before implementation. The final frontend suite passed 2,634 tests. The production build passed with a bundle-size warning. |
| Rust integration | 1,259 passed, 0 failed, 12 ignored by the suite. The sandbox initially denied the account test's loopback listener. The run with loopback access passed. |
| Native macOS | The isolated Tauri app accepted all seven shortcuts using scripted key events. Folder creation revealed collapsed ancestors and focused rename. New Page opened in the selected folder. Find, search, and the space picker returned focus after Escape. Agent opened and focused its composer. The saved note and picker worked after reloading the WebView. App close and reopen and undo were not tested in this run. |
| Windows | The tests matched Ctrl bindings for all seven actions. A Windows desktop run was unavailable. |
| Themes and layout | Picker bounds passed in light, dark, black, nord, paper, and rose at 1280 × 820 with the sidebar closed and agent panel open. The native spacing check measured 0 px before the fix and 4 CSS px afterward. Small and wide windows, split view, contrast across all themes, and the editor font and size matrix were not tested in this run. |
| Bangla and keyboard | Mixed Bangla and English filtering passed. Enter and Shift+Enter stepped through Find results. Escape respected IME composition in the space picker. Command+B kept Bold in the editor, including after Escape, and toggled the sidebar outside text fields. Focus was visible in the picker. Reduced motion was not separately exercised. |
| Large and odd data | Missing recent-space IDs and empty matches were checked in unit tests. Large notebooks, trashed pages, and two writers were not tested for this feature. An agent was not prompted to write notes during this run. |
| Security | A markup-like space name rendered as text. Search stayed in the active space. The app lock and modal blocked background shortcut actions. Holding New Page did not create duplicate pages. No security bugs were found in these checks. |

### First-run onboarding, 2026-12-28

| Check | Result |
| --- | --- |
| Tests first | New four-page ordering and resume tests failed before implementation. The final frontend suite passed 2,637 tests. The production build passed with its bundle-size warning. |
| Rust integration | 1,259 passed, 0 failed, 12 ignored by the suite. |
| Native macOS | The four distinct pages opened in order with their own mascot art. Name validation, local profile save, the AbabilX skip route, and both agent options passed. The account screen uses the existing browser sign-in. Live AbabilX and ChatGPT sign-ins, uploading a real avatar, and registering an installed agent were skipped. |
| Real first note | Repeated clicks created a single note in Home. The sidebar showed it selected and the editor received focus. The save confirmation followed the body write. Opening the workspace directly completed onboarding without adding a note. Undo, redo, WebView reload, and full app relaunch preserved the expected state. |
| Themes and layout | Every onboarding page fit at 900 × 560 in light, dark, black, nord, paper, and rose. A fixture with 50 installed agents scrolled inside its own panel and kept the actions visible. A Windows run and the editor font and split-view matrix were unavailable in this run. |
| Keyboard, motion, and Bangla | The profile field received focus, Escape worked, and background shortcuts stayed blocked. The artwork remained visible with reduced motion. Mixed Bangla and English persisted in the profile and note body. The operating-system reduced-motion toggle was skipped. |
| Large and odd data | Empty and single-note startup were exercised. Large notebooks, locked and trashed notes, two writers, live agent edits, and 1,000+ simulated users were skipped. |
| Security | A background keyboard shortcut initially acted behind the welcome. The modal guard fixed it. Repeated creation clicks were blocked and markup-like profile and note text stayed literal. An early QA launch made a legacy migration copy. Only that temporary copy was moved to Trash before testing against an empty database. |

### Required profile and optional connections, 2026-12-28

The resume regression failed before the fix. Frontend tests passed 2,638 with zero failures. The build passed with the chunk warning. In an isolated macOS WebView, the 6 px name focus ring had 8 px of right clearance at 900 × 560 and 159 px at 1280 × 820. Welcome resisted Escape, blank profile submission was disabled, and only AbabilX and Agents had the 12 px skip link. Both skips worked after saving the profile. This supersedes direct workspace access from Welcome. No additional security issues surfaced. Windows and the wider QA matrix were skipped for this focused rerun.

### Windows title bar and window size, 2026-12-28

Run on macOS with an isolated home folder and a build that reported itself as Windows. No real Windows PC was available, so nothing below was seen on Windows itself.

| Check | Result |
| --- | --- |
| Tests first | The tests for covered layers, window fit, page window options and drawn icons failed before the code. |
| Buttons | Minimize, maximize, restore and close were reachable in every state. Minimize, maximize and restore were pressed and worked. Close was not pressed. |
| Covered layers | The first version of the bar hid the top of the file viewer and the toast. Both now start below it. Settings fit at 900 × 560. The lightbox and centre dialogs got the same rule but were not opened. |
| Window size | A window asked to be 1400 px high opened at 882 px, the full usable height of the screen. Page and preview windows use the same Tauri option but were not opened. |
| Themes | Light, dark, black, nord, paper and rose passed with the gradient sidebar. The plain sidebar was skipped. |
| macOS | The bar was absent and the layout started at the same 8 px as before. |
| Security | The three window permissions apply only to the main window on Windows. Page, preview and capture windows did not get them. No security bugs were found. |
| Skipped | Real Windows: dragging, edge resizing, snap layouts, taskbar behaviour and display scaling. Also split view, the agent panel, the lock screen, editor font sizes and Bangla, which this change does not touch. |

### Share by link and Open in Folio Note, 2026-12-28

Run on macOS in a separate test build with its own home folder, made-up notes and a stand-in server on this computer. Buttons were pressed by a script inside that build. Nothing reached the real server.

| Check | Result |
| --- | --- |
| Automated tests | Frontend 2,811 passed, 0 failed. Rust workspace 1,306 passed, 0 failed, 12 ignored by the suite. |
| Sharing | First share, cancel in the middle, 15 days, update and turn off passed. The sent photo had no place or camera and stayed the right way up. |
| Opening | `folionote://share/<code>` passed with the app open, and with the app closed and locked: it waited for the PIN. The page and its files were saved in the chosen space. A pasted link of another site was refused. |
| Themes | Text contrast was measured for the first-share view in light, dark, black, nord, paper and rose. Light, dark and paper were also looked at. |
| Layout, Bangla, keyboard | A long Bangla title wraps. A lower dialog scrolls. Escape closes. The rule that keeps the focus in the dialog between steps was added after this run and was not seen in the app. |
| Skipped | The real server and the real browser sign-in, Windows (link registration, single instance), a real 900 × 560 window, split view, page windows, reduced motion, the largest font size and 1,000+ simulated users. |

### Share a folder by link, 2026-12-30

Run on macOS in a separate test build with its own data folder, made-up notes and a stand-in server on this computer. The web side ran in a copy of the Docs site with the new viewer. Nothing reached the real server.

| Check | Result |
| --- | --- |
| Automated tests | Frontend 2,899 passed, 0 failed. Rust workspace 1,326 passed, 0 failed, 12 ignored by the suite. Docs site 541 passed, 0 failed. Type checks clean. |
| Sharing | A folder with 2 pages and 3 files was sent with one link. Update, 15 days, turn off, and a link that the server no longer had passed. The sent document had no local id, no path, no sub-page and no folder inside the folder. |
| Limits | 8 items, no items and 28 MB were refused in the dialog before anything was sent. |
| Folder changed while the dialog was open | Nothing is sent. The new list is shown first, and the next press sends it. |
| Opening | A pasted link was saved as one new folder with its items in order. A link between two pages pointed at the new page. |
| Web page | The list is open at the left, and on top at 390 px. Item links worked by click, middle click, Cmd-click and Enter. Pictures, a PDF card and a text file card were shown. Light and dark were looked at. |
| Themes, Bangla | The share dialog was looked at in light, black, nord, paper, rose and the dark start theme. Long Bangla and English titles wrap in the dialog and end in dots in the list. |
| Security | Script in titles stayed text. `javascript:`, `data:`, local and out-of-range links became plain text or did nothing. Files of another server were not asked for. 6 items, no items, an unknown kind and an unknown block were refused. Found and fixed before this run: an attachment with the key "missing" could stand in for a lost file, and a page added while the dialog was open could be sent unseen. |
| Frame without an origin | Passed on docs.ababilx.com after the viewer went live, with a sample folder that was only in the test browser. |
| Skipped | Skipped: the real server, Windows, a real 900 × 560 window, split view, audio and video items in the web page, the largest font size, the system's reduced motion and 1,000+ simulated users. |

## Shared link pasted in a search box (2026-12-30)

A link to a shared note typed or pasted in Cmd+K or in the sidebar filter shows "Open shared note". Page windows do not offer it: they have no shared note dialog.

- Tests first, unit tests (`bun test`, 2912 pass, 0 fail) and `bunx tsc --noEmit`: passed.
- Security (evil links, link inside other text, locked app, build without addresses, note already open or saving), unit tests only: passed.
- In a separate test build on macOS, driven by a script inside it: the row in Cmd+K, Enter, the dialog with the save button focused, the saved folder with its 4 items, and the row in the sidebar in all six themes: passed. A file whose content did not match the promised one was refused and nothing was saved.
- The hand over a link in a page (the text cursor was shown before): the computed cursor is `pointer` in the real app. Not looked at with a mouse.
- Window sizes, font sizes, Windows, reduced motion: skipped.
- Agent output: not affected.

## Links between the pages of a shared folder on the web (2026-12-30)

A link to another page of the same shared folder is drawn on the web as in the app: icon and the name the page has now. Before, it was a plain link with the text from when it was made.

- Tests first: `bun test` 2,914 pass, 0 fail, and `bunx tsc --noEmit` clean.
- In the viewer on this computer: click, middle click and Enter open the page, the hand is shown, at 1100 and 390 px: passed. Only the light theme was looked at.
- A link to a page that is not in the share stays plain text, so its name and id are not told to readers.

## Web search for the ChatGPT agent (2027-01-01)

ChatGPT can search the web with OpenAI's own `web_search`. Live pages are opened only in Bypass mode.

- Tests first, then the whole Rust workspace (1,336 passed, 0 failed, 12 ignored by the suite), `bun test` (2,914 passed, 0 failed) and `bunx tsc --noEmit`: passed. The ChatGPT side was a stand-in server on this computer.
- Access modes: all five, and a switch from Bypass to Auto in one conversation: passed.
- A model that refuses the search still answers, also when it refuses reasoning summaries too: passed.
- Security (script and `folio://` addresses as sources, a title or address that tries to end its link, 500 sources, very long searches): passed in tests.
- Real ChatGPT account (the sign-in of a test copy, `gpt-6-luna`, made-up notes), run through the agent code without the app window: an English and a Bangla search in Auto, a live page in Bypass, and a follow-up question without a new search: passed. The answers had their sources as links in the text, so no `Sources:` line was added.
- Files with the same real account and the real note tools on made-up notes: reading a picture and a PDF, making a page with a table, a to-do list and a diagram, and making a `.md` file: passed. Making a picture: failed, OpenAI answers 400 `subscription_sharing_unsupported_capability` to `image_generation`. Making a PDF: failed, `code_interpreter` is refused too and Folio Note has no tool for it. In both cases the agent said plainly that it cannot.
- Skipped: the real app window, themes, window and font sizes, Windows, and 1,000+ simulated users. No screen was changed.

## Pictures and PDFs made by an agent (2027-01-01)

`draw_picture` and `make_pdf`, run on macOS in a separate test app with its own data folder, started hidden.

- Tests first, then the last full run: Rust workspace 1,365 passed, 0 failed, 12 ignored; `bun test` 2,915 passed, 0 failed; `bunx tsc --noEmit` clean.
- Real app: a page with Bangla, a table, a to-do list, a callout, math, a diagram and a picture became a 4 page A4 PDF in 1 second. It was looked at page by page: passed.
- Real ChatGPT account (`gpt-6-luna`) in Auto mode, with one request: page, table, drawn apple and PDF, no question asked: passed.
- Odd pages: empty, with a cover, locked, 1,000 to-dos, 400 long paragraphs, a broken diagram, broken math, a lost picture, three requests at once: passed. Nothing was left behind.
- Security: a page with script, an iframe to a local file and a `javascript:` link still made a PDF. In tests, drawings that point to local files or addresses stayed empty, a drawing that multiplies itself was refused, and a file name could not leave its folder.
- Windows: the built app made a PDF and a picture on GitHub's Windows machine, and the PDF was looked at: passed, but the paper is Letter instead of A4. Every Windows build repeats this check. Linux: not supported.
- App lock: with a PIN set and the app locked, a PDF is still made: passed (macOS).
- Skipped: the panel's look of the two new steps, window and font sizes, 1,000+ simulated users.

## Files in notes that every agent can read (2027-01-01)

New: PowerPoint, spreadsheets, and the pictures inside Word and PowerPoint files. OpenRouter models that can see now get the pictures of notes too.

- Real agents through Folio Note's own code, in Auto mode, with made-up files on one page (slides with a picture, Word, PDF, picture, spreadsheet with Bangla) and 7 questions: Claude Code 7 of 7, Antigravity 7 of 7, ChatGPT 7 of 7.
- OpenRouter: only against a stand-in server: passed. No real request was sent, as that costs credits.
- Real files of one Mac, read on that Mac only: pptx 17 of 18, xlsx 11 of 11, xls 2 of 3, docx 22 of 23, pdf 25 of 25. At least one of the failures is a lock file of Word (`~$...`).
- Spreadsheets written by SheetJS as xlsx, xls, xlsb and ods: the same table from all four.
- Security: damaged files, a zip that unpacks to 30 MB, a cell at XFD1048576, and links that leave the file: refused or harmless, and the server went on.
- Skipped: scanned PDFs (no text recognition), chart numbers, .doc and .ppt: not read, and the agent is told. The app window, Windows and 1,000+ simulated users were not run.

## GenUI v1

- Tests first, passed after fixes. The parser was missing, MCP instructions omitted the fence and the language picker needed JSON highlighting.
- Agent output, partial. Completed reply rendering, incomplete fence fallback and MCP page creation passed. Visual parity and live agent readback remain unchecked.
- Security and unusual data, unit only. Script markup escaped, unknown fields, malformed JSON, negative bars, nonfinite numbers, empty lists, 101 items and oversized input rejected. Links and paths are plain text.
- Bangla, unit only. Mixed English and Bangla rendered to static markup.
- Skipped because no isolated Tauri UI harness was available in this checkout. Create/edit/undo/reopen, all six themes, window and pane combinations, font variants, long Bangla wrapping, keyboard/focus and reduced motion, locked and trashed pages and concurrent writers still need app checks.

## Interactive GenUI follow-up

- Tests first, fixed. Missing templates, slash command, selection context and empty SVG titles were reproduced. The unit suite covers malformed data, escaping, unsupported commands, dashboard limits, chart titles, numeric sorting, filtering, print mode and agent action visibility.
- Passed in a temporary Tauri fixture with an isolated SQLite store, real editor and viewer node views. Created a page, edited source, verified invalid input fallback, undid, saved, reloaded and reopened the app. The five source blocks matched and all nine panels mounted.
- Passed automated layout checks at 320, 540, 900 and 1220 px content width, 12 px serif and 24 px mono in light, dark, black, nord, paper and rose. No panel overflow or identical text/background colours. Mixed Bangla and English included. Full shell pane combinations, IME, VoiceOver, visual contrast audit and physical keyboard navigation skipped because the fixture drives component controls programmatically.
- Passed focus, Escape to clear, sorting, chart switching and selected item and filtered row attachments in the agent store. No live model call. No animation introduced. Shared viewer mounted nine panels without agent actions or editing. No public share created.
- Passed isolated MCP PDF export. Three pages, five table rows and expanded answers. Bangla text extraction was imperfect. Glyph fidelity not manually verified.
- Security checks passed for escaped labels, unknown actions, malformed, oversized and nested input. No new URL or file handling. Dedicated locked, trashed and simultaneous-writer widget scenarios skipped, as this fixture exercised a single editable page.
- 1,001 sequential static render/filter cycles passed. The separate 1,001-user ChatGPT/MCP simulator failed its memory guard (339 MB halfway, 683 MB after users). No attribution to GenUI established.
- Optimized release rerun passed with the absolute MCP executable path. 1,001 people, 11,742 requested replies, 34.8 seconds, 0 errors, 62 MB halfway and 84 MB after cleanup. The first relative-path release attempt could not start the tools in the isolated working directories.

## GenUI visual refresh and note-writing guidance

- Tests first. Added chart control and label assertions and MCP guidance checks. Corrected the chart test fixture to select the line template by type. All 2,890 frontend tests and the two rich block integration tests passed.
- Isolated Tauri fixture passed source editing, undo, database reload, chart switching, selection attachment, filtering, Escape, sorting and viewer controls. Inspected a screenshot of the bilingual dashboard at reading width. Automated overflow checks passed with six themes, two fonts and four content widths.
- Print DOM contained nine widgets, three charts, five rows and expanded details. Final printed pages, manual screen reader input, physical keyboard traversal, app relaunch, full pane combinations and concurrent or locked page editing were not rerun for this styling change.
- Security regression checks covered escaped labels, size limits and no agent action in the public viewer. No external model request was made. The guidance is a default and agents may vary in how they follow it.

## GenUI before the 0.0.14-beta release

- New, tests first: Word export of widgets as headings and tables, a message under a block that cannot be drawn, and a "Check:" note to the agent that saved it (`crates/folio-mcp/src/tools/doc/genui_check.rs`, same rules as `parse-widget.ts`).
- Found by looking at a real PDF and fixed: a line of text was cut in half between two pages, widgets touched each other, metric cards had no padding, line breaks in details were lost and the area chart was a solid block. The PDF was made again and looked at: 4 pages, Bangla and English, 60 table rows, nothing cut.
- Passed in the real app (test copy with its own data): 9 widgets drawn, 2 broken blocks explained, no sideways overflow in light, dark, black, nord, paper and rose at the normal window size, table filter, and "Attach to agent" put its chip in the composer.
- Security: broken, oversized, nested and unknown input refused on both sides. The note to the agent never repeats text of the block.
- Skipped: screenshots of the app window (macOS did not allow them), the exported Word file in Word itself (its XML was checked), other window sizes for the new message, a live model call, 1,000+ simulated users, a Windows PC. Shared pages on the web show a widget as code until the Docs site gets the new viewer.

## Writes from agents in other apps (2027-01-03)

- Cause: no tool sent `openWorldHint`, so Codex treated every write as one that may reach the internet and refused it with "MCP tool call requires approval, but approval policy is never". Folio Note never received the call.
- Fixed, tests first: every tool says `openWorldHint: false` (the connector makes no network calls), `trash_node` is no longer marked destructive because the user can restore the item for 30 days, and `delete_database_field`, which deletes for good, keeps its mark and no longer runs inside `batch`.
- Passed with the real Codex 0.180.0 (policy `never`) on an empty test notebook: refused before the change; after it, create space, page and database, add a field, append, edit, trash, restore and batch all worked. `delete_database_field` was still refused by Codex.
- Passed: 1,293 Rust tests (9 ignored) and 2,900 frontend tests. Eight tries to get `delete_database_field` through `batch` failed, and a locked page stayed locked.
- Skipped: the Tauri app's own crate tests, themes, sizes and fonts (no screen changed), the ChatGPT, Claude and Gemini desktop apps, a Windows PC, 1,000+ simulated users.
