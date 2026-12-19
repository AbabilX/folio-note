import type { ProjectColor } from "./projects-store";

interface CubePalette {
  top: string;
  left: string;
  right: string;
}

const CUBE_PALETTES: Record<ProjectColor, CubePalette> = {
  violet: { top: "#c4b5fd", left: "#8b5cf6", right: "#6d28d9" },
  emerald: { top: "#6ee7b7", left: "#22c55e", right: "#15803d" },
  sky: { top: "#7dd3fc", left: "#38bdf8", right: "#0284c7" },
  amber: { top: "#fde68a", left: "#f59e0b", right: "#b45309" },
  rose: { top: "#fda4af", left: "#f43f5e", right: "#be123c" },
};

export const PROJECT_SWATCH_HEX: Record<ProjectColor, string> = {
  violet: "#8b5cf6",
  emerald: "#22c55e",
  sky: "#38bdf8",
  amber: "#f59e0b",
  rose: "#f43f5e",
};

export function ProjectCubeIcon({ color, size = 15 }: { color: ProjectColor; size?: number }) {
  const palette = CUBE_PALETTES[color];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className="sb-project-cube">
      <path d="M8 1.4L14 4.8L8 8.2L2 4.8L8 1.4Z" fill={palette.top} />
      <path d="M2 4.8L8 8.2V14.6L2 11.2V4.8Z" fill={palette.left} />
      <path d="M14 4.8L8 8.2V14.6L14 11.2V4.8Z" fill={palette.right} />
    </svg>
  );
}
