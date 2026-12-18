import type { PeachMood } from "./peach-mascot";

export interface MoodPalette {
  bg: readonly [string, string, string];
  body: readonly [string, string, string, string];
  leaf: readonly [string, string, string];
  spark: readonly [string, string];
  sparkMini: string;
  cheek: string;
  noteRule: string;
  shadow: string;
}

const MOOD_PALETTES: Record<PeachMood, MoodPalette> = {
  idle: {
    bg: ["#FFFDF9", "#F7F1E7", "#EAE0D1"],
    body: ["#FFE0B5", "#FFA96B", "#F9735B", "#DB4D4A"],
    leaf: ["#6EE7B7", "#10B981", "#047857"],
    spark: ["#FDE047", "#F97316"],
    sparkMini: "#FBBF24",
    cheek: "#E11D48",
    noteRule: "#10B981",
    shadow: "#7C2D12",
  },
  thinking: {
    bg: ["#F9FAFF", "#EEF2FF", "#E0E7FF"],
    body: ["#E0E7FF", "#93C5FD", "#6366F1", "#4338CA"],
    leaf: ["#5EEAD4", "#14B8A6", "#0F766E"],
    spark: ["#E0F2FE", "#38BDF8"],
    sparkMini: "#7DD3FC",
    cheek: "#C084FC",
    noteRule: "#6366F1",
    shadow: "#1E1B4B",
  },
  writing: {
    bg: ["#F8FEFA", "#ECFDF3", "#DDF7E8"],
    body: ["#DCFCE7", "#6EE7B7", "#10B981", "#047857"],
    leaf: ["#34D399", "#047857", "#064E3B"],
    spark: ["#FDE047", "#10B981"],
    sparkMini: "#6EE7B7",
    cheek: "#FB923C",
    noteRule: "#059669",
    shadow: "#064E3B",
  },
  permission: {
    bg: ["#FFFDF6", "#FEF8E6", "#FDEEC7"],
    body: ["#FEF3C7", "#FCD34D", "#F59E0B", "#D97706"],
    leaf: ["#6EE7B7", "#10B981", "#047857"],
    spark: ["#FEF08A", "#EA580C"],
    sparkMini: "#F59E0B",
    cheek: "#FB7185",
    noteRule: "#D97706",
    shadow: "#78350F",
  },
};

export function paletteFor(mood: PeachMood): MoodPalette {
  return MOOD_PALETTES[mood];
}
