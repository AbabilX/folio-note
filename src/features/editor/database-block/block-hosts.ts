const hosts = new WeakMap<object, Map<string, HTMLElement>>();

function createHost(): HTMLElement {
  const host = document.createElement("div");
  host.className = "database-block";
  return host;
}

export function hostOf(editor: object, key: string, create = createHost): HTMLElement {
  const known = hosts.get(editor) ?? new Map<string, HTMLElement>();
  hosts.set(editor, known);
  const host = known.get(key) ?? create();
  known.set(key, host);
  return host;
}
