import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { readEditRange, replaceWithMarkdown, type EditRange } from "./editor/edit-range";
import { currentEditTarget, setEditTarget } from "./editor/target-plugin";
import { buildEditPrompt } from "./model/edit-prompt";
import { needsSetup, reduceEdit, type EditPhase } from "./model/edit-state";
import { openCheck } from "./model/open-check";
import { cancelInlineEdit, runInlineEdit } from "./model/run-edit";

export interface OpenEdit {
  range: EditRange;
  phase: EditPhase;
}

const MAX_SELECTION_CHARS = 30_000;
const SETUP_MESSAGE = "Connect an agent first. Folio Note runs your own Claude Code, Antigravity, ChatGPT plan or OpenRouter key.";

export function openAgentSetup(): void {
  const layout = useLayoutStore.getState();
  if (!layout.rightOpen) layout.toggle("right");
  useAgentStore.getState().setSetupOpen(true);
}

async function agentNeedsSetup(): Promise<boolean> {
  const store = useAgentStore.getState();
  const agents = store.loaded ? store.agents : await store.loadAgents();
  return needsSetup(agents, useAgentPrefsStore.getState().agent);
}

export function useInlineEdit(editor: Editor, pageId: number) {
  const [edit, setEdit] = useState<OpenEdit | null>(null);
  const editRef = useRef(edit);
  editRef.current = edit;

  const setPhase = useCallback((change: (phase: EditPhase) => EditPhase) => {
    setEdit((current) => (current ? { ...current, phase: change(current.phase) } : current));
  }, []);

  const open = useCallback((): boolean => {
    const check = openCheck({ editable: editor.isEditable, focused: editor.view.hasFocus(), inCodeBlock: editor.isActive("codeBlock") });
    if (check.kind === "ignore") return false;
    if (check.kind === "explain") {
      useToastStore.getState().show(check.message);
      return true;
    }
    const range = readEditRange(editor);
    if (!range) return false;
    if (range.markdown.length > MAX_SELECTION_CHARS) {
      useToastStore.getState().show("That selection is too long for an inline edit. Select less text.");
      return true;
    }
    setEditTarget(editor, { from: range.from, to: range.to, struck: false });
    setEdit({ range, phase: { kind: "asking" } });
    return true;
  }, [editor]);

  const close = useCallback(() => {
    if (editRef.current?.phase.kind === "running") cancelInlineEdit();
    const target = currentEditTarget(editor);
    setEditTarget(editor, null);
    setEdit(null);
    if (target && !editor.isDestroyed) editor.chain().focus().setTextSelection({ from: target.from, to: target.to }).run();
  }, [editor]);

  const submit = useCallback(
    async (instruction: string) => {
      const current = editRef.current;
      if (!current) return;
      if (await agentNeedsSetup()) {
        setPhase(() => ({ kind: "failed", instruction, message: SETUP_MESSAGE, setup: true }));
        return;
      }
      const pageTitle = useTreeStore.getState().nodes.find((node) => node.id === pageId)?.title ?? "";
      const { markdown, before, after, fenced } = current.range;
      const prompt = buildEditPrompt({ instruction, selection: markdown, before, after, pageTitle });
      setPhase(() => ({ kind: "running", instruction, text: "" }));
      void runInlineEdit(prompt, (event) => setPhase((phase) => reduceEdit(phase, event, fenced)));
    },
    [pageId, setPhase],
  );

  const stop = useCallback(() => {
    cancelInlineEdit();
    setPhase(() => ({ kind: "asking" }));
  }, [setPhase]);

  const accept = useCallback(() => {
    const current = editRef.current;
    const target = currentEditTarget(editor);
    if (current?.phase.kind !== "ready") return;
    if (!target || !editor.isEditable) return close();
    setEditTarget(editor, null);
    setEdit(null);
    replaceWithMarkdown(editor, target.from, target.to, current.phase.replacement, current.range.marks);
  }, [editor, close]);

  const ready = edit?.phase.kind === "ready";
  useEffect(() => {
    const target = currentEditTarget(editor);
    if (target && target.struck !== ready) setEditTarget(editor, { ...target, struck: ready });
  }, [editor, ready]);

  useEffect(() => () => {
    if (editRef.current?.phase.kind === "running") cancelInlineEdit();
  }, []);

  return { edit, open, close, submit, stop, accept };
}
