import type { ShareDays } from "../model/share-api";

const CHOICES: ShareDays[] = [7, 15];

interface DaysChoiceProps {
  days: ShareDays;
  disabled?: boolean;
  onChoose: (days: ShareDays) => void;
}

export function DaysChoice({ days, disabled, onChoose }: DaysChoiceProps) {
  return (
    <div className="share-line">
      <span className="share-line-label">Delete it after</span>
      <div className="share-days" role="radiogroup" aria-label="Delete it after">
        {CHOICES.map((choice) => (
          <button key={choice} type="button" role="radio" aria-checked={choice === days} className={`share-day${choice === days ? " share-day-on" : ""}`} disabled={disabled} onClick={() => onChoose(choice)}>
            {choice} days
          </button>
        ))}
      </div>
    </div>
  );
}
