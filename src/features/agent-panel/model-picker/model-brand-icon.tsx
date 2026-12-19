import { useId } from "react";
import type { ModelBrand } from "./model-brand";

interface ModelBrandIconProps {
  brand: ModelBrand;
  size?: number;
}

function GeminiMark({ size }: { size: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbc05" />
          <stop offset="35%" stopColor="#34a853" />
          <stop offset="70%" stopColor="#4285f4" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.2C12.7 7.7 16.3 11.3 21.8 12C16.3 12.7 12.7 16.3 12 21.8C11.3 16.3 7.7 12.7 2.2 12C7.7 11.3 11.3 7.7 12 2.2Z"
        fill={`url(#${id})`}
      />
    </svg>
  );
}

function ClaudeMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="#d97757" strokeWidth="2.1" strokeLinecap="round">
        <line x1="12" y1="2.8" x2="12" y2="9.2" />
        <line x1="12" y1="14.8" x2="12" y2="21.2" />
        <line x1="2.8" y1="12" x2="9.2" y2="12" />
        <line x1="14.8" y1="12" x2="21.2" y2="12" />
        <line x1="5.2" y1="5.2" x2="9.8" y2="9.8" />
        <line x1="14.2" y1="14.2" x2="18.8" y2="18.8" />
        <line x1="18.8" y1="5.2" x2="14.2" y2="9.8" />
        <line x1="9.8" y1="14.2" x2="5.2" y2="18.8" />
      </g>
    </svg>
  );
}

function OpenAiMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 3.8L16.5 11.5L12 19.8L7.5 11.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Fixed-width leading slot for model brand marks so branded and unbranded
 * rows align along a clean vertical column.
 */
export function ModelBrandIcon({ brand, size = 15 }: ModelBrandIconProps) {
  if (brand === "generic") {
    return <span className="mp-brand-slot" style={{ width: size, height: size }} aria-hidden="true" />;
  }
  return (
    <span className="mp-brand-slot" style={{ width: size, height: size }} aria-hidden="true">
      {brand === "gemini" && <GeminiMark size={size} />}
      {brand === "claude" && <ClaudeMark size={size} />}
      {brand === "openai" && <OpenAiMark size={size} />}
    </span>
  );
}
