# Folio Note — rules for agents

## Processing / progress animation
- Every "working" state in the app uses the **liquid fill** progress animation: a shape that fills with liquid (a gentle wave on top) as work goes on.
- This covers the whole user journey: page and app loading, saving, uploads and attachments, import, export, backup and restore, update download, agent / Cmd+J runs, test-key checks, and any other wait.
- Known progress (n of total, bytes, percent): the liquid level shows the real amount.
- Unknown progress: the liquid rises and falls in a slow loop; never fake a percent.
- Do not add spinners, dots or bars for new work; replace old ones when touching that screen.
- Keep one shared component for it; respect the reduced-motion setting (static fill level, no wave).

## Definition of done for every feature
A feature is done only when every line below was checked and the result written down in `docs/QA-notion-grade-editor.md` (passed, failed, skipped with the reason). Never mark a line passed that was not run.
- **Tests first:** the failing unit test, then the code. Rust store and MCP changes get store and MCP tests too.
- **End to end in the real app:** the Tauri test app with its own data folder, never the user's notes and never a browser. Create, edit, undo, reload, close and reopen, then check the data is still right.
- **Every theme:** light, dark, black, nord, paper, rose. Text, borders, chips, menus and empty states stay readable. Colours come from the theme variables.
- **Responsive:** smallest window (900 x 560), normal, wide, split view, sidebar open and closed, agent panel open. Nothing is cut off or overlaps.
- **Font size:** small text, the largest editor font size, serif and mono. Text never grows on its own, and layouts hold.
- **Bangla:** long Bangla titles and mixed Bangla and English text render and wrap well.
- **Agent output:** what an agent writes through the MCP tools appears in the app exactly as meant, and reading it back gives the same text.
- **Keyboard and motion:** reachable by keyboard, Escape closes, focus is visible, reduced motion is respected.
- **Large and odd data:** empty, one item, 1000+ items, very long text, locked page, trashed page, two writers.
- **Security:** try to break it (script in text, bad links, path tricks, oversized input) and fix what is found.
