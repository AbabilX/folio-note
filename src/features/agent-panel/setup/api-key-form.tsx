import { useId, useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { clearAgentSecret, saveAgentSecret } from "../model/session-actions";

interface ApiKeyFormProps {
  agentId: string;
  secretName: string;
  isSet: boolean;
  startOpen?: boolean;
}

export function ApiKeyForm({ agentId, secretName, isSet, startOpen = false }: ApiKeyFormProps) {
  const [open, setOpen] = useState(startOpen);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const inputId = useId();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !value.trim()) return;
    setBusy(true);
    const ok = await saveAgentSecret(agentId, secretName, value.trim());
    setBusy(false);
    if (ok) {
      setValue("");
      setOpen(false);
    }
  }

  async function onClear() {
    if (busy) return;
    setBusy(true);
    await clearAgentSecret(agentId, secretName);
    setBusy(false);
  }

  if (!open) {
    return (
      <div className="ap-key-bar">
        {isSet ? (
          <>
            <span className="ap-key-saved">
              <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={1.8} />
              API key saved
            </span>
            <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => setOpen(true)}>
              Replace
            </button>
            <button type="button" className="ap-setup-btn ap-setup-btn-danger" disabled={busy} onClick={() => void onClear()}>
              Clear
            </button>
          </>
        ) : (
          <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => setOpen(true)}>
            <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={1.8} />
            Use an API key
          </button>
        )}
      </div>
    );
  }

  return (
    <form className="ap-key-form" onSubmit={(event) => void onSubmit(event)}>
      <label className="ap-key-label" htmlFor={inputId}>
        {secretName}
      </label>
      <div className="ap-key-row">
        <input
          id={inputId}
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste key"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={busy}
        />
        <button type="submit" className="ap-setup-btn ap-setup-btn-primary" disabled={busy || !value.trim()}>
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" className="ap-setup-btn" disabled={busy} onClick={() => { setValue(""); setOpen(false); }}>
          Cancel
        </button>
      </div>
    </form>
  );
}
