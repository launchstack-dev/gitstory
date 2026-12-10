import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, type SlideProps } from "@/components/print/Print";

export default function TopicsSlide({ data }: SlideProps) {
  const isMobile = useIsMobile();
  const topics = [...new Set(data.topRepos.flatMap(repo => repo.topics))];
  const showTopics = topics.length > 3;
  const items = showTopics ? topics.slice(0, isMobile ? 8 : 15) : data.topLanguages.slice(0, 5).map(l => l.name);
  return <Sheet section="08 / THE INDEX" title={showTopics ? <>What <em>drives you.</em></> : <>Your <em>tech DNA.</em></>}>
    <ul className="print-topics">{items.map((item, i) => <li key={item}>
      <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{item}
    </li>)}</ul>
    {!items.length && <p className="print-note">No topics or languages to index yet.</p>}
  </Sheet>;
}
