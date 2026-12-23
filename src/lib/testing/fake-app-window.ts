type Command = (args: Record<string, unknown>) => unknown;

export function installAppWindow(commands: Record<string, Command>) {
  const before = (globalThis as { window?: unknown }).window;
  const invoke = async (name: string, args: Record<string, unknown>) => commands[name]?.(args);
  const fake = Object.assign(new EventTarget(), {
    setTimeout: setTimeout.bind(globalThis),
    clearTimeout: clearTimeout.bind(globalThis),
    __TAURI_INTERNALS__: { invoke },
  });
  Object.assign(globalThis, { window: fake });
  return () => Object.assign(globalThis, { window: before });
}

export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
