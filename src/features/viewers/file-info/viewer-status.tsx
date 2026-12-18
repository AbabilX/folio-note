export function ViewerStatus({ text, isError = false }: { text: string; isError?: boolean }) {
  return <div className={`vw-status${isError ? " vw-status-error" : ""}`}>{text}</div>;
}
