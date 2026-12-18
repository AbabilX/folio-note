export type KeyValueStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

export const SAVED_KEY_NAMES = ["settings", "shortcuts", "agent-prefs", "panes", "layout", "recent-opens", "last-page", "open-folders"];

export function moveOldStorageKeys(storage: KeyValueStorage, names: string[]): void {
  for (const name of names) {
    const oldValue = storage.getItem(`cairn-${name}`);
    if (oldValue !== null && storage.getItem(`folio-${name}`) === null) storage.setItem(`folio-${name}`, oldValue);
  }
}
