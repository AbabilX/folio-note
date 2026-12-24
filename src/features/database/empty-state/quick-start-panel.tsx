import { BookOpen01Icon, CheckListIcon, Rocket01Icon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { LiquidFill } from "../../../components/liquid-fill";
import { useDatabaseStore } from "../store";
import { applyQuickStart } from "./apply-quick-start";
import { QUICK_STARTS, type QuickStart } from "./quick-starts";
import "./empty-state.css";

const ICONS: Record<QuickStart["id"], IconSvgElement> = {
  tasks: CheckListIcon,
  reading: BookOpen01Icon,
  project: Rocket01Icon,
  empty: LayoutTable01Icon,
};

interface QuickStartPanelProps {
  databaseId: number;
  firstViewId: number;
  onWorking: (working: boolean) => void;
}

export function QuickStartPanel({ databaseId, firstViewId, onWorking }: QuickStartPanelProps) {
  const [working, setWorking] = useState<QuickStart["id"] | null>(null);

  async function start(chosen: QuickStart) {
    if (working) return;
    setWorking(chosen.id);
    onWorking(true);
    const store = useDatabaseStore.getState();
    await applyQuickStart(chosen, {
      addField: (name, kind) => store.addField(databaseId, name, kind),
      setOptions: (fieldId, name, options) => store.updateField(databaseId, fieldId, name, options),
      addView: (kind, name, config) => store.addView(databaseId, kind, name, config),
      changeFirstView: (name, config) => {
        store.saveViewConfig(databaseId, firstViewId, config);
        return store.renameView(databaseId, firstViewId, name);
      },
    });
    setWorking(null);
    onWorking(false);
  }

  return (
    <div className="db-start">
      <p className="db-start-title">What will you keep here?</p>
      <div className="db-start-cards">
        {QUICK_STARTS.map((choice) => (
          <button key={choice.id} type="button" className="db-start-card" disabled={working !== null} onClick={() => void start(choice)}>
            <span className="db-start-icon">
              {working === choice.id ? <LiquidFill size="sm" label={`Making ${choice.name}`} /> : <HugeiconsIcon icon={ICONS[choice.id]} size={20} strokeWidth={1.6} aria-hidden="true" />}
            </span>
            <span className="db-start-name">{choice.name}</span>
            <span className="db-start-about">{choice.about}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
