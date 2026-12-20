import type { CSSProperties } from "react";
import { isKnownProgress, liquidAria, restingLevel, type LiquidSize } from "./liquid-level";
import "./liquid-fill.css";

interface LiquidFillProps {
  value?: number;
  size?: LiquidSize;
  label?: string;
}

const WAVE_PATH = "M0 5 Q25 -1 50 5 T100 5 T150 5 T200 5 V10 H0 Z";

function Wave({ back = false }: { back?: boolean }) {
  return (
    <svg className={`lf-wave${back ? " lf-wave-back" : ""}`} viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true">
      <path d={WAVE_PATH} />
    </svg>
  );
}

export function LiquidFill({ value, size = "md", label }: LiquidFillProps) {
  const level = restingLevel(value);
  const known = isKnownProgress(value);
  const classes = `lf lf-${size}${known ? "" : " lf-tide"}`;

  return (
    <span className={classes} data-empty={known && level === 0 ? "" : undefined} style={{ "--lf-level": level } as CSSProperties} {...liquidAria(value, label)}>
      <span className="lf-liquid" aria-hidden="true">
        <Wave back />
        <Wave />
        <span className="lf-body" />
      </span>
    </span>
  );
}
