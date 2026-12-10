import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Impression, Sheet, type SlideProps } from "@/components/print/Print";
import { ArrowRight } from "lucide-react";

export default function IntroSlide({ data, onNext }: SlideProps) {
  return <Sheet section="01 / THE COVER" title={<>A year <em>in code.</em></>} className="print-cover">
    <div className="print-cover-body">
      <div className="print-cover-year">
        <span className="print-label">The annual GitStory folio</span>
        <Impression value={String(data.year)} />
      </div>
      <div className="print-cover-credit">
        <div className="print-signature">
          <Avatar className="size-10">
            <AvatarImage src={data.avatarUrl} alt="" />
            <AvatarFallback>{data.username[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div><div className="print-label">A personal edition</div><p>@{data.username}</p></div>
        </div>
        <button type="button" onClick={onNext} className="print-action print-action-primary">Begin your story <ArrowRight size={16} /></button>
      </div>
    </div>
  </Sheet>;
}
