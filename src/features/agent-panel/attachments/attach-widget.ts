import { useAgentAttachmentsStore } from "../../../stores/agent-attachments-store";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { useToastStore } from "../../../stores/toast-store";
import { pastedText } from "../model/attachments";

export function attachWidget(text: string) {
  const problem = useAgentAttachmentsStore.getState().add({ ...pastedText(text), name: "GenUI selection" });
  if (problem) return useToastStore.getState().show(problem);
  useLayoutStore.setState({ rightOpen: true });
  useAgentContextStore.getState().requestFocus();
}
