interface EmojiGridProps {
  emojis: string[];
  onPick: (emoji: string) => void;
}

export function EmojiGrid({ emojis, onPick }: EmojiGridProps) {
  return (
    <div className="emoji-grid">
      {emojis.map((emoji) => (
        <button key={emoji} className="emoji-choice" onClick={() => onPick(emoji)}>
          {emoji}
        </button>
      ))}
    </div>
  );
}
