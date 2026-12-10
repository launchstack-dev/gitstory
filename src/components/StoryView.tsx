"use client";

import type { CSSProperties } from "react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ChevronLeft, ChevronRight, Moon, Pause, Play, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { parseAsString, useQueryState } from "nuqs";
import type { GitStoryData } from "@/types";
import { fabricForYear } from "@/lib/fabric";
import { inkVars } from "@/lib/ink";
import { typeProfile } from "@/lib/typeProfile";
import Fabric, { type SlideId } from "./print/Fabric";
import { Folio, type SlideProps } from "./print/Print";
import IntroSlide from "./slides/IntroSlide";
import StatsSlide from "./slides/StatsSlide";
import StreakSlide from "./slides/StreakSlide";
import CompositionSlide from "./slides/CompositionSlide";
import ProductivitySlide from "./slides/ProductivitySlide";
import VelocitySlide from "./slides/VelocitySlide";
import LanguagesSlide from "./slides/LanguagesSlide";
import TopicsSlide from "./slides/TopicsSlide";
import ReposSlide from "./slides/ReposSlide";
import CommunitySlide from "./slides/CommunitySlide";
import SpendSlide from "./slides/SpendSlide";
import ArchetypeSlide from "./slides/ArchetypeSlide";
import OutroSlide from "./slides/OutroSlide";

const SLIDE_DURATION = 10_000;
const ALL_SLIDES: { id: SlideId; component: React.ComponentType<SlideProps>; when?: (data: GitStoryData) => boolean }[] = [
  { id: "intro", component: IntroSlide },
  { id: "stats", component: StatsSlide },
  { id: "streak", component: StreakSlide },
  { id: "heatmap", component: CompositionSlide },
  { id: "productivity", component: ProductivitySlide },
  { id: "velocity", component: VelocitySlide },
  { id: "languages", component: LanguagesSlide },
  { id: "topics", component: TopicsSlide },
  { id: "repos", component: ReposSlide },
  { id: "community", component: CommunitySlide },
  { id: "spend", component: SpendSlide, when: data => !!data.spend },
  { id: "archetype", component: ArchetypeSlide },
  { id: "outro", component: OutroSlide },
];

const Slide = memo(function Slide({ component: Component, data, onNext }: SlideProps & {
  component: React.ComponentType<SlideProps>;
}) {
  return <Component data={data} onNext={onNext} />;
});

function StoryProgress({ slides, index, paused, next }: {
  slides: typeof ALL_SLIDES; index: number; paused: boolean; next: () => void;
}) {
  const active = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    if (paused) return;
    const started = performance.now() - elapsed.current;
    let frame = 0;
    const animate = (now: number) => {
      elapsed.current = Math.max(0, now - started);
      const progress = Math.min(1, elapsed.current / SLIDE_DURATION);
      active.current?.style.setProperty("--print-progress", String(progress));
      if (progress < 1) frame = requestAnimationFrame(animate);
      else next();
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [paused, next]);

  return <div className="print-progress" aria-hidden="true">
    {slides.map((slide, i) => <div key={slide.id}><div
      ref={i === index ? active : undefined}
      style={{ "--print-progress": i < index ? 1 : 0 } as CSSProperties}
    /></div>)}
  </div>;
}

export default function StoryView({ data }: { data: GitStoryData }) {
  const slides = useMemo(() => ALL_SLIDES.filter(slide => !slide.when || slide.when(data)), [data]);
  const cells = useMemo(() => fabricForYear(data.year, data.contributions), [data]);
  const style = useMemo(() => {
    const profile = typeProfile(data);
    return { ...inkVars(data), "--print-width": profile.width, "--print-weight": profile.weight } as CSSProperties;
  }, [data]);
  const [slideParam, setSlideParam] = useQueryState("slide", parseAsString.withDefault("intro"));
  const [paused, setPaused] = useState(false);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const reduced = useReducedMotion();
  const index = Math.max(0, slides.findIndex(slide => slide.id === slideParam));
  const current = slides[index];

  const next = useCallback(() => {
    if (index < slides.length - 1) void setSlideParam(slides[index + 1].id);
  }, [index, slides, setSlideParam]);
  const previous = useCallback(() => {
    if (index > 0) void setSlideParam(slides[index - 1].id);
  }, [index, slides, setSlideParam]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        target?.closest("input, textarea, select, [contenteditable], [role=menuitem]")) return;
      if (["ArrowRight", "ArrowDown"].includes(event.key)) { event.preventDefault(); next(); }
      if (["ArrowLeft", "ArrowUp"].includes(event.key)) { event.preventDefault(); previous(); }
      if (event.key === " " && (!target?.closest("button, a") || target.closest("[data-story-nav]"))) {
        event.preventDefault();
        setPaused(value => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, previous]);

  return <div className="print-story" style={style} data-story-slide={current.id}>
    <StoryProgress key={current.id} slides={slides} index={index} paused={paused} next={next} />
    <header className="print-chrome">
      <button type="button" className="print-action" onClick={() => router.push("/")} aria-label="Exit story"><ArrowLeft size={16} /><span>Exit</span></button>
      <span className="print-masthead">GitStory <span> / </span> {data.year} edition</span>
      <div className="print-controls">
        <button type="button" className="print-action print-icon" onClick={() => setPaused(value => !value)} aria-label={paused ? "Play" : "Pause"}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button type="button" className="print-action print-icon" aria-label="Toggle theme" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Sun size={16} className="print-theme-sun" /><Moon size={16} className="print-theme-moon" />
        </button>
      </div>
    </header>
    <Fabric cells={cells} slide={current.id} />
    <div className="print-stage" onClick={event => {
      if (event.defaultPrevented || event.detail === 0 ||
        (event.target instanceof Element && event.target.closest("button, a, input, textarea, select, [role=menuitem]"))) return;
      const frame = event.currentTarget.getBoundingClientRect();
      const edge = frame.width * (window.matchMedia("(min-width: 768px)").matches ? 0.1 : 0.15);
      if (event.clientX < frame.left + edge) previous();
      else if (event.clientX > frame.right - edge) next();
    }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={current.id} className="print-page" data-print-page={current.id}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: reduced ? 0.16 : 0.22, ease: reduced ? "easeOut" : t => Math.floor(t * 5) / 5 }}
        >
          <Folio.Provider value={index + 1}><Slide component={current.component} data={data} onNext={next} /></Folio.Provider>
        </motion.div>
      </AnimatePresence>
    </div>
    {index > 0 && <button type="button" className="print-tap print-tap-prev" data-story-nav aria-label="Previous Slide" onClick={previous}><ChevronLeft size={21} /></button>}
    {index < slides.length - 1 && <button type="button" className="print-tap print-tap-next" data-story-nav aria-label="Next Slide" onClick={next}><ChevronRight size={21} /></button>}
    <footer className="print-colophon">
      <span><i /><i /> Two-ink edition</span>
      <span>{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
    </footer>
  </div>;
}
