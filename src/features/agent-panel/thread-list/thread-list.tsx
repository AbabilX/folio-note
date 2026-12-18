import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import { agentName } from "../model/setup";
import { whenLabel } from "../model/when";
import "./thread-list.css";

export function ThreadList({ close }: { close: () => void }) {
  const summaries = useAgentStore((state) => state.summaries);
  const agents = useAgentStore((state) => state.agents);
  const currentId = useAgentStore((state) => state.thread.id);
  const running = useAgentStore((state) => state.running);
  const loadSummaries = useAgentStore((state) => state.loadSummaries);
  const openThread = useAgentStore((state) => state.openThread);
  const remove = useAgentStore((state) => state.remove);
  const [query, setQuery] = useState("");
  const shown = summaries.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    void loadSummaries();
  }, [loadSummaries]);

  return (
    <div className="ap-popover ap-threads">
      <label className="ap-search">
        <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.7} />
        <input autoFocus placeholder="Search threads" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="ap-threads-list">
        {shown.length === 0 && <div className="ap-threads-empty">{summaries.length ? "No match" : "No past threads yet"}</div>}
        {shown.map((item) => (
          <div key={item.id} className={`ap-thread-row${item.id === currentId ? " ap-thread-row-on" : ""}`}>
            <button
              type="button"
              className="ap-thread-open"
              disabled={running}
              onClick={() => {
                void openThread(item.id);
                close();
              }}
            >
              <span className="ap-thread-title">{item.title}</span>
              <span className="ap-thread-meta">
                {agentName(agents, item.agent)} · {whenLabel(item.updated_at, Date.now())}
              </span>
            </button>
            <button type="button" className="ap-thread-delete" title="Delete thread" aria-label="Delete thread" onClick={() => void remove(item.id)}>
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.7} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
