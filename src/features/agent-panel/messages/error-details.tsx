import { friendlyError } from "../model/friendly-error";
import "./error-details.css";

interface ErrorDetailsProps {
  raw: string;
  fallback?: string;
  className?: string;
}

export function ErrorDetails({ raw, fallback, className = "" }: ErrorDetailsProps) {
  const { summary, details } = friendlyError(raw, fallback);
  if (!summary) return null;
  if (!details) return <span className={className}>{summary}</span>;
  return (
    <details className={`ap-error-details ${className}`}>
      <summary>{summary}</summary>
      <pre className="ap-error-raw">{details}</pre>
    </details>
  );
}
