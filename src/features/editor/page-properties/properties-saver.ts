import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { pendingChange, type PendingChange } from "./pending-change";
import { EMPTY_PROPERTIES, applyChange } from "./properties-model";

interface SaverInput {
  read: () => Promise<PageProperties>;
  write: (change: PropertiesChange) => Promise<PageProperties>;
  onChange: (properties: PageProperties) => void;
  onError: (error: unknown) => void;
}

export function createPropertiesSaver({ read, write, onChange, onError }: SaverInput) {
  let saved: PageProperties | null = null;
  let waiting: PendingChange[] = [];
  let finishedWrites = 0;
  let queue = Promise.resolve();

  const apply = (properties: PageProperties, pending: PendingChange) => applyChange(properties, pending(properties));
  const shownNow = () => waiting.reduce(apply, saved ?? EMPTY_PROPERTIES);
  const show = () => saved && onChange(shownNow());

  async function load() {
    const writesBefore = finishedWrites;
    try {
      const found = await read();
      if (waiting.length > 0 || writesBefore !== finishedWrites) return;
      saved = found;
      show();
    } catch {
      return;
    }
  }

  async function writeOne(pending: PendingChange) {
    try {
      const change = pending(await read());
      saved = await write(change);
      finishedWrites += 1;
      waiting = waiting.slice(1);
      show();
    } catch (error) {
      waiting = waiting.slice(1);
      show();
      onError(error);
      await load();
    }
  }

  function save(change: PropertiesChange) {
    const pending = pendingChange(change, shownNow());
    waiting = [...waiting, pending];
    show();
    queue = queue.then(() => writeOne(pending));
  }

  return { load, save };
}
