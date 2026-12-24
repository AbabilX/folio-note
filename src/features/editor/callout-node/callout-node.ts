import { mergeAttributes, Node } from "@tiptap/react";
import { DEFAULT_CALLOUT_ICON, lookOf } from "./callout-looks";
import { leaveCalloutAtEnd, turnCalloutIntoText } from "./callout-keys";
import { CalloutMarkdown } from "./callout-markdown";
import { useCalloutMenuStore } from "./callout-menu-store";
import { calloutView } from "./callout-view";
import { calloutAtCursor, openCalloutMenu } from "./change-callout";
import "./callout.css";

export const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "inline*",
  defining: true,

  addAttributes() {
    return {
      icon: {
        default: DEFAULT_CALLOUT_ICON,
        parseHTML: (element) => lookOf(element.getAttribute("data-icon")).icon,
        renderHTML: ({ icon }) => ({ "data-icon": lookOf(icon).icon, "data-look": lookOf(icon).tone }),
      },
    };
  },

  addExtensions() {
    return [CalloutMarkdown];
  },

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "", class: "callout" }), 0];
  },

  addNodeView() {
    return calloutView;
  },

  addKeyboardShortcuts() {
    return {
      Enter: () => leaveCalloutAtEnd(this.editor),
      Backspace: () => turnCalloutIntoText(this.editor),
      "Alt-ArrowDown": () => {
        const position = calloutAtCursor(this.editor.state);
        const element = position === null ? null : this.editor.view.nodeDOM(position);
        if (position === null || !(element instanceof HTMLElement)) return false;
        openCalloutMenu(this.editor.view, position, element);
        return true;
      },
    };
  },

  renderMarkdown(node, helpers) {
    const text = helpers.renderChildren(node.content ?? []).replace(/\n/g, "\n> ");
    return `> ${lookOf(node.attrs?.icon).icon}${text ? ` ${text}` : ""}`;
  },

  onDestroy() {
    useCalloutMenuStore.getState().close();
  },
});
