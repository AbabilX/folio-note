import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { LiquidFill } from "../../../../components/liquid-fill";
import { chatGptApi, type ChatGptModel } from "./model/chatgpt-api";

interface ModelListProps {
  current: string;
  onChoose: (model: string) => Promise<void>;
  onProblem: () => void;
}

/** The live list of this account. OpenAI's first model is the default. */
export function ModelList({ current, onChoose, onProblem }: ModelListProps) {
  const [models, setModels] = useState<ChatGptModel[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    chatGptApi
      .models()
      .then((list) => alive && setModels(list))
      .catch((error) => {
        if (!alive) return;
        setProblem(String(error));
        onProblem();
      });
    return () => {
      alive = false;
    };
  }, [onProblem]);

  if (problem) return <p className="ap-setup-hint" role="alert">{problem}</p>;
  if (!models) return <p className="ap-setup-hint"><LiquidFill size="xs" label="Loading models" /> Loading models…</p>;
  if (models.length === 0) return <p className="ap-setup-hint">Your account has no models to offer right now.</p>;

  const chosen = models.some((model) => model.id === current) ? current : models[0].id;
  return (
    <div className="or-models">
      <span className="ap-key-label">Model</span>
      <ul className="or-model-list" role="listbox" aria-label="ChatGPT models">
        {models.map((model) => (
          <li key={model.id}>
            <button
              type="button"
              role="option"
              aria-selected={model.id === chosen}
              className={`or-model${model.id === chosen ? " or-model-on" : ""}`}
              onClick={() => void onChoose(model.id).catch((error) => setProblem(String(error)))}
            >
              <span className="or-model-name" title={model.name}>{model.name}</span>
              {model.id === chosen && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2} className="or-model-tick" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
