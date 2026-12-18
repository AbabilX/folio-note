type KatexApi = typeof import("katex").default;

const SAFE_OPTIONS = { throwOnError: true, trust: false, strict: "ignore" as const, maxSize: 50, maxExpand: 1000 };

let katexLoading: Promise<KatexApi> | null = null;

function loadKatex(): Promise<KatexApi> {
  katexLoading ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(([module]) => module.default);
  return katexLoading;
}

function drawWith(katex: KatexApi, target: HTMLElement, latex: string, display: boolean) {
  try {
    katex.render(latex, target, { ...SAFE_OPTIONS, displayMode: display });
  } catch {
    target.textContent = latex;
    target.classList.add("math-error");
  }
}

export function renderLatex(target: HTMLElement, latex: string, display: boolean): Promise<void> {
  target.classList.remove("math-error", "math-empty");
  if (!latex.trim()) {
    target.textContent = display ? "Click to write an equation" : "math";
    target.classList.add("math-empty");
    return Promise.resolve();
  }
  target.textContent = latex;
  target.dataset.drawing = latex;
  return loadKatex().then((katex) => {
    if (target.dataset.drawing === latex) drawWith(katex, target, latex, display);
  });
}

export function renderMathIn(root: HTMLElement): Promise<void[]> {
  const elements = Array.from(root.querySelectorAll<HTMLElement>("[data-math-inline], [data-math-block]"));
  return Promise.all(elements.map((element) => renderLatex(element, element.getAttribute("data-latex") ?? "", element.hasAttribute("data-math-block"))));
}
