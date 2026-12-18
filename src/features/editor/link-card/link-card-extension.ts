import { Extension } from "@tiptap/react";
import { linkCardPlugin } from "./link-card-plugin";
import "./link-card.css";

export const LinkCard = Extension.create({
  name: "linkCard",
  addProseMirrorPlugins() {
    return [linkCardPlugin()];
  },
});
