// Read-only checks for the continuous testimonial row.
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE_PATH ||
    path.join(os.tmpdir(), "s3olabs-browser-qa/node_modules/playwright-core"),
);
const base = process.env.MOTION_TEST_URL || "http://localhost:3000";
async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/#testimonials", { waitUntil: "networkidle" });
    const row = page.locator(".testimonials-marquee");
    const track = page.locator(".testimonials-track");
    await row.scrollIntoViewIfNeeded();
    await page.mouse.move(5, 80);
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".testimonials-track"))
          .animationPlayState === "running",
    );
    const x = () =>
      track.evaluate(
        (node) => new DOMMatrixReadOnly(getComputedStyle(node).transform).m41,
      );
    const before = await x();
    await page.waitForTimeout(350);
    assert.ok(
      (await x()) < before - 3,
      "Testimonials must move from right to left",
    );
    const original = await row
      .locator("[data-marquee-original] .testimonial-name")
      .allTextContents();
    assert.deepEqual(
      await row
        .locator("[data-marquee-copy] .testimonial-name")
        .allTextContents(),
      original,
    );
    assert.equal(
      await row.locator("[data-marquee-copy]").getAttribute("aria-hidden"),
      "true",
    );
    assert.equal(
      await row.locator("[data-marquee-copy] a:not([tabindex='-1'])").count(),
      0,
    );
    const seam = await track.evaluate((node) => {
      const animation = node.getAnimations()[0];
      const duration = Number(animation.effect.getTiming().duration);
      animation.currentTime = duration - 1;
      const end = node
        .querySelector("[data-marquee-copy] .testimonial-card")
        .getBoundingClientRect().left;
      animation.currentTime = duration + 1;
      const start = node
        .querySelector("[data-marquee-original] .testimonial-card")
        .getBoundingClientRect().left;
      return Math.abs(end - start);
    });
    assert.ok(seam < 1, "Seam must line up without a jump");
    await row.hover();
    const hovered = await x();
    await page.waitForTimeout(300);
    assert.ok(Math.abs((await x()) - hovered) < 1, "Hover must pause the row");
    await page.mouse.move(5, 80);
    await page
      .getByRole("button", { name: "Pause animations", exact: true })
      .click();
    const paused = await x();
    await page.waitForTimeout(300);
    assert.ok(
      Math.abs((await x()) - paused) < 1,
      "Site motion control must pause the row",
    );
    await page
      .getByRole("button", { name: "Play animations", exact: true })
      .click();
    await row.focus();
    assert.equal(await row.getAttribute("data-automatic"), "false");
    assert.equal(await row.locator("[data-marquee-copy]").count(), 0);
    await page
      .getByRole("link", { name: "Contact us", exact: true })
      .first()
      .focus();
    await row.scrollIntoViewIfNeeded();
    await page.mouse.move(5, 80);
    await page.waitForFunction(
      () =>
        document.querySelector(".testimonials-marquee").dataset.automatic ===
        "true",
    );
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-testimonial-marquee-desktop.png"),
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForFunction(
      () =>
        document.querySelector(".testimonials-marquee").dataset.onscreen ===
        "false",
    );
    assert.equal(
      await track.evaluate((node) => getComputedStyle(node).animationPlayState),
      "paused",
    );
    await context.close();
    console.log(
      "PASS: right-to-left autoplay, seamless loop, hover/focus/site pause, offscreen pause and accessible mirror.",
    );
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const mobile = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion,
      });
      const view = await mobile.newPage();
      view.on("pageerror", (e) => errors.push(e.message));
      await view.goto(base + "/#testimonials", { waitUntil: "networkidle" });
      const viewport = view.locator(".testimonials-marquee");
      await viewport.scrollIntoViewIfNeeded();
      if (reducedMotion === "no-preference") {
        await view.waitForFunction(
          () =>
            getComputedStyle(document.querySelector(".testimonials-track"))
              .animationPlayState === "running",
        );
        await viewport.tap();
        assert.equal(await viewport.getAttribute("data-automatic"), "false");
      } else {
        assert.equal(await viewport.locator("[data-marquee-copy]").count(), 0);
        assert.equal(
          await view
            .locator(".testimonials-track")
            .evaluate((node) => getComputedStyle(node).animationName),
          "none",
        );
      }
      await viewport.evaluate((node) => {
        node.scrollLeft = 250;
      });
      assert.ok(
        await viewport.evaluate((node) => node.scrollLeft > 0),
        "Manual browsing must remain available",
      );
      assert.ok(
        await view.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Mobile page overflow",
      );
      await view.screenshot({
        path: path.join(
          os.tmpdir(),
          "s3olabs-testimonial-marquee-mobile-" + reducedMotion + ".png",
        ),
      });
      await mobile.close();
    }
    const noJs = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const staticPage = await noJs.newPage();
    await staticPage.goto(base + "/#testimonials");
    assert.equal(await staticPage.locator("[data-marquee-copy]").count(), 0);
    assert.ok(
      (await staticPage
        .locator("[data-marquee-original] .testimonial-card")
        .count()) >= 2,
    );
    await noJs.close();
    assert.deepEqual(errors, []);
    console.log(
      "PASS: touch browsing, reduced motion, no-JavaScript content and no browser errors.",
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error.stack);
  process.exitCode = 1;
});
