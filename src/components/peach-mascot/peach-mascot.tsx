import { useId } from "react";
import { paletteFor } from "./peach-palette";
import "./peach-keyframes.css";
import "./peach-mascot.css";

export type PeachMood = "idle" | "thinking" | "writing" | "permission";

interface PeachMascotProps {
  mood?: PeachMood;
  size?: number;
  className?: string;
  label?: string;
  framed?: boolean;
}

export function PeachMascot({ mood = "idle", size = 24, className = "", label, framed = true }: PeachMascotProps) {
  const uid = useId().replace(/:/g, "");
  const palette = paletteFor(mood);
  const ids = {
    bg: `${uid}-bg`,
    body: `${uid}-body`,
    gloss: `${uid}-gloss`,
    leaf: `${uid}-leaf`,
    stem: `${uid}-stem`,
    note: `${uid}-note`,
    spark: `${uid}-spark`,
    fdrop: `${uid}-fdrop`,
    bdrop: `${uid}-bdrop`,
  };

  return (
    <span
      className={`pm-wrap${framed ? " pm-framed" : ""}${className ? ` ${className}` : ""}`}
      data-mood={mood}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
    >
      <svg className="pm-svg" viewBox="0 0 1024 1024" width={size} height={size} focusable="false">
        <defs>
          <radialGradient id={ids.bg} cx="30%" cy="20%" r="90%">
            <stop offset="0%" stopColor={palette.bg[0]} />
            <stop offset="58%" stopColor={palette.bg[1]} />
            <stop offset="100%" stopColor={palette.bg[2]} />
          </radialGradient>
          <radialGradient id={ids.body} cx="36%" cy="30%" r="72%">
            <stop offset="0%" stopColor={palette.body[0]} />
            <stop offset="38%" stopColor={palette.body[1]} />
            <stop offset="76%" stopColor={palette.body[2]} />
            <stop offset="100%" stopColor={palette.body[3]} />
          </radialGradient>
          <radialGradient id={ids.gloss} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={ids.leaf} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.leaf[0]} />
            <stop offset="48%" stopColor={palette.leaf[1]} />
            <stop offset="100%" stopColor={palette.leaf[2]} />
          </linearGradient>
          <linearGradient id={ids.stem} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id={ids.note} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EAEEF5" />
          </linearGradient>
          <linearGradient id={ids.spark} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.spark[0]} />
            <stop offset="100%" stopColor={palette.spark[1]} />
          </linearGradient>
          <filter id={ids.fdrop} x="-25%" y="-20%" width="150%" height="160%">
            <feDropShadow dx="0" dy="28" stdDeviation="24" floodColor={palette.shadow} floodOpacity="0.22" />
          </filter>
          <filter id={ids.bdrop} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#451A03" floodOpacity="0.22" />
          </filter>
        </defs>

        {framed && <rect width="1024" height="1024" fill={`url(#${ids.bg})`} />}

        <g className="pm-body">
          <g transform="translate(-14, -12)" filter={size >= 40 ? `url(#${ids.fdrop})` : undefined}>
            <path d="M 498 292 C 494 238 506 188 532 154 C 542 142 560 150 554 166 C 538 202 528 242 528 292 Z" fill={`url(#${ids.stem})`} />
            <g className="pm-leaf">
              <path d="M 526 258 C 562 174 670 144 756 176 C 728 264 636 318 526 286 Z" fill={`url(#${ids.leaf})`} />
              <path d="M 538 272 Q 634 226 732 188" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="6" strokeLinecap="round" />
            </g>

            <path d="M 512 290 C 446 252 332 254 264 334 C 194 416 196 566 266 686 C 328 794 434 850 512 854 C 590 850 696 794 758 686 C 828 566 830 416 760 334 C 692 254 578 252 512 290 Z" fill={`url(#${ids.body})`} />
            <ellipse cx="364" cy="402" rx="92" ry="62" transform="rotate(-26 364 402)" fill={`url(#${ids.gloss})`} />
            <ellipse cx="352" cy="586" rx="46" ry="26" fill={palette.cheek} fillOpacity="0.26" />
            <ellipse cx="672" cy="586" rx="46" ry="26" fill={palette.cheek} fillOpacity="0.26" />

            <g className="pm-eyes">
              <g className="pm-pupils">
                <circle cx="412" cy="520" r="34" fill="#2A1816" />
                <circle cx="400" cy="508" r="12" fill="#FFFFFF" />
                <circle cx="424" cy="530" r="5" fill="#FFFFFF" fillOpacity="0.65" />
                <circle cx="612" cy="520" r="34" fill="#2A1816" />
                <circle cx="600" cy="508" r="12" fill="#FFFFFF" />
                <circle cx="624" cy="530" r="5" fill="#FFFFFF" fillOpacity="0.65" />
              </g>
            </g>

            <path className="pm-mouth-happy" d="M 480 570 Q 512 604 544 570" fill="none" stroke="#2A1816" strokeWidth="14" strokeLinecap="round" />
            <path className="pm-mouth-think" d="M 490 582 Q 512 574 534 584" fill="none" stroke="#2A1816" strokeWidth="13" strokeLinecap="round" />
            <ellipse className="pm-mouth-ask" cx="512" cy="586" rx="18" ry="22" fill="#2A1816" />
          </g>
        </g>

        <g className="pm-note" filter={size >= 40 ? `url(#${ids.bdrop})` : undefined}>
          <path d="M 616 592 L 774 592 C 786 592 796 598 804 606 L 844 646 C 852 654 858 664 858 676 L 858 806 C 858 828 840 846 818 846 L 616 846 C 594 846 576 828 576 806 L 576 632 C 576 610 594 592 616 592 Z" fill={`url(#${ids.note})`} stroke="#FFFFFF" strokeWidth="4" />
          <path d="M 784 592 C 792 594 800 600 806 606 L 844 644 C 850 650 856 658 858 666 L 806 666 C 794 666 784 656 784 644 Z" fill="#D5DCE8" />
          <rect className="pm-line pm-line-1" x="618" y="666" width="110" height="18" rx="9" fill={palette.noteRule} />
          <rect className="pm-line pm-line-2" x="618" y="714" width="184" height="16" rx="8" fill="#CBD5E1" />
          <rect className="pm-line pm-line-3" x="618" y="758" width="142" height="16" rx="8" fill="#DBE2EC" />
          <g className="pm-badge">
            <circle cx="838" cy="608" r="46" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="10" />
            <rect x="831" y="584" width="14" height="28" rx="7" fill="#FFFFFF" />
            <circle cx="838" cy="628" r="8" fill="#FFFFFF" />
          </g>
        </g>

        <path className="pm-spark" d="M 224 186 Q 230 230 274 236 Q 230 242 224 286 Q 218 242 174 236 Q 218 230 224 186 Z" fill={`url(#${ids.spark})`} />
        <path className="pm-spark-mini" d="M 282 146 Q 285 167 306 170 Q 285 173 282 194 Q 279 173 258 170 Q 279 167 282 146 Z" fill={palette.sparkMini} />
      </svg>
    </span>
  );
}
