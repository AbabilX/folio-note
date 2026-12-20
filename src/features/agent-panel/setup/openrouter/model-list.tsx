import { LiquidFill } from "../../../../components/liquid-fill";
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { openRouterApi } from "./model/openrouter-api";
import { categoryCounts, defaultCategory, MODEL_CATEGORIES, modelsForCategory, type ModelCategory } from "./model/model-categories";
import { priceText, type OpenRouterModel } from "./model/openrouter-view";

interface ModelListProps {
  current: string;
  busy: boolean;
  onChoose: (model: string) => void;
}

export function ModelList({ current, busy, onChoose }: ModelListProps) {
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<ModelCategory | null>(null);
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

  const category = picked ?? defaultCategory(models, current);
  const counts = categoryCounts(models, query);
  const shown = modelsForCategory(models, query, category, current);

  return (
    <div className="or-models">
      <div className="or-models-head">
        <span className="ap-key-label">Model {current ? <code>{current}</code> : "(OpenRouter's pick)"}</span>
      </div>
      <label className="or-search">
        <HugeiconsIcon icon={Search01Icon} size={13} strokeWidth={1.8} />
        <input placeholder="Search models that can use tools" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="or-tabs" role="tablist" aria-label="Model category">
        {MODEL_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === category}
            className={`or-tab${item.id === category ? " or-tab-on" : ""}`}
            onClick={() => setPicked(item.id)}
          >
            {item.label} <span className="or-tab-count">{counts[item.id]}</span>
          </button>
        ))}
      </div>
      {loading && <p className="ap-setup-hint"><LiquidFill size="xs" label="Loading models" /> Loading models…</p>}
      {problem && <p className="ap-setup-hint">{problem}</p>}
      {!loading && !problem && shown.length === 0 && <p className="ap-setup-hint">No models match.</p>}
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
              <span className="or-model-name" title={model.name}>{model.name}</span>
              <span className="or-model-meta" title={model.id}>{[model.id, priceText(model)].filter(Boolean).join(" · ")}</span>
              {model.id === current && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2} className="or-model-tick" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
