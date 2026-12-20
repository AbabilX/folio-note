import { HugeiconsIcon } from "@hugeicons/react";
import { ImageUpload01Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { pickImageFile } from "./pick-image-file";
import { uploadIconImage } from "./upload-icon-image";
import { LiquidFill } from "../../../components/liquid-fill";

interface UploadPaneProps {
  onPick: (value: string) => void;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function UploadPane({ onPick }: UploadPaneProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function chooseFile() {
    const file = await pickImageFile();
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onPick(await uploadIconImage(file));
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ip-upload">
      <button className="cd-button ip-upload-button" onClick={chooseFile} disabled={busy}>
        {busy ? <LiquidFill size="xs" label="Saving picture" /> : <HugeiconsIcon icon={ImageUpload01Icon} size={16} strokeWidth={1.6} />}
        {busy ? "Saving…" : "Choose a picture…"}
      </button>
      <span className="ip-upload-hint">PNG, JPEG, WebP or GIF, up to 2 MB</span>
      {error && <span className="ip-upload-error" role="alert">{error}</span>}
    </div>
  );
}
