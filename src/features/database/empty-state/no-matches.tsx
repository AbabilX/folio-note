export function NoMatches({ canClear, onClear }: { canClear: boolean; onClear: () => void }) {
  return (
    <div className="db-note" role="status">
      <p>No rows match.</p>
      {canClear && (
        <button type="button" className="db-button" onClick={onClear}>
          Show all rows
        </button>
      )}
    </div>
  );
}
