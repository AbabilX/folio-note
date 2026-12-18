import { getVersion } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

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
        <img className="st-about-icon" src="/app-icon.png" alt="Folio Note" width={88} height={88} />
      </div>
      <h2 className="st-about-name">Folio Note</h2>
      {version && <div className="st-about-version">Version {version}</div>}
      <p className="st-about-line">Open source · no account · no cloud</p>
    </div>
  );
}
