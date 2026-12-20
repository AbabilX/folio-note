import { LiquidFill } from "../../../components/liquid-fill";

interface ViewerStatusProps {
  text: string;
  isError?: boolean;
  loading?: boolean;
}

export function ViewerStatus({ text, isError = false, loading = false }: ViewerStatusProps) {
  return (
    <div className={`vw-status${isError ? " vw-status-error" : ""}${loading ? " vw-status-loading" : ""}`}>
      {loading && <LiquidFill size="md" label={text} />}
      {text}
    </div>
  );
}
