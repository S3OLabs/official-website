// Browser checks for the animated hero. No account or content changes required.
const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE_PATH ||
    path.join(os.tmpdir(), "s3olabs-browser-qa/node_modules/playwright-core"),
);
const base = process.env.HERO_TEST_URL || "http://localhost:3000";
async function main() {
  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  const errors = [];
  const trackDraws = () => {
    window.__heroDraws = 0;
    for (const method of ["drawElements", "drawArrays"]) {
      const original = WebGL2RenderingContext.prototype[method];
      WebGL2RenderingContext.prototype[method] = function (...args) {
        window.__heroDraws++;
        return original.apply(this, args);
      };
    }
  };
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    await context.addInitScript(trackDraws);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        !msg.location().url.endsWith("/favicon.ico")
      )
        errors.push(msg.text() + " " + msg.location().url);
    });
    await page.goto(base, { waitUntil: "networkidle" });
    await page
      .locator('.hero-sculpture-webgl[data-ready="true"]')
      .waitFor({ timeout: 60000 });
    const canvas = page.locator(".hero-sculpture-webgl canvas");
    const initial = await canvas.screenshot();
    await page.waitForTimeout(850);
    const animated = await canvas.screenshot();
    assert.ok(!initial.equals(animated), "3D sculpture should animate");
    const scene = page.locator(".innovation-scene");
    const bounds = await scene.boundingBox();
    const dragStart = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.42 };
    await page.mouse.move(dragStart.x, dragStart.y);
    await page.mouse.down();
    assert.equal(await scene.getAttribute("data-dragging"), "true", "Sculpture can be grabbed");
    await page.mouse.move(dragStart.x + 100, dragStart.y - 40, { steps: 12 });
    await page.waitForTimeout(400);
    assert.ok(
      await scene.evaluate((e) => Number(e.style.getPropertyValue("--scene-pointer-x")) > 0.05),
      "Pointer drives card depth",
    );
    await page.mouse.up();
    assert.equal(await scene.getAttribute("data-dragging"), null, "Drag releases cleanly");
    const card = await page.locator(".solutions-card").boundingBox();
    await page.mouse.move(card.x + 30, card.y + 30);
    await page.mouse.down();
    assert.equal(await scene.getAttribute("data-dragging"), null, "Cards do not capture sculpture dragging");
    await page.mouse.up();
    await page.getByRole("button", { name: "Pause animations" }).click();
    await page.waitForFunction(
      () =>
        document.querySelector(".innovation-hero").dataset.motion === "paused",
    );
    await page.mouse.move(20, 20);
    await page.waitForTimeout(350);
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-hero-enhanced-desktop.png"),
      fullPage: false,
    });
    const paused = await page.evaluate(() => window.__heroDraws);
    await page.waitForTimeout(400);
    assert.equal(
      await page.evaluate(() => window.__heroDraws),
      paused,
      "Paused renderer must stop drawing",
    );
    assert.equal(
      await page
        .locator(".innovation-glass")
        .first()
        .evaluate((e) => getComputedStyle(e).animationPlayState),
      "paused",
    );
    assert.equal(
      await page.locator(".innovation-glass").first().evaluate((e) => getComputedStyle(e, "::after").animationPlayState),
      "paused",
      "Card shimmer obeys the motion control",
    );
    await page.mouse.move(dragStart.x, dragStart.y);
    await page.mouse.down();
    assert.equal(await scene.getAttribute("data-dragging"), null, "Paused sculpture stays still during a drag");
    await page.mouse.up();
    await page.mouse.move(20, 20);
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-hero-enhanced-desktop.png"),
      fullPage: false,
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Desktop overflow",
    );
    await page.getByRole("button", { name: "Play animations" }).click();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(
      () =>
        document.querySelector(".innovation-hero").dataset.motion === "paused",
    );
    await page.evaluate(() => scrollTo(0, 0));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".innovation-scene").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Pause animations" }).click();
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-hero-enhanced-mobile.png"),
      fullPage: true,
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Mobile overflow",
    );
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(base + "/projects");
    await page.goBack();
    await page.locator('.hero-sculpture-webgl[data-ready="true"]').waitFor();
    assert.equal(await page.locator(".hero-sculpture-webgl canvas").count(), 1);
    await context.close();

    const reduced = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await reduced.addInitScript(trackDraws);
    const still = await reduced.newPage();
    still.on("pageerror", (e) => errors.push(e.message));
    await still.goto(base, { waitUntil: "networkidle" });
    await still.locator('.hero-sculpture-webgl[data-ready="true"]').waitFor();
    assert.ok(
      await still
        .locator("canvas")
        .evaluate((c) => c.width / c.clientWidth <= 1.36),
      "Mobile pixel density is capped",
    );
    assert.equal(
      await still.getByRole("button", { name: "Pause animations" }).count(),
      0,
    );
    const fixed = await still.evaluate(() => window.__heroDraws);
    await still.waitForTimeout(350);
    assert.equal(
      await still.evaluate(() => window.__heroDraws),
      fixed,
      "Reduced motion must stay still",
    );
    assert.equal(
      await still
        .locator(".innovation-glass")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName),
      "none",
    );
    await reduced.close();

    const fallback = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === "webgl2" ? null : original.call(this, type, ...args);
      };
    });
    const simple = await fallback.newPage();
    simple.on("pageerror", (e) => errors.push(e.message));
    await simple.goto(base, { waitUntil: "networkidle" });
    await simple.locator(".sculpture-fallback").waitFor({ state: "visible" });
    assert.equal(
      await simple.locator('.hero-sculpture-webgl[data-ready="true"]').count(),
      0,
    );
    await simple.getByRole("button", { name: "Pause animations" }).click();
    await simple.waitForFunction(
      () =>
        document.querySelector(".innovation-hero").dataset.motion === "paused",
    );
    assert.equal(
      await simple
        .locator(".sculpture-spin")
        .evaluate((e) => getComputedStyle(e).animationPlayState),
      "paused",
    );
    assert.ok(
      await simple.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Fallback mobile overflow",
    );
    await fallback.close();
    assert.deepEqual(errors, [], "Browser runtime errors");
    console.log(
      "PASS: real WebGL render and animation, drag capture/release, card pointer depth, pause/resume, offscreen pause, desktop/mobile sizing, remount cleanup, reduced motion and no-WebGL fallback.",
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error.stack);
  process.exitCode = 1;
});
