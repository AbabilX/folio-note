import { Group } from "../../rows/group";
import { Row } from "../../rows/row";

const SHORTCUTS = [
  { keys: ["⌘", "B"], action: "Show or hide the sidebar" },
  { keys: ["⌘", "L"], action: "Show or hide the agent panel" },
  { keys: ["⌘", "\\"], action: "Show or hide the side pane" },
  { keys: ["⌘", "W"], action: "Close the side pane tab (when the side pane has focus)" },
  { keys: ["⌘", ","], action: "Open settings" },
  { keys: ["/"], action: "Open the block menu in a page" },
  { keys: ["⌘", "K"], action: "AI edit (coming later)" },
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
