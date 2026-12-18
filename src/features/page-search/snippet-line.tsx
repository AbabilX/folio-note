import { snippetParts } from "./snippet-parts";
import "./page-search.css";

export function SnippetLine({ snippet }: { snippet: string }) {
  return (
    <span className="ps-snippet">
      {snippetParts(snippet).map((part, index) =>
        part.matched ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
      )}
    </span>
  );
}
