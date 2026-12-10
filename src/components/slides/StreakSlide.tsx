import { Impression, Ledger, Sheet, type SlideProps } from "@/components/print/Print";
import { currentRun } from "@/lib/fabric";

export default function StreakSlide({ data }: SlideProps) {
  const { longestStreak, contributions } = data;
  const activeDays = contributions.filter(c => c.count > 0).length;
  const consistency = contributions.length ? Math.round(activeDays / contributions.length * 100) : 0;
  const tier = longestStreak >= 100 ? "Legendary" : longestStreak >= 50 ? "Epic" :
    longestStreak >= 30 ? "Rare" : longestStreak >= 14 ? "Uncommon" : "Common";
  return <Sheet section="03 / THE RUN" title={<>A thread <em>unbroken.</em></>} className="print-window-sheet">
    <div className="print-window-body print-split">
      <div><Impression value={longestStreak} /><div className="print-label">Consecutive days · {tier}</div></div>
      <Ledger rows={[["Current streak", `${currentRun(contributions)} days`], ["Consistency", `${consistency}% active`]]} />
    </div>
    <div className="print-window" aria-hidden="true" />
    <div className="print-caption"><span>01 JAN</span><span className="print-key">Accent ink marks your longest run</span><span>31 DEC</span></div>
  </Sheet>;
}
