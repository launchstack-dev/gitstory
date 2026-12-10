import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { typeProfile } from "../src/lib/typeProfile";

const ids = ["intro", "stats", "streak", "heatmap", "productivity", "velocity", "languages", "topics", "repos", "community", "spend", "archetype", "outro"];
const sizes = [{ width: 320, height: 568 }, { width: 390, height: 693 }, { width: 1440, height: 900 }];

async function expectPage(page: Page, slide: string) {
  const content = page.locator(`[data-print-page="${slide}"]`);
  await expect(content.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".print-story")).toHaveAttribute("data-story-slide", slide);
  return content;
}

for (const viewport of sizes) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`${viewport.width}px ${colorScheme}`, () => {
      test.use({ viewport, colorScheme, reducedMotion: "reduce" });
      test("walks every slide, bounds the content, and exports the printed card", async ({ page }, info) => {
        test.setTimeout(60_000);
        await page.goto("/");
        await page.getByRole("button", { name: "Pause" }).click();
        await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
        await page.getByRole("button", { name: "Begin your story" }).click();
        await expectPage(page, "stats");
        await page.getByRole("button", { name: "Next Slide" }).focus();
        await page.keyboard.press("ArrowLeft");
        await expectPage(page, "intro");
        const camera = page.locator(".story-fabric-camera");
        const fixedTransform = await camera.evaluate(el => getComputedStyle(el).transform);
        await expect(camera).toHaveCSS("transition-duration", "0s");
        for (const [index, slide] of ids.entries()) {
          const content = await expectPage(page, slide);
          await expect(camera).toHaveCSS("transform", fixedTransform);
          if (slide === "velocity") {
            await expect(content.getByText("Active weeks")).toBeVisible();
            await expect(content.getByText("Weekly avg")).toBeVisible();
          }
          if (slide === "spend") await expect(content.getByText(/Feb 1, 2025 – Nov 24, 2025/)).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          await expect.poll(() => content.evaluate(el => +getComputedStyle(el).opacity)).toBe(1);
          const overflow = await content.evaluate(el => {
            const frame = el.getBoundingClientRect();
            const errors: string[] = [];
            if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) errors.push("scrollable slide");
            for (const node of el.querySelectorAll<HTMLElement>(".print-heading, .print-ledger dd, .print-ledger dt, .print-impression-face, .print-action, .print-note, .print-topics li, .print-repos h2, .print-caption")) {
              const rect = node.getBoundingClientRect();
              if (rect.left < frame.left - 1 || rect.right > frame.right + 1 || rect.top < frame.top - 1 || rect.bottom > frame.bottom + 1 || node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== "inline") errors.push(node.textContent?.trim() ?? "element");
            }
            return errors;
          });
          expect(overflow).toEqual([]);
          if (slide === "streak") {
            await expect(page.locator(".story-fabric path[data-run=true]")).toHaveCount(38);
            const { caption, cloth } = await page.evaluate(() => ({
              caption: document.querySelector(".print-caption")!.getBoundingClientRect().top,
              cloth: document.querySelector(".story-fabric")!.getBoundingClientRect().bottom,
            }));
            expect(cloth).toBeLessThanOrEqual(caption + 2);
            expect(caption - cloth).toBeLessThan(18);
          }
          if (slide === "outro") {
            const downloadButton = page.getByRole("button", { name: "Download Snapshot" });
            await expect(downloadButton).toBeEnabled();
            const canvas = page.locator("canvas.print-share-card");
            const expected = await canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL().split(",")[1]);
            const [download] = await Promise.all([page.waitForEvent("download"), downloadButton.click()]);
            expect(download.suggestedFilename()).toBe("gitstory-open-press.png");
            expect((await readFile((await download.path())!)).toString("base64")).toBe(expected);
            const proof = await canvas.evaluate(node => {
              const c = node as HTMLCanvasElement;
              const style = getComputedStyle(c);
              const pixel = (x: number, y: number) => [...c.getContext("2d")!.getImageData(x * 2, y * 2, 1, 1).data].slice(0, 3);
              const colors = [pixel(507, 84), pixel(524, 93), pixel(515, 90)];
              // Sample a corner crop inside the printed portrait, outside the border and initials fallback.
              const avatar = c.getContext("2d")!.getImageData(552 * 2, 72 * 2, 18 * 2, 18 * 2).data;
              const stock = pixel(32, 19);
              let avatarDots = 0;
              for (let i = 0; i < avatar.length; i += 4) {
                if (stock.some((channel, n) => Math.abs(channel - avatar[i + n]) > 10)) avatarDots++;
              }
              const expected = [style.getPropertyValue("--print-a").trim(), style.getPropertyValue("--print-b").trim()];
              const font = style.getPropertyValue("--font-anybody").split(",")[0].trim().replace(/["']/g, "");
              return { width: c.width, height: c.height, colors, expected, avatarDots,
                loaded: [...document.fonts].some(face => face.family.replace(/["']/g, "") === font && face.status === "loaded"),
              };
            });
            const hex = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
            expect([proof.width, proof.height]).toEqual([1280, 992]);
            expect(proof.loaded).toBe(true);
            expect(proof.colors.slice(0, 2)).toEqual(proof.expected.map(hex));
            expect(proof.avatarDots).toBeGreaterThan(30);
            expect(proof.colors[2]).not.toEqual(proof.colors[0]);
            expect(proof.colors[2]).not.toEqual(proof.colors[1]);
            await page.getByRole("button", { name: "Share", exact: true }).click();
            const reddit = page.getByRole("menuitem", { name: "Reddit" });
            await expect(reddit).toHaveAttribute("href", /reddit\.com\/submit\?url=/);
            const shared = new URL(new URL((await reddit.getAttribute("href"))!).searchParams.get("url")!);
            expect(shared.searchParams.get("year")).toBe("2025");
            await page.keyboard.press("Escape");
          }
          if (["intro", "stats", "streak", "outro"].includes(slide)) await page.screenshot({ path: info.outputPath(`${slide}.png`) });
          if (index + 1 < ids.length) await page.getByRole("button", { name: "Next Slide" }).click();
        }
      });
    });
  }
}

test("empty stories keep the cloth and skip the spend leaf", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/?sparse=1&slide=community");
  await expectPage(page, "community");
  await expect(page.locator(".story-fabric path")).toHaveCount(365);
  await expect(page.locator(".story-fabric [data-run=true]")).toHaveCount(0);
  await page.getByRole("button", { name: "Next Slide" }).click();
  await expectPage(page, "archetype");
  await page.getByRole("button", { name: "Next Slide" }).click();
  const outro = await expectPage(page, "outro");
  await expect(outro.getByText("12 / THE COLOPHON")).toBeVisible();
});

test("twelve fixed type profiles make measurably different letterforms", async ({ page }, info) => {
  await page.goto("/?slide=stats");
  await expectPage(page, "stats");
  const profiles = Array.from({ length: 12 }, (_, i) => typeProfile({
    productivity: { timeOfDay: "", peakHour: i * 2 }, totalCommits: 20 + i * i * 41,
  }));
  const widths = await page.evaluate(async axes => {
    await document.fonts.ready;
    const specimen = document.createElement("div");
    specimen.style.cssText = "position:absolute;inset:0;z-index:8;background:var(--print-paper);color:var(--print-text);padding:16px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px";
    document.querySelector(".print-story")!.append(specimen);
    return axes.map(({ width, weight }) => {
      const cell = document.createElement("div");
      const glyph = document.createElement("span");
      glyph.style.cssText = `font:58px var(--font-anybody);font-variation-settings:"wdth" ${width},"wght" ${weight}`;
      glyph.textContent = "2,847";
      const label = document.createElement("small");
      label.style.display = "block";
      label.textContent = `${width} / ${weight}`;
      cell.append(glyph, label);
      specimen.append(cell);
      return glyph.getBoundingClientRect().width;
    });
  }, profiles);
  expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(20);
  await page.screenshot({ path: info.outputPath("type-profiles.png") });
});

test("the throttled camera does not animate individual stitches", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium", "CPU throttling uses Chromium DevTools.");
  await page.setViewportSize({ width: 390, height: 693 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/?publicActivity=1");
  await page.getByRole("button", { name: "Pause" }).click();
  const measurement = await page.evaluate(async () => {
    const group = document.querySelector(".story-fabric-camera")!;
    const stitch = group.firstElementChild!;
    const before = getComputedStyle(group).transform;
    const animations: number[] = [];
    const times: number[] = [];
    const sample = new Promise<void>(resolve => {
      const begin = performance.now();
      function frame(time: number) {
        times.push(time);
        animations.push(stitch.getAnimations().length);
        if (time - begin < 560) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    document.querySelector<HTMLButtonElement>("[aria-label='Next Slide']")!.click();
    await sample;
    return { fps: (times.length - 1) * 1000 / (times.at(-1)! - times[0]), worstGap: Math.max(...times.slice(1).map((time, i) => time - times[i])), stitchAnimations: Math.max(...animations), moved: before !== getComputedStyle(group).transform };
  });
  await info.attach("camera-frame-sample", { body: JSON.stringify(measurement), contentType: "application/json" });
  console.log("4× CPU throttle, 390×693:", JSON.stringify(measurement));
  expect(measurement.moved).toBe(true);
  expect(measurement.stitchAnimations).toBe(0);
  expect(measurement.fps).toBeGreaterThanOrEqual(30);
});

test("pause preserves elapsed time and the story advances at ten seconds", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await expectPage(page, "intro");
  await page.clock.runFor(2000);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.fastForward(12_000);
  await expectPage(page, "intro");
  await page.getByRole("button", { name: "Play" }).click();
  await page.clock.runFor(7000);
  await expectPage(page, "intro");
  await page.clock.runFor(2200);
  await expect(page.locator(".print-story")).toHaveAttribute("data-story-slide", "stats");
});

test("the original side tap area advances the story", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 693 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause" }).click();
  const next = page.getByRole("button", { name: "Next Slide" });
  await next.focus();
  await next.press("Space");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expectPage(page, "intro");
  await next.press("Space");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.mouse.click(350, 340);
  await expectPage(page, "stats");
  await page.mouse.click(40, 340);
  await expectPage(page, "intro");
});

test("the share card remains downloadable if a web font fails", async ({ page }) => {
  await page.route(/\.woff2$/, route => route.abort());
  await page.goto("/?slide=outro");
  await expectPage(page, "outro");
  const button = page.getByRole("button", { name: "Download Snapshot" });
  await expect(button).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect((await readFile((await download.path())!)).byteLength).toBeGreaterThan(10_000);
});

test("wide million-scale stars stay clear of the Community ledger", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/?wide=1&slide=community");
  const content = await expectPage(page, "community");
  await page.evaluate(() => document.fonts.ready);
  await expect(content.locator(".print-impression-face")).toHaveText("1,203,754");
  const bounds = await content.evaluate(el => {
    const face = el.querySelector(".print-impression-face")!;
    const ledger = el.querySelector(".print-ledger")!;
    const ink = document.createRange();
    ink.selectNodeContents(face);
    return { headlineRight: ink.getBoundingClientRect().right, ledgerLeft: ledger.getBoundingClientRect().left };
  });
  expect(bounds.headlineRight + 2).toBeLessThanOrEqual(bounds.ledgerLeft);
});
