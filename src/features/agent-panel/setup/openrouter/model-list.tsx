import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { openRouterApi } from "./model/openrouter-api";
import { filterModels, priceText, type OpenRouterModel } from "./model/openrouter-view";

interface ModelListProps {
  current: string;
  busy: boolean;
  onChoose: (model: string) => void;
}

export function ModelList({ current, busy, onChoose }: ModelListProps) {
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [query, setQuery] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    openRouterApi
      .models()
      .then((list) => alive && setModels(list))
      .catch((error) => alive && setProblem(String(error)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const shown = filterModels(models, query);

  return (
    <div className="or-models">
      <div className="or-models-head">
        <span className="ap-key-label">Model {current ? <code>{current}</code> : "(OpenRouter's pick)"}</span>
      </div>
      <label className="or-search">
        <HugeiconsIcon icon={Search01Icon} size={13} strokeWidth={1.8} />
        <input placeholder="Search models that can use tools" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {loading && <p className="ap-setup-hint">Loading models…</p>}
      {problem && <p className="ap-setup-hint">{problem}</p>}
      <ul className="or-model-list" role="listbox" aria-label="OpenRouter models">
        {shown.map((model) => (
          <li key={model.id}>
            <button
              type="button"
              role="option"
              aria-selected={model.id === current}
              className={`or-model${model.id === current ? " or-model-on" : ""}`}
              disabled={busy}
              onClick={() => onChoose(model.id)}
            >
              <span className="or-model-name">{model.name}</span>
              <span className="or-model-meta">{[model.id, priceText(model)].filter(Boolean).join(" · ")}</span>
              {model.id === current && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2} className="or-model-tick" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
