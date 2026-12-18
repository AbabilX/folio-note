import { SAVED_KEY_NAMES, moveOldStorageKeys } from "./old-storage-keys";

try {
  moveOldStorageKeys(localStorage, SAVED_KEY_NAMES);
} catch {}
