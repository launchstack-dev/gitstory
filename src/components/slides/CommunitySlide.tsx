import { Impression, Ledger, Sheet, number, type SlideProps } from "@/components/print/Print";

export default function CommunitySlide({ data }: SlideProps) {
  const { followers, following, totalStars } = data.community;
  return <Sheet section="10 / THE CIRCLE" title={<>Code <em>connects.</em></>}>
    <div className="print-split">
      <div><Impression value={totalStars} /><div className="print-label">Stars earned</div></div>
      <Ledger rows={[["Followers", number(followers)], ["Following", number(following)], ["Total stars", number(totalStars)]]} />
    </div>
  </Sheet>;
}
