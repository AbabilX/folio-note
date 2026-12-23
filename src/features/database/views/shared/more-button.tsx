export function MoreButton({ count, onMore }: { count: number; onMore: () => void }) {
  if (count === 0) return null;
  return (
    <button type="button" className="db-button db-more" onClick={onMore}>
      Show more ({count})
    </button>
  );
}
