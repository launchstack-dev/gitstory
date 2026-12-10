import { Ledger, Sheet, type SlideProps } from "@/components/print/Print";

const quips: Record<string, string> = {
  TypeScript: "Type Safety Artisan", JavaScript: "The Web Weaver", Python: "Elegance in Simplicity",
  Rust: "Fearless and Fast", Go: "Simplicity at Scale", Java: "Enterprise Architect",
  "C++": "Performance Alchemist", HTML: "Structure Sculptor", CSS: "Pixel Perfectionist",
};

export default function LanguagesSlide({ data }: SlideProps) {
  const languages = [...data.topLanguages].sort((a, b) => b.percentage - a.percentage).slice(0, 5);
  const topics = [...new Set(data.topRepos.flatMap(repo => repo.topics))]
    .filter(topic => !languages.some(lang => lang.name.toLowerCase() === topic.toLowerCase())).slice(0, 10);
  return <Sheet section="07 / THE INKS" title={<>Your <em>craft.</em></>} subtitle={quips[languages[0]?.name] ?? "Master of Many"}>
    <div className="print-split">
      <div>
        <div className="print-ink-stack" aria-label="Language proportions" role="img">
          {languages.map(lang => <span key={lang.name} title={`${lang.name} · ${lang.percentage}%`} style={{ flexGrow: lang.percentage }} />)}
        </div>
        <div className="print-stamp">{languages[0]?.name ?? "Polyglot"}</div>
        <div className="print-label">Primary language</div>
      </div>
      <Ledger rows={languages.map(lang => [lang.name, `${lang.percentage}%`])} />
    </div>
    {topics.length > 0 && <p className="print-note">Also in the mix · {topics.join(" / ")}</p>}
  </Sheet>;
}
