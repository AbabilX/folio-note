export type DiagramScheme = "light" | "dark";

export type DiagramResult = { svg: string } | { error: string };

type MermaidApi = typeof import("mermaid").default;

let mermaidLoading: Promise<MermaidApi> | null = null;
let renderCount = 0;
const finishedDiagrams = new Map<string, DiagramResult>();

function loadMermaid(): Promise<MermaidApi> {
  mermaidLoading ??= import("mermaid").then((module) => module.default);
  return mermaidLoading;
}

export function currentScheme(): DiagramScheme {
  return getComputedStyle(document.documentElement).colorScheme.includes("dark") ? "dark" : "light";
}

function errorText(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.split("\n").slice(0, 4).join("\n");
}

async function drawDiagram(source: string, scheme: DiagramScheme): Promise<DiagramResult> {
  const mermaid = await loadMermaid();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: scheme === "dark" ? "dark" : "default",
    fontFamily: getComputedStyle(document.body).fontFamily,
  });
  renderCount += 1;
  const id = `folio-mermaid-${renderCount}`;
  try {
    await mermaid.parse(source);
    const { svg } = await mermaid.render(id, source);
    return { svg };
  } catch (error) {
    return { error: errorText(error) };
  } finally {
    document.getElementById(id)?.remove();
    document.getElementById(`d${id}`)?.remove();
  }
}

let queue: Promise<unknown> = Promise.resolve();

export function renderMermaid(source: string, scheme: DiagramScheme): Promise<DiagramResult> {
  const key = `${scheme}\n${source}`;
  const known = finishedDiagrams.get(key);
  if (known) return Promise.resolve(known);
  const result = queue.then(() => drawDiagram(source, scheme));
  queue = result.catch(() => undefined);
  return result.then((finished) => {
    if (finishedDiagrams.size > 200) finishedDiagrams.clear();
    finishedDiagrams.set(key, finished);
    return finished;
  });
}
