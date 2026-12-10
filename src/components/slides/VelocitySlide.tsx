import { Bars, Impression, Ledger, Sheet, number, type SlideProps } from "@/components/print/Print";

export default function VelocitySlide({ data }: SlideProps) {
  const weeks = [];
  for (let i = 0; i < data.velocityData.length; i += 7) {
    weeks.push({ label: data.velocityData[i].date, value: data.velocityData.slice(i, i + 7).reduce((sum, day) => sum + day.commits, 0) });
  }
  const peak = weeks.reduce<(typeof weeks)[number] | undefined>((best, week) => !best || week.value > best.value ? week : best, undefined);
  return <Sheet section="06 / THE PACE" title={<>Making <em>momentum.</em></>}>
    <div className="print-split">
      <div><Impression value={data.totalCommits} /><div className="print-label">Total commits</div></div>
      <Ledger rows={[["Weekly max", `${number(peak?.value ?? 0)} commits`], ["Week of", peak?.label ?? "—"]]} />
    </div>
    <Bars label="Commits by week" items={weeks} dense />
  </Sheet>;
}
