export type Patch<State> = (state: State) => State;

export interface Job<State, Result> {
  write: () => Promise<Result>;
  patch?: Patch<State>;
  settle?: (result: Result) => Patch<State>;
  reload?: boolean;
  onFail?: () => void;
}

interface SessionInput<State> {
  read: () => Promise<State>;
  onChange: (state: State) => void;
  onError: (error: unknown) => void;
  onLoadError: (error: unknown) => void;
}

export function createOptimisticSession<State>({ read, onChange, onError, onLoadError }: SessionInput<State>) {
  let saved: State | null = null;
  let pending: Patch<State>[] = [];
  const held = new Map<string, Patch<State>>();
  let finishedWrites = 0;
  let startedReads = 0;
  let appliedRead = 0;
  let queue: Promise<unknown> = Promise.resolve();

  const shown = () => saved && [...pending, ...held.values()].reduce<State>((state, patch) => patch(state), saved);

  function show() {
    const state = shown();
    if (state) onChange(state);
  }

  async function load(): Promise<void> {
    const readNumber = ++startedReads;
    const writesBefore = finishedWrites;
    try {
      const found = await read();
      if (writesBefore !== finishedWrites) return load();
      if (readNumber < appliedRead) return;
      appliedRead = readNumber;
      saved = found;
      show();
    } catch (error) {
      onLoadError(error);
    }
  }

  async function perform<Result>({ write, patch, settle, reload, onFail }: Job<State, Result>): Promise<Result | null> {
    const finish = () => {
      finishedWrites += 1;
      pending = pending.filter((other) => other !== patch);
    };
    try {
      const result = await write();
      if (saved && patch) saved = patch(saved);
      if (saved && settle) saved = settle(result)(saved);
      finish();
      show();
      if (reload) await load();
      return result;
    } catch (error) {
      finish();
      onFail?.();
      show();
      onError(error);
      await load();
      return null;
    }
  }

  function run<Result>(job: Job<State, Result>): Promise<Result | null> {
    if (job.patch) {
      pending = [...pending, job.patch];
      show();
    }
    const done = queue.then(() => perform(job));
    queue = done;
    return done;
  }

  function hold(key: string, patch: Patch<State> | null) {
    if (patch) held.set(key, patch);
    else held.delete(key);
    show();
  }

  return { load, run, hold, shown };
}

export type OptimisticSession<State> = ReturnType<typeof createOptimisticSession<State>>;
