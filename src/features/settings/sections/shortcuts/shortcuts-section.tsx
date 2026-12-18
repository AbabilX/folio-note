import { Group } from "../../rows/group";
import { Row } from "../../rows/row";

const SHORTCUTS = [
  { keys: ["⌘", "K"], action: "Quick switcher: jump to any page, folder or file" },
  { keys: ["⌘", "B"], action: "Show or hide the sidebar" },
  { keys: ["⌘", "L"], action: "Show or hide the agent panel" },
  { keys: ["⌘", "\\"], action: "Show or hide the side pane" },
  { keys: ["⌘", "W"], action: "Close the side pane tab (when the side pane has focus)" },
  { keys: ["⌘", ","], action: "Open settings" },
  { keys: ["⌘", "D"], action: "Duplicate the open page" },
  { keys: ["⌘", "⇧", "R"], action: "Rename the open page" },
  { keys: ["⌘", "⇧", "P"], action: "Move the open page to…" },
  { keys: ["⌘", "⇧", "↵"], action: "Open the page in a new side tab" },
  { keys: ["⌘", "⌥", "L"], action: "Copy a link to the open page" },
  { keys: ["⌥", "Click"], action: "Open a sidebar item in the side pane" },
  { keys: ["/"], action: "Open the block menu in a page" },
];

export function ShortcutsSection() {
  return (
    <Group>
      {SHORTCUTS.map((shortcut) => (
        <Row key={shortcut.action} label={shortcut.action}>
          <span className="st-keys">
            {shortcut.keys.map((key) => (
              <kbd key={key} className="st-key">
                {key}
              </kbd>
            ))}
          </span>
        </Row>
      ))}
    </Group>
  );
}
