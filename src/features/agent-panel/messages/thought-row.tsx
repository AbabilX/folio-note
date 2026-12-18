import { PeachMascot } from "../../../components/peach-mascot";

interface ThoughtRowProps {
  text: string;
  running: boolean;
}

export function ThoughtRow({ text, running }: ThoughtRowProps) {
  return (
    <details className={`ap-thought${running ? " ap-thought-busy" : ""}`}>
      <summary className="ap-thought-summary">
        {running && <PeachMascot mood="thinking" size={18} />}
        <span className="ap-thought-label">{running ? "Thinking…" : "Thought briefly"}</span>
      </summary>
      <div className="ap-thought-body">{text}</div>
    </details>
  );
}
