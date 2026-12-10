import { Bars, Ledger, Sheet, type SlideProps } from "@/components/print/Print";

export default function ProductivitySlide({ data }: SlideProps) {
  const { productivity, busiestDay, weekdayStats, longestStreak } = data;
  const hour = productivity.peakHour;
  const persona = productivity.timeOfDay === "Late Night" ? "Night Owl" : productivity.timeOfDay === "Morning" ? "Early Bird" : productivity.timeOfDay === "Evening" ? "Evening Coder" : "Power Coder";
  return <Sheet section="THE RHYTHM" title={<>When <em>inspiration strikes.</em></>} subtitle={persona}>
    <div className="print-split">
      <Ledger rows={[
        ["Recent peak time", `${productivity.timeOfDay} · ~${hour}:00`],
        ["Busiest day", busiestDay],
        ["Longest run", `${longestStreak} days`],
      ]} />
      <div><span className="print-label">Weekly activity</span>
        <Bars label="Commits by day of week" items={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
          .map((label, i) => ({ label, value: weekdayStats[i] ?? 0 }))} />
      </div>
    </div>
  </Sheet>;
}
