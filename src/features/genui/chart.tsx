import { useId, useState } from "react";
import { AttachSelection } from "./selection";
import type { Series } from "./parse-widget";

const colors = ["#168a76", "#7298e8", "#e8ac58", "#a28bd9", "#df7974", "#54b5c6"];
const icons = {
  bars: "M4 5h10M4 10h16M4 15h7M4 20h13",
  line: "M3 17l6-8 5 4 7-9",
  area: "M3 17l6-8 5 4 7-9v16H3Z",
  pie: "M10 3a9 9 0 1 0 11 11H10ZM14 3v7h7a9 9 0 0 0-7-7Z",
};

function Donut({ values, selected, pick }: {
  values: number[]; selected: number[]; pick?: (i: number) => void;
}) {
  const total = values.reduce((a,b) => a+b, 0);
  if (!total) return <span>No positive values</span>;
  const share = selected.reduce((sum, i) => sum + values[i], 0) / total;
  let offset = 0;
  return <svg className="genui-pie" viewBox="-55 -55 110 110" aria-hidden="true">
    {values.map((value, index) => {
      const length = value / total * 100;
      const start = offset;
      offset += length;
      return <circle key={index} onClick={pick && (() => pick(index))}
        opacity={!selected.length || selected.includes(index) ? 1 : .25}
        r="42" fill="none" stroke={colors[index % colors.length]} strokeWidth="14"
        pathLength="100" strokeDasharray={`${length - Math.min(.6, length / 8)} 100`}
        strokeDashoffset={-start} transform="rotate(-90)" />;
    })}
    <text textAnchor="middle" y="2" fontSize="16" fontWeight="600" fill="currentColor">
      {selected.length ? Math.round(share * 100) : 100}%
    </text>
    <text textAnchor="middle" y="15" fontSize="8" fill="currentColor">{selected.length ? "Selected" : "Total"}</text>
  </svg>;
}

function Trend({ data, values, area, selected, print, pick }: {
  data: Series; values: number[]; area: boolean; selected: number[]; print: boolean; pick?: (i: number) => void;
}) {
  const gradient = useId();
  const [hover, setHover] = useState<number | null>(null);
  const points = values.map((value, i) => [values.length === 1 ? 150 : i * 300 / (values.length - 1), 104 - value * 96]);
  const path = points.map(point => point.join(",")).join(" ");
  return <div className="gu-plot" onPointerLeave={() => setHover(null)}>
    <svg viewBox="-6 0 312 110" aria-hidden="true">
      {!print && <defs><linearGradient id={gradient} x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".3" />
        <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
      </linearGradient></defs>}
      {[8,40,72,104].map(y => <path key={y} d={`M0 ${y}H300`} stroke="var(--border)" strokeDasharray={print ? undefined : "3 3"} />)}
      {area && <polygon points={`0,104 ${path} 300,104`} fill={print ? "currentColor" : `url(#${gradient})`} fillOpacity={print ? .18 : undefined} />}
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" points={path} />
      {points.map(([x,y], i) => <g key={i}>
        {hover === i && <path d={`M${x} 4V104`} stroke="currentColor" strokeDasharray="2 2" />}
        <circle cx={x} cy={y} r={selected.includes(i) || hover === i ? 5 : 3.5}
          fill="currentColor" stroke="var(--surface)" strokeWidth="1.5">
          <title>{`${data.items[i].label} · ${data.items[i].value}`}</title>
        </circle>
        {pick && <rect x={x - 150 / Math.max(1, values.length-1)} y="0" height="110"
          width={300 / Math.max(1, values.length-1)} fill="transparent"
          onPointerEnter={() => setHover(i)} onClick={() => pick(i)} />}
      </g>)}
    </svg>
    {hover !== null && <span className="gu-tip" style={{left: `clamp(28%, ${points[hover][0] / 3}%, 72%)`}}>
      {data.items[hover].label} · {data.items[hover].value}
    </span>}
  </div>;
}

export function Chart({ data, print }: { data: Series; print: boolean }) {
  const [selected, setSelected] = useState<number[]>([]);
  const [view, setView] = useState<Series["type"]>(data.type);
  const { items } = data;
  const type = print ? data.type : view;
  const trend = type === "line" || type === "area";
  function select(index: number) {
    setSelected(current => current.includes(index) ? current.filter(i => i !== index) : [...current, index]);
  }
  const selection = selected.length ? items.filter((_, index) => selected.includes(index)) : items;
  const max = Math.max(...items.map(item => Math.max(Number(item.value), item.previous ?? 0))) || 1;
  const values = items.map(item => Number(item.value) / max);
  const total = values.reduce((sum, value) => sum + value, 0);
  return <>
    <div className="gu-heading">
      <strong className="gu-title">{data.title}</strong>
      {!print && type in icons && <div className="gu-views" role="group" aria-label={`Chart for ${data.title}`}>
        {Object.entries(icons).map(([name, path]) => <button type="button" key={name} title={`View as ${name}`}
          aria-label={`View as ${name}`} aria-pressed={type === name} onClick={() => setView(name as Series["type"])}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
        </button>)}
      </div>}
    </div>
    {trend && <Trend data={data} values={values} area={type === "area"} selected={selected} print={print} pick={print ? undefined : select}/>}
    <div className={type === "pie" ? "gu-distribution" : undefined}>
      {type === "pie" && <Donut values={values} selected={selected} pick={print ? undefined : select}/>}
      <div className="gu-items" data-view={type} data-compact={trend && items.length <= 7}>
        {items.map(({label, value, previous}, i) => {
          if (type === "details") return print ? <div key={i} className="gu-answer"><strong>{label}</strong><div>{value}</div></div> :
            <details key={i}><summary>{label}</summary><div>{value}</div></details>;
          const content = <>
            <span className="gu-label">{type === "pie" && <i style={{background: colors[i % colors.length]}}/>}{label}</span>
            <strong>{previous !== undefined && <small>Previous {previous} → </small>}{value}
              {type === "pie" && total > 0 && <small> · {(100 * values[i] / total).toFixed(1)}%</small>}</strong>
            {(type === "bars" || type === "comparison") && <span className="genui-track" aria-hidden="true">
              {previous !== undefined && <span style={{width: previous / max * 100 + "%", opacity: .35}} />}
              <span style={{width: values[i] * 100 + "%"}} />
            </span>}
          </>;
          return <div key={i} className="genui-row">
            {print ? content : <button type="button" aria-pressed={selected.includes(i)}
              aria-label={`${label} · ${value}${previous === undefined ? "" : ", previous " + previous}`}
              onClick={() => select(i)}>{content}</button>}
          </div>;
        })}
      </div>
    </div>
    {!print && <div className="gu-actions">
      {selected.length > 0 && <button type="button" onClick={() => setSelected([])}>Clear selection ({selected.length})</button>}
      <AttachSelection panel={{ ...data, type, items: selection }} />
    </div>}
  </>;
}
