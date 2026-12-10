"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Copy, Download, RefreshCw, Share2 } from "lucide-react";
import { Sheet, number, type SlideProps } from "@/components/print/Print";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icons } from "@/components/custom/icons";
import { siteConfig } from "@/lib/config";
import { storyPath } from "@/lib/storyYear";
import { CARD_HEIGHT, CARD_WIDTH, drawShareCard } from "@/lib/shareCard";

export default function OutroSlide({ data }: SlideProps) {
  const card = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const mode = resolvedTheme === "dark" ? "dark" : "light";
  const [prepared, setPrepared] = useState<typeof mode | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const shareUrl = new URL(storyPath(data.username, data.year), siteConfig.url).toString();
  const shareText = `Check out my GitHub Year in Review! 🚀\n\n${number(data.totalCommits)} commits this year as "${data.archetype}"\n\n#GitStory #GitHub`;

  useEffect(() => {
    const target = card.current;
    if (!target) return;
    let live = true;
    // Paint into a scratch canvas bearing the preview's inherited font properties. Commit
    // only the latest paint if a viewer toggles theme or leaves during font loading.
    const scratch = document.createElement("canvas");
    const styles = getComputedStyle(target);
    for (const variable of ["--font-anybody", "--font-space-mono", "--font-instrument-serif"]) {
      scratch.style.setProperty(variable, styles.getPropertyValue(variable));
    }
    drawShareCard(scratch, data, mode).then(() => {
      if (!live) return;
      target.width = scratch.width;
      target.height = scratch.height;
      target.getContext("2d")?.drawImage(scratch, 0, 0);
      setPrepared(mode);
      setError("");
    }).catch(() => { if (live) setError("Couldn’t prepare the print."); });
    return () => { live = false; };
  }, [data, mode]);

  const download = () => {
    if (prepared !== mode || !card.current) return;
    // Synchronous encode and click preserve the user gesture on WebKit.
    const link = document.createElement("a");
    try {
      link.href = card.current.toDataURL("image/png");
      link.download = `gitstory-${data.username}.png`;
      link.click();
    } catch { setError("Couldn’t download the print."); }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setCopied(true);
      setError("");
    } catch { setError("Couldn’t copy the link."); }
  };

  const url = encodeURIComponent(shareUrl), text = encodeURIComponent(shareText);
  const shares = [
    ["X / Twitter", `https://twitter.com/intent/tweet?text=${text}&url=${url}`, Icons.xTwitter],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${url}`, Icons.linkedin],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${url}`, Icons.facebook],
    ["Reddit", `https://reddit.com/submit?url=${url}&title=${text}`, Icons.reddit],
    ["WhatsApp", `https://wa.me/?text=${text}%20${url}`, Icons.whatsapp],
  ] as const;

  return <Sheet section="THE COLOPHON" title={<>Take a print <em>with you.</em></>} className="print-outro">
    <canvas ref={card} width={CARD_WIDTH * 2} height={CARD_HEIGHT * 2} className="print-share-card"
      role="img" aria-label={`GitStory ${data.year}, @${data.username}, ${data.archetype}, ${number(data.totalCommits)} commits, top language ${data.topLanguages[0]?.name ?? "Polyglot"}, top project ${data.topRepo?.name ?? "Top Secret"}, and the complete contribution cloth`} />
    <div className="print-share-actions">
      <button type="button" className="print-action print-action-primary" disabled={prepared !== mode} onClick={download}><Download size={14} /> Download Snapshot</button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button type="button" className="print-action"><Share2 size={14} /> Share</button></DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          {shares.map(([label, href, Icon]) => <DropdownMenuItem key={label} asChild>
            <a href={href} target="_blank" rel="noopener noreferrer"><Icon className="size-4" /> {label}</a>
          </DropdownMenuItem>)}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void copy()}><Copy size={14} /> {copied ? "Copied!" : "Copy"}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link href="/" className="print-action"><RefreshCw size={14} /> Create Another</Link>
    </div>
    {copied && <span className="sr-only" role="status">Story link copied</span>}
    {error && <p className="print-note" role="status">{error}</p>}
  </Sheet>;
}
