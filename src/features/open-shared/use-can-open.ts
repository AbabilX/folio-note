import { useEffect, useState } from "react";
import { shareApi } from "../share/model/share-api";

/** False in a build that has no addresses for shared notes. */
export function useCanOpenShared(): boolean {
  const [canOpen, setCanOpen] = useState(false);

  useEffect(() => {
    shareApi.ready().then((ready) => setCanOpen(ready.open)).catch(() => setCanOpen(false));
  }, []);

  return canOpen;
}
