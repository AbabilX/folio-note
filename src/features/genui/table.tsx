import { AttachSelection } from "./selection";
import { useState } from "react";
import type { Cell, DataTable } from "./parse-widget";

export function visibleRows(rows: Cell[][], query: string, column: number, descending: boolean) {
  const term = query.trim().toLowerCase();
  const matches = rows.filter(row => row.some(value => String(value).toLowerCase().includes(term)));
  if (column < 0) return matches;
  const collator = new Intl.Collator(undefined, { numeric: true });
  return matches.sort((a, b) => {
    const left = a[column];
    const right = b[column];
    const result = typeof left === "number" && typeof right === "number"
      ? left - right : collator.compare(String(left), String(right));
    return descending ? -result : result;
  });
}

export function WidgetTable({ data, print }: { data: DataTable; print: boolean }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ column: -1, descending: false });
  const [limit, setLimit] = useState(25);
  const rows = print ? data.rows : visibleRows(data.rows, query, sort.column, sort.descending);
  return <>
    {!print && <input type="search" aria-label={`Filter ${data.title}`} placeholder="Filter rows…"
      value={query} onChange={event => { setQuery(event.target.value); setLimit(25); }}
      onKeyDown={event => { event.stopPropagation(); if (event.key === "Escape") setQuery(""); }} />}
    <div className="genui-scroll" tabIndex={print ? undefined : 0}>
      <table aria-label={data.title}>
        <thead><tr>{data.columns.map((name, index) => {
          const active = sort.column === index;
          return <th key={index} scope="col" aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}>
            {print ? name : <button type="button" onClick={() => setSort({ column: index, descending: active && !sort.descending })}>
              {name} {active ? (sort.descending ? "↓" : "↑") : "↕"}
            </button>}
          </th>;
        })}</tr></thead>
        <tbody>{rows.slice(0, print ? rows.length : limit).map((row, i) =>
          <tr key={i}>{row.map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody>
      </table>
    </div>
    {!print && <AttachSelection panel={{ ...data, rows: rows.slice(0, limit) }} />}
    {!rows.length && <span role="status">{query ? "No matching rows" : "No rows"}</span>}
    {!print && rows.length > limit && <button type="button" onClick={() => setLimit(limit + 25)}>Show more ({rows.length - limit} left)</button>}
  </>;
}
