import { useEffect, useState, type RefObject } from "react";
import { fileUrl } from "../../../../lib/api-notes";
import { loadAttachment } from "../../../../lib/attachment-cache";
import { isSafeImage } from "../../../viewers/image-viewer/safe-image";

export function useCoverUrl(boxRef: RefObject<HTMLElement | null>, imageId: string) {
  const [state, setState] = useState<{ url: string; failed: boolean }>({ url: "", failed: false });

  useEffect(() => {
    let cancelled = false;
    setState({ url: "", failed: false });
    const fail = () => !cancelled && setState({ url: "", failed: true });
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        loadAttachment(imageId)
          .then((attachment) => {
            if (cancelled) return;
            if (attachment.kind !== "image" || !isSafeImage(attachment)) return fail();
            setState({ url: fileUrl(attachment), failed: false });
          })
          .catch(fail);
      },
      { rootMargin: "300px" },
    );
    if (boxRef.current) watcher.observe(boxRef.current);
    return () => {
      cancelled = true;
      watcher.disconnect();
    };
  }, [boxRef, imageId]);

  return { ...state, fail: () => setState({ url: "", failed: true }) };
}
