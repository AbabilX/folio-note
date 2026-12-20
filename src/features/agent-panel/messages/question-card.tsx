import { useId, useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { HelpCircleIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import type { PermissionRequest } from "../model/agent-types";
import { encodeQuestionAnswers, summarizeQuestionAnswer, type QuestionItem, type QuestionSelection } from "../model/question";
import { answerToolPermission } from "../model/send-message";
import "./cards.css";
import { LiquidFill } from "../../../components/liquid-fill";

interface QuestionCardProps {
  replyId: string;
  request: PermissionRequest;
  questions: QuestionItem[];
  answer: string;
}

const OTHER_SENTINEL = "__other__";

interface DraftAnswer {
  selected: string[];
  otherText: string;
}

function resolvedSelection(draft: DraftAnswer | undefined): QuestionSelection {
  if (!draft) return { labels: [] };
  const labels = draft.selected.filter((value) => value !== OTHER_SENTINEL);
  const other = draft.selected.includes(OTHER_SENTINEL) ? draft.otherText.trim() : "";
  return other ? { labels, other } : { labels };
}

function resolvedAnswer(item: QuestionItem, draft: DraftAnswer | undefined): string {
  const { labels, other } = resolvedSelection(draft);
  const picks = other ? [...labels, other] : labels;
  return item.multiSelect ? picks.join(", ") : (picks[0] ?? "");
}

export function QuestionCard({ replyId, request, questions, answer }: QuestionCardProps) {
  const baseId = useId();
  const [drafts, setDrafts] = useState<Record<string, DraftAnswer>>({});
  const [busy, setBusy] = useState(false);

  const summary = summarizeQuestionAnswer(questions, answer);

  if (summary) {
    return (
      <div className="ap-q ap-q-done" role="region" aria-label="Answered question">
        <div className="ap-q-done-head">
          <HugeiconsIcon icon={summary.status === "answered" ? Tick02Icon : HelpCircleIcon} size={13} strokeWidth={2.2} />
          <span>
            {summary.status === "answered" ? "Answered" : summary.status === "skipped" ? "Skipped question" : "No longer needed"}
          </span>
        </div>
        {summary.entries.length > 0 && (
          <div className="ap-q-done-list">
            {summary.entries.map((entry) => (
              <div key={entry.question} className="ap-q-done-row">
                {entry.header && <span className="ap-q-chip">{entry.header}</span>}
                <span className="ap-q-done-val">{entry.answer}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  function toggleChoice(item: QuestionItem, value: string) {
    setDrafts((prev) => {
      const current = prev[item.question] ?? { selected: [], otherText: "" };
      if (!item.multiSelect) {
        return { ...prev, [item.question]: { ...current, selected: [value] } };
      }
      const exists = current.selected.includes(value);
      const next = exists ? current.selected.filter((entry) => entry !== value) : [...current.selected, value];
      return { ...prev, [item.question]: { ...current, selected: next } };
    });
  }

  function setOtherText(item: QuestionItem, text: string) {
    setDrafts((prev) => {
      const current = prev[item.question] ?? { selected: [], otherText: "" };
      const selected = current.selected.includes(OTHER_SENTINEL)
        ? current.selected
        : item.multiSelect
          ? [...current.selected, OTHER_SENTINEL]
          : [OTHER_SENTINEL];
      return { ...prev, [item.question]: { selected, otherText: text } };
    });
  }

  const allAnswered = questions.every((item) => resolvedAnswer(item, drafts[item.question]).length > 0);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !allAnswered) return;
    const answers: Record<string, string> = {};
    const selections: Record<string, QuestionSelection> = {};
    for (const item of questions) {
      answers[item.question] = resolvedAnswer(item, drafts[item.question]);
      selections[item.question] = resolvedSelection(drafts[item.question]);
    }
    setBusy(true);
    await answerToolPermission(replyId, request.request_id, encodeQuestionAnswers(answers, selections));
    setBusy(false);
  }

  async function onSkip() {
    if (busy) return;
    setBusy(true);
    await answerToolPermission(replyId, request.request_id, "reject_once");
    setBusy(false);
  }

  return (
    <form className="ap-q" onSubmit={(event) => void onSubmit(event)}>
      <div className="ap-q-head">
        <PeachMascot mood="permission" size={22} />
        <span className="ap-q-lead">{questions.length === 1 ? "Quick decision needed" : "A few quick questions"}</span>
      </div>

      <div className="ap-q-groups">
        {questions.map((item, qIndex) => {
          const draft = drafts[item.question] ?? { selected: [], otherText: "" };
          const groupName = `${baseId}-q-${qIndex}`;
          const otherPicked = draft.selected.includes(OTHER_SENTINEL);

          return (
            <fieldset key={item.question} className="ap-q-fieldset">
              <legend className="ap-q-legend">
                {item.header && <span className="ap-q-chip">{item.header}</span>}
                <span className="ap-q-prompt">{item.question}</span>
              </legend>

              <div className="ap-q-options">
                {item.options.map((option) => {
                  const checked = draft.selected.includes(option.label);
                  return (
                    <label key={option.label} className={`ap-q-opt${checked ? " ap-q-opt-on" : ""}`}>
                      <input
                        className="ap-q-input"
                        type={item.multiSelect ? "checkbox" : "radio"}
                        name={groupName}
                        checked={checked}
                        disabled={busy}
                        onChange={() => toggleChoice(item, option.label)}
                      />
                      <span className={`ap-q-mark${item.multiSelect ? " ap-q-mark-box" : ""}`} aria-hidden="true" />
                      <span className="ap-q-opt-body">
                        <span className="ap-q-opt-label">{option.label}</span>
                        {option.description && <span className="ap-q-opt-desc">{option.description}</span>}
                      </span>
                    </label>
                  );
                })}

                <label className={`ap-q-opt ap-q-opt-other${otherPicked ? " ap-q-opt-on" : ""}`}>
                  <input
                    className="ap-q-input"
                    type={item.multiSelect ? "checkbox" : "radio"}
                    name={groupName}
                    checked={otherPicked}
                    disabled={busy}
                    onChange={() => toggleChoice(item, OTHER_SENTINEL)}
                  />
                  <span className={`ap-q-mark${item.multiSelect ? " ap-q-mark-box" : ""}`} aria-hidden="true" />
                  <span className="ap-q-opt-body">
                    <span className="ap-q-opt-label">Other</span>
                    <input
                      type="text"
                      className="ap-q-other-input"
                      placeholder="Write your own answer…"
                      value={draft.otherText}
                      disabled={busy}
                      onFocus={() => {
                        if (!otherPicked) toggleChoice(item, OTHER_SENTINEL);
                      }}
                      onChange={(event) => setOtherText(item, event.target.value)}
                    />
                  </span>
                </label>
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="ap-perm-actions">
        <button type="submit" className="ap-perm-btn ap-perm-btn-allow" disabled={busy || !allAnswered}>
          {busy && <LiquidFill size="xs" label="Sending answer" />}
          {busy ? "Sending…" : "Continue"}
        </button>
        <button type="button" className="ap-perm-btn ap-perm-btn-deny" disabled={busy} onClick={() => void onSkip()}>
          Skip
        </button>
      </div>
    </form>
  );
}
