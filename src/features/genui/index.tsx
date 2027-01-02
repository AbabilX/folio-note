import { Chart } from "./chart";
import { WidgetTable } from "./table";
import type { Widget } from "./parse-widget";
import "./genui.css";

export function GenUI({ widget, print = false }: { widget: Widget; print?: boolean }) {
  return (
    <section data-widget={widget.type} className="genui" contentEditable={false} aria-label={widget.title}>
      {(widget.type === "dashboard" || widget.type === "table") && <strong className="gu-title">{widget.title}</strong>}
      {widget.type === "dashboard" ? (
        <div className="genui-panels">
          {widget.widgets.map((panel, index) => <GenUI key={index} widget={panel} print={print} />)}
        </div>
      ) : widget.type === "table" ? (
        <WidgetTable key={JSON.stringify(widget)} data={widget} print={print} />
      ) : <Chart key={JSON.stringify(widget)} data={widget} print={print} />}
    </section>
  );
}
