import { HugeiconsIcon } from "@hugeicons/react";
import { MountainIcon } from "@hugeicons/core-free-icons";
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
        <HugeiconsIcon icon={MountainIcon} size={56} strokeWidth={1.4} />
      </div>
      <h2 className="st-about-name">Cairn</h2>
      {version && <div className="st-about-version">Version {version}</div>}
      <p className="st-about-line">Open source · no account · no cloud</p>
    </div>
  );
}
