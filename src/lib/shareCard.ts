import type { GitStoryData } from "@/types";
import { fabricForYear, FABRIC_WIDTH } from "./fabric";
import { inkPair, PAPER, textInk, type PrintMode } from "./ink";

export const CARD_WIDTH = 640;
export const CARD_HEIGHT = 496;
const scale = 2;

function plate(canvas: HTMLCanvasElement) {
  canvas.width = CARD_WIDTH * scale;
  canvas.height = CARD_HEIGHT * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.scale(scale, scale);
  return context;
}

/** Preview and export use the same two transparent ink plates. No DOM capture or foreignObject. */
export async function drawShareCard(canvas: HTMLCanvasElement, data: GitStoryData, mode: PrintMode) {
  const styles = getComputedStyle(canvas);
  const family = (variable: string, fallback: string) => (canvas.style.getPropertyValue(variable) || styles.getPropertyValue(variable)).trim().split(",")[0] || fallback;
  const serif = family("--font-instrument-serif", "Georgia");
  const mono = family("--font-space-mono", "monospace");
  const sans = family("--font-anybody", "sans-serif");
  const serifFont = `italic 46px ${serif}`, heroFont = `750 83px ${sans}`, monoFont = `17px ${mono}`;
  await Promise.all([
    document.fonts.load(serifFont, `@${data.username}`),
    document.fonts.load(heroFont, "0123456789,"),
    document.fonts.load(monoFont, "GITSTORY 0123456789"),
  ]);
  const a = document.createElement("canvas"), b = document.createElement("canvas");
  const first = plate(a), second = plate(b);
  const pair = inkPair(data), paper = PAPER[mode];
  const inkA = textInk(pair.a, mode), inkB = textInk(pair.b, mode);

  function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, font: string, width = 576) {
    ctx.font = font;
    ctx.fillText(value, x, y, width);
  }
  function rule(ctx: CanvasRenderingContext2D, y: number) {
    ctx.fillRect(32, y, 576, 1);
  }

  first.fillStyle = inkA;
  second.fillStyle = inkB;
  text(first, `GITSTORY / ${data.year} EDITION`, 32, 39, monoFont);
  first.fillRect(579, 82, 12, 12);
  second.fillRect(588, 85, 12, 12);
  rule(first, 55);
  text(first, `@${data.username}`, 32, 102, serifFont, 530);
  text(first, data.archetype, 32, 128, monoFont);
  if (data.joinedAt) {
    const date = new Date(data.joinedAt);
    const joined = Number.isFinite(+date) ? date.getUTCFullYear() : "";
    if (joined) {
      first.textAlign = "right";
      text(first, `SINCE ${joined}`, 608, 39, monoFont);
      first.textAlign = "left";
    }
  }
  const total = data.totalCommits.toLocaleString("en-US");
  text(first, total, 31, 219, heroFont, 350);
  text(second, total, 34, 220, heroFont, 350);
  text(first, "COMMITS", 36, 249, monoFont);
  text(first, "TOP LANGUAGE", 402, 160, monoFont, 203);
  text(second, data.topLanguages[0]?.name ?? "Polyglot", 402, 186, `italic 29px ${serif}`, 203);
  text(first, "TOP PROJECT", 402, 218, monoFont, 203);
  const repo = data.topRepo;
  text(second, repo?.name || "Top Secret", 402, 246, `italic 28px ${serif}`, 203);
  if (repo?.stars > 0) text(first, `${repo.stars.toLocaleString("en-US")} stars`, 402, 268, monoFont, 203);

  const weaveScale = 576 / FABRIC_WIDTH;
  for (const { x, y, rx, ry, count, warp } of fabricForYear(data.year, data.contributions)) {
    const brush = warp ? first : second;
    brush.save();
    if (!count) brush.globalAlpha = 0.28;
    brush.translate(32 + x * weaveScale, 304 + y * weaveScale);
    brush.beginPath();
    brush.moveTo(-rx * weaveScale, 0);
    brush.lineTo(0, -ry * weaveScale);
    brush.lineTo(rx * weaveScale, 0);
    brush.lineTo(0, ry * weaveScale);
    brush.closePath();
    brush.fill();
    brush.restore();
  }
  rule(first, 294);
  rule(first, 389);
  text(first, "01 JAN", 32, 417, monoFont);
  first.textAlign = "center";
  text(first, "ACTIVITY / JAN–DEC", 320, 417, monoFont);
  first.textAlign = "right";
  text(first, "31 DEC", 608, 417, monoFont);
  first.textAlign = "left";
  text(first, "MOMENTUM", 32, 455, monoFont, 175);
  const daily = data.velocityData;
  const chunkSize = Math.ceil(daily.length / 12);
  const chunks: number[] = [];
  for (let i = 0; i < daily.length; i += chunkSize) {
    chunks.push(daily.slice(i, i + chunkSize).reduce((total, day) => total + day.commits, 0));
  }
  const peak = Math.max(1, ...chunks);
  chunks.forEach((volume, i) => {
    const height = Math.max(2, 24 * volume / peak);
    (i % 2 ? second : first).fillRect(170 + 12 * i, 459 - height, 9, height);
  });
  first.textAlign = "right";
  text(first, "GITSTORY", 608, 455, monoFont);
  rule(first, 472);
  const output = plate(canvas);
  output.fillStyle = paper;
  output.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  // The first plate blends only where it intersects the second, not into the stock.
  // Blend the plates on a transparent surface before laying them on paper.
  const merged = document.createElement("canvas");
  const composite = plate(merged);
  composite.drawImage(b, 0, 0, CARD_WIDTH, CARD_HEIGHT);
  composite.globalCompositeOperation = mode === "dark" ? "screen" : "multiply";
  composite.drawImage(a, 0, 0, CARD_WIDTH, CARD_HEIGHT);
  output.drawImage(merged, 0, 0, CARD_WIDTH, CARD_HEIGHT);
}
