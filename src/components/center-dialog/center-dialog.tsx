import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDialogKeys, useRestoreFocus } from "./use-dialog-keys";
import "./center-dialog.css";
import "./dialog-buttons.css";

export interface CenterDialogProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  badge?: ReactNode;
  width?: number;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearch?: (query: string) => void;
  onSearchKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  largeSearch?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

function DialogPanel({ onClose, title, badge, width = 560, searchPlaceholder, searchValue, onSearch, onSearchKeyDown, largeSearch, footer, children }: Omit<CenterDialogProps, "open">) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const handleKeyDown = useDialogKeys(dialogRef, onClose);
  useRestoreFocus(searchRef);

  function changeQuery(value: string) {
    setQuery(value);
    onSearch?.(value);
  }

  return (
    <div className="cd-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        className="cd-panel"
        style={{ width: `min(${width}px, 94vw)` }}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : "Dialog"}
        onKeyDown={handleKeyDown}
      >
        {title && (
          <header className="cd-head">
            <h2 className="cd-title">{title}</h2>
            {badge && <span className="cd-badge">{badge}</span>}
            <button className="cd-icon-button cd-close" aria-label="Close" title="Close (Esc)" onClick={onClose}>
              <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
            </button>
          </header>
        )}
        {onSearch && (
          <label className={`cd-search${largeSearch ? " cd-search-large" : ""}`}>
            <HugeiconsIcon icon={Search01Icon} size={16} strokeWidth={1.7} />
            <input ref={searchRef} aria-label={searchPlaceholder ?? "Search"} placeholder={searchPlaceholder ?? "Search"} value={searchValue ?? query} onChange={(event) => changeQuery(event.target.value)} onKeyDown={onSearchKeyDown} />
          </label>
        )}
        <div className="cd-body">{children}</div>
        {footer && <footer className="cd-footer">{footer}</footer>}
      </div>
    </div>
  );
}

export function CenterDialog({ open, ...panelProps }: CenterDialogProps) {
  if (!open) return null;
  return createPortal(<DialogPanel {...panelProps} />, document.body);
}
