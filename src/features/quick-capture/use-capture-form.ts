import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef, useState } from "react";
import { captureApi } from "./capture-api";
import { captureKeyAction } from "./capture-keys";

const OPEN_EVENT = "folio://capture-open";
const FLASH_MS = 700;

export function useCaptureForm() {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    box.current?.focus();
    const opened = listen(OPEN_EVENT, () => {
      setText("");
      setSaved(false);
      setProblem("");
      box.current?.focus();
    });
    return () => void opened.then((stop) => stop());
  }, []);

  async function save() {
    if (!text.trim() || saved) return;
    try {
      await captureApi.save(text);
      setSaved(true);
      setProblem("");
      setTimeout(() => void captureApi.hide(), FLASH_MS);
    } catch (error) {
      setProblem(String(error));
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const action = captureKeyAction(event.nativeEvent);
    if (action === "none") return;
    event.preventDefault();
    if (action === "close") void captureApi.hide();
    else void save();
  }

  return { text, setText, saved, problem, box, onKeyDown };
}
