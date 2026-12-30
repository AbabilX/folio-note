import { useCallback, useEffect, useState } from "react";
import { LiquidFill } from "../components/liquid-fill";
import { FolderView } from "./folder/folder-view";
import { readHostMessage, tellHost, type ProblemReason } from "./messages/host-messages";
import { NOTE_FORMAT } from "./note/read-note";
import { openNote, type OpenFolder, type OpenNote } from "./open-note";
import { NotePage } from "./page/note-page";
import { ProblemBoundary } from "./page/problem-boundary";

const PROBLEM_TEXT: Record<ProblemReason, string> = {
  "newer-format": "This note was made with a newer Folio Note.",
  invalid: "This note cannot be shown here.",
};

type Screen = { state: "waiting" } | { state: "problem"; reason: ProblemReason } | { state: "note"; count: number; open: OpenNote | OpenFolder };

export function Viewer() {
  const [screen, setScreen] = useState<Screen>({ state: "waiting" });

  const showProblem = useCallback((reason: ProblemReason) => {
    setScreen({ state: "problem", reason });
    tellHost({ type: "problem", reason });
  }, []);

  useEffect(() => {
    let newest = 0;

    async function show(value: unknown) {
      const count = (newest += 1);
      const opened = await openNote(value).catch(() => ({ reason: "invalid" as const }));
      if (count !== newest) return;
      if ("reason" in opened) showProblem(opened.reason);
      else setScreen({ state: "note", count, open: opened });
    }

    function receive(event: MessageEvent) {
      const message = readHostMessage(event, window.parent);
      if (!message) return;
      document.documentElement.dataset.theme = message.theme;
      if (message.type === "show") void show(message.note);
    }

    if (window.parent === window) return;
    window.addEventListener("message", receive);
    tellHost({ type: "ready", format: NOTE_FORMAT });
    return () => window.removeEventListener("message", receive);
  }, [showProblem]);

  if (screen.state === "problem") return <p className="fv-message" role="alert">{PROBLEM_TEXT[screen.reason]}</p>;
  if (screen.state === "waiting") return <div className="fv-message"><LiquidFill size="md" label="Opening note" /></div>;
  const sayShown = () => tellHost({ type: "shown" });
  return (
    <ProblemBoundary key={screen.count} onProblem={() => showProblem("invalid")}>
      {"folder" in screen.open ? <FolderView folder={screen.open.folder} onShown={sayShown} /> : <NotePage {...screen.open} onShown={sayShown} />}
    </ProblemBoundary>
  );
}
