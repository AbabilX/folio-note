import { LiquidFill } from "../../../components/liquid-fill";
import { PeachMascot, type PeachMood } from "../../../components/peach-mascot";
import { moodLabel } from "../model/agent-mood";

interface MoodMarkProps {
  mood: PeachMood;
  size: number;
  labelled?: boolean;
}

export function MoodMark({ mood, size, labelled = false }: MoodMarkProps) {
  const label = labelled ? moodLabel(mood) : undefined;
  if (mood === "thinking" || mood === "writing") return <LiquidFill size="sm" label={label ?? moodLabel(mood)} />;
  return <PeachMascot mood={mood} size={size} label={label} />;
}
