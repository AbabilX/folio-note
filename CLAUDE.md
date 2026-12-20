# Folio Note — rules for agents

## Processing / progress animation
- Every "working" state in the app uses the **liquid fill** progress animation: a shape that fills with liquid (a gentle wave on top) as work goes on.
- This covers the whole user journey: page and app loading, saving, uploads and attachments, import, export, backup and restore, update download, agent / Cmd+J runs, test-key checks, and any other wait.
- Known progress (n of total, bytes, percent): the liquid level shows the real amount.
- Unknown progress: the liquid rises and falls in a slow loop; never fake a percent.
- Do not add spinners, dots or bars for new work; replace old ones when touching that screen.
- Keep one shared component for it; respect the reduced-motion setting (static fill level, no wave).
