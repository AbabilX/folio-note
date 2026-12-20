export const REWIND_NOTICE = "Changes the agent made after this message stay in your notes";

function reviewBar(): Element | null {
  return document.querySelector(".ap-changes-bar");
}

export function RewindNotice({ withReview }: { withReview: boolean }) {
  const bar = withReview ? reviewBar() : null;
  return (
    <p className="ap-rewind-notice">
      {REWIND_NOTICE} — use{" "}
      {bar ? (
        <button type="button" className="ap-rewind-link" onClick={() => reviewBar()?.scrollIntoView({ block: "nearest" })}>
          Review
        </button>
      ) : (
        "Review"
      )}{" "}
      to revert them.
    </p>
  );
}
