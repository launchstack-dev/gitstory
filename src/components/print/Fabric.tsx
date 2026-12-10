import { memo } from "react";
import { FABRIC_WIDTH, FABRIC_HEIGHT, fabricForYear } from "@/lib/fabric";

export const cameras = {
  intro: "translate(0, 7%) rotate(-14deg) scale(1.85)",
  stats: "translate(10%, 3%) rotate(-11deg) scale(1.94)",
  streak: "translate(0, 0) rotate(0) scale(1)",
  heatmap: "translate(0, 0) rotate(0) scale(1)",
  productivity: "translate(-7%, 7%) rotate(13deg) scale(1.9)",
  velocity: "translate(0, -4%) rotate(-9deg) scale(1.78)",
  languages: "translate(4%, 4%) rotate(12deg) scale(1.83)",
  topics: "translate(-7%, 5%) rotate(-15deg) scale(1.65)",
  repos: "translate(7%, -5%) rotate(-12deg) scale(1.85)",
  community: "translate(-7%, 5%) rotate(15deg) scale(1.8)",
  spend: "translate(2%, -5%) rotate(-10deg) scale(1.75)",
  archetype: "translate(0, 5%) rotate(12deg) scale(1.72)",
  outro: "translate(0, 0) rotate(-8deg) scale(1.26)",
} as const;

export type SlideId = keyof typeof cameras;

const Threads = memo(function Threads({ cells }: { cells: ReturnType<typeof fabricForYear> }) {
  return cells.map(({ date, x, y, rx, ry, count, warp, lit }) => (
    <path key={date} data-day={date} data-run={lit || undefined}
      className={count === 0 ? "thread-empty" : warp ? "thread-warp" : "thread-weft"}
      d={`M${x - rx} ${y} ${x} ${y - ry} ${x + rx} ${y} ${x} ${y + ry}Z`} />
  ));
});

export default function Fabric({ cells, slide }: { cells: ReturnType<typeof fabricForYear>; slide: SlideId }) {
  return (
    <svg aria-hidden="true" className="story-fabric" data-camera={slide} viewBox={`0 0 ${FABRIC_WIDTH} ${FABRIC_HEIGHT}`}>
      <g className="story-fabric-camera" style={{ transform: cameras[slide] }}><Threads cells={cells} /></g>
    </svg>
  );
}
