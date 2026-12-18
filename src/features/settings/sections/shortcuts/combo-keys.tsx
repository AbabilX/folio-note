import { formatComboParts } from "../../../../lib/shortcuts/format";
import { IS_MAC } from "../../../../lib/shortcuts/platform";

export function ComboKeys({ combo }: { combo: string }) {
  return (
    <span className="st-keys">
      {formatComboParts(combo, IS_MAC).map((part, index) => (
        <kbd key={`${part}-${index}`} className="st-key">
          {part}
        </kbd>
      ))}
    </span>
  );
}
