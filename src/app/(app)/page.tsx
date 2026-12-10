"use client";

import { Icons } from "@/components/custom/icons";
import { motion, AnimatePresence } from "motion/react";
import {
  Key,
  ChevronUp,
  ChevronDown,
  Loader2,
  CheckCircle2,
  XCircle,
  Lock,
  RefreshCw,
  AlertCircle,
  Play,
  ArrowBigRight,
  Wand,
  CheckIcon,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { startTransition, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { fetchStory } from "@/services/githubService";
import type { SpendSlice } from "@/services/story";
import AccountTokens, { newEntry, type TokenEntry } from "@/components/AccountTokens";
import StoryView from "@/components/StoryView";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import ShadTooltip from "@/components/custom/shad-tooltip";
import { Badge } from "@/components/ui/badge";
import { GitStoryData } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import RightSection from "@/components/RightSection";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTheme } from "next-themes";
import { currentStoryYear, storyPath } from "@/lib/storyYear";

export default function HomePage() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [username, setUsername] = useState("");
  const thisYear = currentStoryYear();
  const [year, setYear] = useState<number | null>(null);
  const [entries, setEntries] = useState<TokenEntry[]>([newEntry()]);
  const [spend, setSpend] = useState<SpendSlice[]>([]);
  const [storyData, setStoryData] = useState<GitStoryData | null>(null);
  const [showStory, setShowStory] = useState(false);
  const [error, setError] = useState<{
    message: string;
    type: "rate_limit" | "not_found" | "auth" | "generic";
  } | null>(null);

  // Set mounted state after hydration
  useEffect(() => {
    setMounted(true);
  }, []);

  // Tokens live in this tab only (sessionStorage); never in a URL.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("gitstory.tokens") || "[]") as string[];
      if (saved.length) setEntries(saved.map((token) => ({ ...newEntry(), token })));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem("gitstory.tokens", JSON.stringify(entries.map((e) => e.token).filter(Boolean)));
    } catch {}
  }, [entries]);

  const validEntries = entries.filter((e) => e.status === "valid" && e.login);
  const hasPrivateInput = validEntries.length > 0 || spend.length > 0;

  // Auto-fill username from the first connected account
  const firstLogin = validEntries[0]?.login;
  useEffect(() => {
    if (!username && firstLogin) setUsername(firstLogin);
  }, [username, firstLogin]);

  const { mutate: mutateFetchUserStory, isPending } = useMutation({
    mutationFn: async () => {
      setError(null);
      try {
        const head = username.trim();
        const named = validEntries.map((e) => ({ username: e.login!, token: e.token }));
        const headAcct = named.find((a) => a.username.toLowerCase() === head.toLowerCase()) ?? { username: head };
        const data = await fetchStory(
          [headAcct, ...named.filter((a) => a !== headAcct)],
          spend,
          year ?? currentStoryYear()
        );
        setStoryData(data);
        setShowStory(true);
      } catch (err: unknown) {
        console.error(err);

        // Parse error type for better UX
        const errorMessage =
          err instanceof Error ? err.message : "Failed to generate story.";
        let errorType: "rate_limit" | "not_found" | "auth" | "generic" =
          "generic";

        if (errorMessage.toLowerCase().includes("rate limit")) {
          errorType = "rate_limit";
        } else if (errorMessage.toLowerCase().includes("not found")) {
          errorType = "not_found";
        } else if (
          errorMessage.toLowerCase().includes("token") ||
          errorMessage.toLowerCase().includes("401")
        ) {
          errorType = "auth";
        }

        setError({ message: errorMessage, type: errorType });
      }
    },
  });

  const isLoading = isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username) return;

    // Private input (tokens, spend) is fetched in this browser; a plain username is a shareable public route.
    if (hasPrivateInput) {
      mutateFetchUserStory();
      return;
    }
    const url = storyPath(username.trim(), year ?? undefined);
    router.push(url as `/${string}`);
  };

  if (showStory && storyData) {
    return (
      <main className="fixed inset-0 z-50 bg-black text-white overflow-hidden">
        <StoryView data={storyData} />
      </main>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center justify-center w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div
        className="w-full max-w-md mx-auto"
      >
        <div className="text-center mb-12">
          {/* <Github size={64} className="mx-auto mb-6 text-white" /> */}
          <Icons.gitHub className="size-16! mx-auto mb-6" />
          <h1 className="text-5xl md:text-7xl font-serif italic mb-2 tracking-tight">
            GitStory
          </h1>
          <p className="text-muted-foreground font-sans tracking-widest text-sm uppercase">
            Every Commit Tells a Story
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldGroup>
            <Field>
              <Input
                id="github-username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter GitHub username"
                className="px-6 py-6 text-lg! font-mono text-center placeholder:text-muted-foreground/70"
                required
              />
            </Field>

            <Field>
              <select
                aria-label="Story year"
                value={year ?? ""}
                onChange={(e) => setYear(e.target.value ? Number(e.target.value) : null)}
                className="w-full rounded-md border bg-transparent px-6 py-3 font-mono text-center"
              >
                <option value="">{mounted ? thisYear : "Current year"}</option>
                {mounted && Array.from({ length: thisYear - 2022 }, (_, i) => thisYear - i - 1).map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </Field>

            <AccountTokens entries={entries} onEntries={setEntries} spend={spend} onSpend={setSpend} />

            <Button
              type="submit"
              size="lg"
              disabled={isLoading || !username.trim()}
              className="w-full px-6! py-6! font-semibold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed group"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin size-6" /> Generating...
                </>
              ) : (
                <>
                  Generate Story{" "}
                  <Wand className="size-4 group-hover:rotate-5 transition-transform" />
                </>
              )}
            </Button>

            {error && <p className="text-xs text-red-400 text-center">{error.message}</p>}

            {/* Enhanced Error Display */}
            {/* <AnimatePresence>
              {errorDetails && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`p-4 rounded-xl border ${
                    error?.type === 'rate_limit' 
                      ? 'bg-orange-900/20 border-orange-800/50' 
                      : error?.type === 'not_found'
                      ? 'bg-yellow-900/20 border-yellow-800/50'
                      : 'bg-red-900/20 border-red-800/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle size={18} className={`shrink-0 mt-0.5 ${
                      error?.type === 'rate_limit' ? 'text-orange-400' : 
                      error?.type === 'not_found' ? 'text-yellow-400' : 'text-red-400'
                    }`} />
                    <div className="flex-1">
                      <p className="font-bold text-sm text-white mb-1">{errorDetails.title}</p>
                      <p className="text-xs text-neutral-400 mb-2">{errorDetails.message}</p>
                      <p className="text-xs text-neutral-500">{errorDetails.suggestion}</p>
                      
                      {errorDetails.showTokenHint && !showTokenInput && (
                        <button
                          type="button"
                          onClick={() => setShowTokenInput(true)}
                          className="mt-2 text-xs text-hero-blue hover:underline flex items-center gap-1"
                        >
                          <Key size={10} /> Add Token for Higher Limits
                        </button>
                      )}
                      
                      {error?.type === 'rate_limit' && (
                        <button
                          type="button"
                          onClick={handleSubmit}
                          className="mt-2 text-xs text-hero-purple hover:underline flex items-center gap-1"
                        >
                          <RefreshCw size={10} /> Try Again
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence> */}
          </FieldGroup>
        </form>

        <div className="mt-8 text-center text-xs text-muted-foreground font-mono">
          <p className="mt-2 opacity-70">
            Curious? Try &apos;demo&apos; to preview the experience ✨
          </p>
        </div>

        {/* Credit to original project */}
        <div className="mt-6 text-center text-xs text-muted-foreground/60">
          <span>Forked with gratitude from </span>
          <a
            href="https://github.com/vishkx/gitstory"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-foreground hover:underline inline-flex items-center gap-0.5"
          >
            vishkx/gitstory <ExternalLink className="size-3" />
          </a>
        </div>
      </div>
      <div className="hidden lg:block relative w-full aspect-square">
        <RightSection />
      </div>
    </div>
  );
}
