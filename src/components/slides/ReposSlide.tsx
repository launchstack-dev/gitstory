import { ArrowUpRight } from "lucide-react";
import { Sheet, number, type SlideProps } from "@/components/print/Print";

export default function ReposSlide({ data }: SlideProps) {
  const repos = data.topRepos.slice(0, 3);
  return <Sheet section="09 / SELECTED WORK" title={<>Top <em>repositories.</em></>}>
    {repos.length ? <ol className="print-repos">{repos.map((repo, index) => <li key={repo.url || index}>
      <span className="print-label print-repo-index">0{index + 1}</span>
      <div><h2>{repo.name}</h2>
        <p className="print-repo-description" title={repo.description}>{repo.description || "No description provided."}</p>
        <p className="print-label">{repo.language || "Unknown language"} · {number(repo.stars)} stars</p></div>
      {repo.url && <a className="print-action" href={repo.url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${repo.name}`}>
        <span>Visit</span><ArrowUpRight size={14} />
      </a>}
    </li>)}</ol> : <p className="print-note">No repositories discovered yet.</p>}
  </Sheet>;
}
