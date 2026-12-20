import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Loading03Icon, RepeatIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { DiffView } from "./diff-view";
import { PromptRow } from "./prompt-row";
import { openAgentSetup, type useInlineEdit } from "./use-inline-edit";

type InlineEditApi = ReturnType<typeof useInlineEdit>;

function ActionButton({ label, hint, icon, primary, onClick }: { label: string; hint: string; icon: typeof Tick02Icon; primary?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={`inline-edit-action${primary ? " inline-edit-action-primary" : ""}`} onClick={onClick}>
      <HugeiconsIcon icon={icon} size={14} strokeWidth={2} />
      {label}
      <kbd>{hint}</kbd>
    </button>
  );
}

function connect(api: InlineEditApi) {
  api.close();
  openAgentSetup();
}

export function PhaseBody({ api, original }: { api: InlineEditApi; original: string }) {
  const phase = api.edit?.phase;
  if (!phase) return null;
  if (phase.kind === "asking") return <PromptRow onSubmit={(instruction) => void api.submit(instruction)} />;

  if (phase.kind === "running") {
    return (
      <div className="inline-edit-status">
        <HugeiconsIcon icon={Loading03Icon} size={15} strokeWidth={2} className="inline-edit-spin" />
        <span>Writing…</span>
        <span className="inline-edit-grow" />
        <ActionButton label="Stop" hint="Esc" icon={Cancel01Icon} onClick={api.stop} />
      </div>
    );
  }

  if (phase.kind === "failed") {
    return (
      <div className="inline-edit-failed">
        <p role="alert">{phase.message}</p>
        <div className="inline-edit-actions">
          {phase.setup && <ActionButton label="Connect agent" hint="" icon={Tick02Icon} primary onClick={() => connect(api)} />}
          {!phase.setup && <ActionButton label="Retry" hint="" icon={RepeatIcon} primary onClick={() => void api.submit(phase.instruction)} />}
          <ActionButton label="Close" hint="Esc" icon={Cancel01Icon} onClick={api.close} />
        </div>
      </div>
    );
  }

  return (
    <>
      <DiffView before={original} after={phase.replacement} />
      <div className="inline-edit-actions">
        <ActionButton label="Accept" hint="↵" icon={Tick02Icon} primary onClick={api.accept} />
        <ActionButton label="Reject" hint="Esc" icon={Cancel01Icon} onClick={api.close} />
        <ActionButton label="Retry" hint="" icon={RepeatIcon} onClick={() => void api.submit(phase.instruction)} />
      </div>
    </>
  );
}
