import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import { useAgentStore } from "../../../stores/agent-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { derivePanelMood, moodLabel } from "../model/agent-mood";
import { useDismiss } from "../shared/use-dismiss";
import { ThreadList } from "../thread-list/thread-list";
import { MoreMenu } from "./more-menu";
import { canStartNewThread, newThreadHint } from "./new-thread-rule";
import type { MoreMenuId } from "./more-menu-items";
import { ThreadTitle } from "./thread-title";

export function AgentHeader() {
  const running = useAgentStore((state) => state.running);
  const starting = useAgentStore((state) => state.starting);
  const messages = useAgentStore((state) => state.thread.messages);
  const wide = useAgentStore((state) => state.wide);
  const newThread = useAgentStore((state) => state.newThread);
  const toggleWide = useAgentStore((state) => state.toggleWide);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const toggle = useLayoutStore((state) => state.toggle);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [menuAt, setMenuAt] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  useDismiss(historyRef, historyOpen, () => setHistoryOpen(false));
  const threadState = { running, messageCount: messages.length };
  const mood = derivePanelMood(messages, running, starting);

  function openMenu(button: HTMLButtonElement) {
    const rect = button.getBoundingClientRect();
    setMenuAt({ x: rect.left, y: rect.top, width: rect.width, height: rect.height });
  }

  function pickMenuItem(id: MoreMenuId) {
    setMenuAt(null);
    if (id === "history") setHistoryOpen(true);
    if (id === "setup") setSetupOpen(true);
    if (id === "wide") toggleWide();
    if (id === "close") toggle("right");
  }

  return (
    <header className="ap-head">
      <button className="ap-capsule ap-capsule-icon" title={newThreadHint(threadState)} aria-label="New thread" disabled={!canStartNewThread(threadState)} onClick={newThread}>
        <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.7} />
      </button>
      <div className="ap-capsule ap-head-center">
        <PeachMascot mood={mood} size={18} label={moodLabel(mood)} />
        <ThreadTitle />
      </div>
      <button
        className={`ap-capsule ap-capsule-icon${menuAt ? " ap-capsule-on" : ""}`}
        title="More"
        aria-label="More"
        aria-haspopup="menu"
        aria-expanded={menuAt !== null}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => (menuAt ? setMenuAt(null) : openMenu(event.currentTarget))}
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={1.7} />
      </button>
      {menuAt && <MoreMenu at={menuAt} wide={wide} onPick={pickMenuItem} onClose={() => setMenuAt(null)} />}
      <div ref={historyRef} className="ap-head-history">
        {historyOpen && <ThreadList close={() => setHistoryOpen(false)} />}
      </div>
    </header>
  );
}
