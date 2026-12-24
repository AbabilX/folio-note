const ASKING_WORDS = new Map(Object.entries({
  Added: "Add",
  Attached: "Attach",
  Changed: "Change",
  Checked: "Check",
  Created: "Create",
  Deleted: "Delete",
  Duplicated: "Duplicate",
  Edited: "Edit",
  Found: "Find",
  Inserted: "Insert",
  Listed: "List",
  Looked: "Look",
  Made: "Make",
  Moved: "Move",
  Opened: "Open",
  Renamed: "Rename",
  Replaced: "Replace",
  Restored: "Restore",
  Rewrote: "Rewrite",
  Searched: "Search",
  Updated: "Update",
  Wrote: "Write",
}));

export function askingVerb(label: string): string {
  const [first] = label.split(" ", 1);
  const asking = ASKING_WORDS.get(first);
  return asking ? asking + label.slice(first.length) : label;
}
