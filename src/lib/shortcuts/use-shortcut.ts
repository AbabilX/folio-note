import { useEffect, useRef } from "react";
import { useShortcutsStore } from "../../stores/shortcuts-store";
import type { ShortcutActionId } from "./actions";
import { effectiveCombo } from "./bindings";
import { matchesCombo } from "./combo";
import { registerRunner } from "./runners";
import { IS_MAC } from "./platform";
import { isTypingTarget } from "./typing-target";

interface ShortcutOptions {
  skipWhenTyping?: boolean;
}

type ShortcutHandler = (event: KeyboardEvent) => boolean | void;

export function useShortcut(actionId: ShortcutActionId, handler: ShortcutHandler, options: ShortcutOptions = {}) {
  const handlerRef = useRef(handler);
  const skipWhenTypingRef = useRef(options.skipWhenTyping ?? false);
  handlerRef.current = handler;
  skipWhenTypingRef.current = options.skipWhenTyping ?? false;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const { overrides, recording } = useShortcutsStore.getState();
      if (recording || event.isComposing) return;
      const combo = effectiveCombo(overrides, actionId);
      if (!combo || !matchesCombo(event, combo, IS_MAC)) return;
      if (document.querySelector('dialog[open][aria-modal="true"]')) return;
      if (skipWhenTypingRef.current && isTypingTarget(event.target)) return;
      if (handlerRef.current(event) === false) return;
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("keydown", onKeyDown, true);
    const stopRunner = registerRunner(actionId, handlerRef);
    return () => {
      stopRunner();
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [actionId]);
}
