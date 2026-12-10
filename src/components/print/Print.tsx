import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import type { GitStoryData } from "@/types";

export type SlideProps = { data: GitStoryData; onNext?: () => void };
export const number = (n: number) => n.toLocaleString("en-US");
export const dateLabel = (date: string, withYear = false) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: withYear ? "numeric" : undefined, timeZone: "UTC" });
export const Folio = createContext(1);

export function Sheet({ section, title, subtitle, children, className = "" }: {
  section: string; title: ReactNode; subtitle?: ReactNode; children: ReactNode; className?: string;
}) {
  const folio = useContext(Folio);
  return (
    <section className={`print-sheet ${className}`}>
      <header className="print-heading">
        <div className="print-kicker"><span>{String(folio).padStart(2, "0")} / {section}</span><span aria-hidden="true" className="print-register" /></div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

export function Ledger({ rows, className = "" }: { rows: [ReactNode, ReactNode][]; className?: string }) {
  return <dl className={`print-ledger ${className}`}>{rows.map(([name, value], index) => (
    <div key={index}><dt>{name}</dt><dd>{value}</dd></div>
  ))}</dl>;
}

export function Impression({ value }: { value: string | number }) {
  const text = typeof value === "number" ? number(value) : value;
  return <div className="print-impression" data-dense={text.length >= 8 || undefined} style={{ "--glyphs": Math.max(3, text.length) } as CSSProperties}>
    <span className="print-impression-offset" aria-hidden="true">{text}</span>
    <span className="print-impression-face">{text}</span>
  </div>;
}

export function Bars({ items, label, dense = false }: {
  items: { label: string; value: number }[]; label: string; dense?: boolean;
}) {
  const max = Math.max(...items.map(item => item.value), 1);
  return <div className={`print-bars ${dense ? "print-bars-dense" : ""}`} role="group" aria-label={label}>
    {items.map(({ label, value }, i) => (
      <div key={i} title={`${label} · ${number(value)} commits`} aria-label={`${label}: ${number(value)} commits`} role="img">
        <i style={{ height: `${Math.max(2, value / max * 100)}%` }} />
        {!dense && <span aria-hidden="true">{label}</span>}
      </div>
    ))}
  </div>;
}
