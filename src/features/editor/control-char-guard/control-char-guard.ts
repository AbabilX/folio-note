import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

const CONTROL_CHARACTER = /[\u0000-\u0008\u000b-\u001f\u007f]/;

export function hasControlCharacter(text: string): boolean {
  return CONTROL_CHARACTER.test(text);
}

export const ControlCharGuard = Extension.create({
  name: "controlCharGuard",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("controlCharGuard"),
        props: {
          handleTextInput: (_view, _from, _to, text) => hasControlCharacter(text),
          handleDOMEvents: {
            beforeinput: (_view, event) => {
              const typed = (event as InputEvent).data;
              if (!typed || !hasControlCharacter(typed)) return false;
              event.preventDefault();
              return true;
            },
          },
        },
      }),
    ];
  },
});
