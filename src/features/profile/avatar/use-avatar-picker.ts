import { useState } from "react";
import { pickImageFile, uploadSmallImage } from "../../node-icon";

export function useAvatarPicker(initialId: string | null) {
  const [imageId, setImageId] = useState(initialId);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function choose() {
    const file = await pickImageFile();
    if (!file) return;
    setBusy(true);
    setProblem("");
    try {
      setImageId(await uploadSmallImage(file, "profile"));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return { imageId, busy, problem, choose, remove: () => setImageId(null), reset: setImageId };
}
