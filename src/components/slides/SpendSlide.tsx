import { GitStoryData } from "@/types";
import { motion } from "motion/react";
import { Coins } from "lucide-react";
import { DotPattern } from "@/components/ui/dot-pattern";
import { NumberTicker } from "@/components/ui/number-ticker";

interface SlideProps {
    data: GitStoryData;
    isActive: boolean;
}

const fmtDate = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function SpendSlide({ data, isActive }: SlideProps) {
    const spend = data.spend;
    if (!spend) return null;
    const millions = spend.totalTokens / 1_000_000;
    const max = Math.max(...spend.sources.map(s => s.tokens), 1);

    return (
        <div className="flex flex-col items-center justify-center h-full p-4 md:p-8 bg-background text-foreground relative overflow-hidden">
            <DotPattern className="opacity-20 [mask-image:radial-gradient(ellipse_at_center,white,transparent)]" />
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={isActive ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6 }}
                className="z-10 w-full max-w-2xl text-center"
            >
                <Coins className="mx-auto mb-3 size-8 text-amber-500" />
                <h2 className="text-3xl md:text-5xl font-serif italic font-bold tracking-tight">Your Token Spend</h2>
                <p className="text-muted-foreground text-sm mt-1">
                    {fmtDate(spend.firstDate)} – {fmtDate(spend.lastDate)}
                </p>

                <div className="mt-8 text-5xl md:text-7xl font-bold tracking-tighter text-amber-500">
                    <NumberTicker value={Number(millions.toFixed(1))} decimalPlaces={1} />
                    <span className="text-2xl md:text-3xl text-muted-foreground ml-1">M tokens</span>
                </div>
                {spend.totalCostUsd > 0 && (
                    <p className="mt-2 text-lg text-muted-foreground">≈ ${spend.totalCostUsd.toFixed(2)} spent</p>
                )}
                <p className="mt-2 text-sm text-muted-foreground">
                    Peak day: <strong>{fmtDate(spend.peakDay.date)}</strong> ({(spend.peakDay.tokens / 1_000_000).toFixed(1)}M)
                </p>

                <div className="mt-8 space-y-3 text-left">
                    {spend.sources.map(s => (
                        <div key={s.source}>
                            <div className="flex justify-between text-xs font-mono mb-1">
                                <span>{s.source}</span>
                                <span>{(s.tokens / 1_000_000).toFixed(1)}M{s.costUsd > 0 ? ` · $${s.costUsd.toFixed(2)}` : ""}</span>
                            </div>
                            <div className="h-2 rounded-full bg-muted overflow-hidden">
                                <div className="h-full bg-amber-500" style={{ width: `${(s.tokens / max) * 100}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
