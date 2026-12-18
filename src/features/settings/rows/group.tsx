import type { ReactNode } from "react";

export function Group({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  return (
    <section className="st-group">
      {title && <h3 className="st-group-title">{title}</h3>}
      <div className="st-group-card">{children}</div>
      {note && <p className="st-group-note">{note}</p>}
    </section>
  );
}
