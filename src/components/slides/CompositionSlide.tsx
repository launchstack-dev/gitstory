import { Ledger, Sheet, number, type SlideProps } from "@/components/print/Print";

export default function CompositionSlide({ data }: SlideProps) {
  const activeDays = data.contributions.filter(c => c.count > 0).length;
  const percentage = Math.round(activeDays / (data.contributions.length || 365) * 100);
  return <Sheet section="04 / THE CLOTH" title={<>One day, <em>one stitch.</em></>}
    subtitle={`${number(data.totalCommits)} moments of creation, woven in order.`} className="print-window-sheet">
    <Ledger className="print-window-body" rows={[
      ["Active days", `${percentage}%`], ["Longest streak", `${data.longestStreak} days`], ["Total commits", number(data.totalCommits)],
    ]} />
    <div className="print-window" aria-hidden="true" />
    <div className="print-caption"><span>01 JAN</span><span>Thicker thread = more contributions</span><span>31 DEC</span></div>
  </Sheet>;
}
