import { getVersion } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { UpdatePanel } from "../../../updates";
import { PeachMascot } from "../../../../components/peach-mascot";

export function AboutSection() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    if (!isTauri()) return;
    getVersion()
      .then(setVersion)
      .catch(() => setVersion(""));
  }, []);

  return (
    <div className="st-about">
      <div className="st-about-mark">
        <PeachMascot mood="idle" size={88} label="Folio Note" />
      </div>
      <h2 className="st-about-name">Folio Note</h2>
      {version && <div className="st-about-version">Version {version}</div>}
      <p className="st-about-line">Open source · no account needed · your notes leave this computer only when you share a page or folder</p>
      {version && <UpdatePanel />}
    </div>
  );
}
