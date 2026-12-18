import { useEffect, useState } from "react";
import { agentApi } from "../../../agent-panel/model/agent-api";

const FALLBACK_PATH = "/Applications/Folio Note.app/Contents/MacOS/cairn-mcp";

export function useMcpPath(): string {
  const [path, setPath] = useState(FALLBACK_PATH);

  useEffect(() => {
    agentApi.mcpPath().then(setPath).catch(() => undefined);
  }, []);

  return path;
}
