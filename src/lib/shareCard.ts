import type { GitStoryData } from "@/types";
import { fabricForYear, FABRIC_WIDTH } from "./fabric";
import { inkPair, PAPER, textInk, type PrintMode } from "./ink";
import { typeProfile } from "./typeProfile";
import { siteConfig } from "./config";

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

function loadAvatar(url: string) {
  return new Promise<HTMLImageElement | null>(resolve => {
    if (!url) { resolve(null); return; }
    const image = new Image();
    const finish = (result: HTMLImageElement | null) => {
      window.clearTimeout(timeout);
      image.onload = image.onerror = null;
      resolve(result);
    };
    const timeout = window.setTimeout(() => finish(null), 1500);
    image.crossOrigin = "anonymous";
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = url;
  });
}

function printAvatar(context: CanvasRenderingContext2D, image: HTMLImageElement | null, initial: string, mono: string) {
  const x = 549, y = 69, side = 58;
  context.strokeRect(x + 0.5, y + 0.5, side, side);
  if (image) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 18;
    const sample = tile.getContext("2d");
    try {
      if (sample) {
        const edge = Math.min(image.naturalWidth, image.naturalHeight);
        sample.drawImage(image, (image.naturalWidth - edge) / 2, (image.naturalHeight - edge) / 2, edge, edge, 0, 0, 18, 18);
        const { data } = sample.getImageData(0, 0, 18, 18);
        for (let p = 0; p < 18 * 18; p++) {
          const luminance = (data[p * 4] + data[p * 4 + 1] + data[p * 4 + 2]) / (3 * 255);
          const dot = (1 - luminance) * (data[p * 4 + 3] / 255) * 2.75;
          context.fillRect(x + 3 + (p % 18) * 2.9, y + 3 + Math.floor(p / 18) * 2.9, dot, dot);
        }
        return;
      }
    } catch {
      // A broken or unreadable image must not block the print.
    }
  }
  context.textAlign = "center";
  context.font = `28px ${mono}`;
  context.fillText(initial, x + side / 2, y + 39);
  context.textAlign = "left";
}

/** Preview and export use the same two transparent ink plates. No DOM capture or foreignObject. */
export async function drawShareCard(canvas: HTMLCanvasElement, data: GitStoryData, mode: PrintMode) {
  const generatedAt = new Date();
  const profile = typeProfile(data);
  const styles = getComputedStyle(canvas);
  const family = (variable: string, fallback: string) => (canvas.style.getPropertyValue(variable) || styles.getPropertyValue(variable)).trim().split(",")[0] || fallback;
  const serif = family("--font-instrument-serif", "Georgia");
  const mono = family("--font-space-mono", "monospace");
  const sans = family("--font-anybody", "sans-serif");
  const avatarPromise = loadAvatar(data.avatarUrl);
  const fontReady = await Promise.allSettled([
    document.fonts.load(`italic 46px ${serif}`, `@${data.username}`),
    document.fonts.load(`${profile.weight} 83px ${sans}`, "0123456789,"),
    document.fonts.load(`17px ${mono}`, "GITSTORY 0123456789"),
  ]);
  const available = (index: number, family: string, fallback: string) => fontReady[index].status === "fulfilled" ? family : fallback;
  const serifFace = available(0, serif, "Georgia");
  const monoFace = available(2, mono, "monospace");
  const serifFont = `italic 46px ${serifFace}`;
  const heroFont = `${profile.weight} 83px ${available(1, sans, "sans-serif")}`;
  const monoFont = `17px ${monoFace}`;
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
  first.strokeStyle = inkA;
  text(first, `GITSTORY / ${data.year} EDITION`, 32, 39, monoFont);
  first.fillRect(505, 82, 12, 12);
  second.fillRect(514, 85, 12, 12);
  rule(first, 55);
  text(first, `@${data.username}`, 32, 102, serifFont, 454);
  printAvatar(first, await avatarPromise, data.username[0]?.toUpperCase() ?? "?", monoFace);
  text(first, data.archetype, 32, 128, monoFont);
  const joined = Date.parse(data.joinedAt);
  if (Number.isFinite(joined)) {
    const elapsed = Math.max(0, Math.floor((+generatedAt - joined) / 86_400_000));
    const years = Math.floor(elapsed / 365), days = elapsed % 365;
    first.textAlign = "right";
    text(first, `JOINED ${years ? `${years}Y ` : ""}${days}D AGO`, 608, 39, monoFont, 280);
    first.textAlign = "left";
  }
  const total = data.totalCommits.toLocaleString("en-US");
  const stretch = profile.width / 100;
  const headline = (context: CanvasRenderingContext2D, x: number, y: number) => {
    context.save();
    context.translate(x, y);
    context.scale(stretch, 1);
    text(context, total, 0, 0, heroFont, 350 / stretch);
    context.restore();
  };
  headline(first, 31, 219);
  headline(second, 34, 220);
  text(first, "COMMITS", 36, 249, monoFont);
  text(first, "TOP LANGUAGE", 402, 160, monoFont, 203);
  text(second, data.topLanguages[0]?.name ?? "Polyglot", 402, 186, `italic 29px ${serifFace}`, 203);
  text(first, "TOP PROJECT", 402, 218, monoFont, 203);
  const repo = data.topRepo;
  text(second, repo?.name || "Top Secret", 402, 246, `italic 28px ${serifFace}`, 203);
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
  text(first, new URL(siteConfig.url).host, 608, 455, monoFont, 280);
  rule(first, 472);
  const printDate = generatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const printTime = generatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  first.textAlign = "center";
  text(first, `${printDate} · ${printTime}`, 320, 488, `12px ${monoFace}`);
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
