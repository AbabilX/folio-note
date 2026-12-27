import { useId } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChatGptIcon } from "@hugeicons/core-free-icons";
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

function OpenRouterMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.778 1.844v1.919q-.569-.026-1.138-.032-.708-.008-1.415.037c-1.93.126-4.023.728-6.149 2.237-2.911 2.066-2.731 1.95-4.14 2.75-.396.223-1.342.574-2.185.798-.841.225-1.753.333-1.751.333v4.229s.768.108 1.61.333c.842.224 1.789.575 2.185.799 1.41.798 1.228.683 4.14 2.75 2.126 1.509 4.22 2.11 6.148 2.236.88.058 1.716.041 2.555.005v1.918l7.222-4.168-7.222-4.17v2.176c-.86.038-1.611.065-2.278.021-1.364-.09-2.417-.357-3.979-1.465-2.244-1.593-2.866-2.027-3.68-2.508.889-.518 1.449-.906 3.822-2.59 1.56-1.109 2.614-1.377 3.978-1.466.667-.044 1.418-.017 2.278.02v2.176L24 6.014Z" />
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
      {brand === "openai" && <HugeiconsIcon icon={ChatGptIcon} size={size} strokeWidth={1.6} />}
      {brand === "openrouter" && <OpenRouterMark size={size} />}
    </span>
  );
}
