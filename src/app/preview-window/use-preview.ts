import { useEffect, useState } from "react";
import { notes } from "../../lib/api-notes";
import type { Space } from "../../lib/types";
import { previewApi, type PreviewContent } from "./preview-api";
import { defaultSaveSpace } from "./preview-model";

export function usePreview() {
  const [preview, setPreview] = useState<PreviewContent | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [spaceId, setSpaceId] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([previewApi.get(), notes.listSpaces()])
      .then(([content, list]) => {
        setPreview(content);
        setSpaces(list);
        setSpaceId(defaultSaveSpace(list, content.default_space_id));
      })
      .catch((error) => setProblem(String(error)));
  }, []);

  async function save() {
    if (spaceId === null || saving) return;
    setSaving(true);
    try {
      await previewApi.save(spaceId);
    } catch (error) {
      setProblem(String(error));
      setSaving(false);
    }
  }

  function close() {
    previewApi.close().catch((error) => setProblem(String(error)));
  }

  return { preview, spaces, spaceId, setSpaceId, problem, saving, save, close };
}
