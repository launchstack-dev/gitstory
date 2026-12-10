import { Impression, Ledger, Sheet, dateLabel, type SlideProps } from "@/components/print/Print";

export default function SpendSlide({ data }: SlideProps) {
  const spend = data.spend;
  if (!spend) return null;
  const millions = (tokens: number) => (tokens / 1_000_000).toFixed(1);
  const max = Math.max(1, ...spend.sources.map(source => source.tokens));
  return <Sheet section="THE ACCOUNT" title={<>Your token <em>spend.</em></>}
    subtitle={`${dateLabel(spend.firstDate, true)} – ${dateLabel(spend.lastDate, true)} · from your exports`}>
    <div className="print-split">
      <div><Impression value={millions(spend.totalTokens)} /><div className="print-label">Million tokens</div></div>
      <Ledger rows={[
        ...(spend.totalCostUsd > 0 ? [["Estimated spend", `$${spend.totalCostUsd.toFixed(2)}`] as [string, string]] : []),
        ["Peak day", `${dateLabel(spend.peakDay.date, true)} · ${millions(spend.peakDay.tokens)}M`],
      ]} />
    </div>
    <ul className="print-spend">{spend.sources.map(source => <li key={source.source}>
      <div><span>{source.source}</span><span>{millions(source.tokens)}M{source.costUsd > 0 ? ` · $${source.costUsd.toFixed(2)}` : ""}</span></div>
      <i aria-hidden="true" style={{ width: `${source.tokens / max * 100}%` }} />
    </li>)}</ul>
  </Sheet>;
}
