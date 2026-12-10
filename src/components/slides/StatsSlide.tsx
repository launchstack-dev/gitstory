import { Impression, Ledger, Sheet, number, type SlideProps } from "@/components/print/Print";
import { typeProfile } from "@/lib/typeProfile";

export default function StatsSlide({ data }: SlideProps) {
  const { width, weight } = typeProfile(data);
  return <Sheet section="THE LEDGER" title={<>The year <em>in figures.</em></>}>
    <div className="print-split">
      <div>
        <Impression value={data.totalCommits} />
        <div className="print-label">Total commits</div>
        <p className="print-note">Letterforms set from your recent peak hour and commit count · width {width} / weight {weight}</p>
      </div>
      <Ledger rows={[
        ["Commits", number(data.totalCommits)],
        ["Longest streak", `${data.longestStreak} days`],
        ["Pull requests", number(data.contributionBreakdown.prs)],
        ["Code reviews", number(data.contributionBreakdown.reviews)],
        ["Issues opened", number(data.contributionBreakdown.issues)],
        ["Stars earned", number(data.community.totalStars)],
        ["Followers", number(data.community.followers)],
        ["Repositories", number(data.community.totalRepos)],
      ]} />
    </div>
  </Sheet>;
}
