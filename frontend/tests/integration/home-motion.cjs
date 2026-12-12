// Read-only browser checks: no authentication or database writes.
const assert = require("node:assert/strict");
const path = require("node:path");
const os = require("node:os");
const { chromium } = require(
  process.env.PLAYWRIGHT_CORE_PATH ||
    path.join(os.tmpdir(), "s3olabs-browser-qa/node_modules/playwright-core"),
);
const base = process.env.MOTION_TEST_URL || "http://localhost:4001";
async function main() {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: "networkidle" });
    await page.locator('.home-motion[data-motion="running"]').waitFor();
    assert.ok(
      await page.locator("#services .motion-pending").count(),
      "Cards below fold should be prepared for entry",
    );
    await page.evaluate(() => {
      const section = document.querySelector("#services");
      window.scrollTo({ top: section.offsetTop - 150, behavior: "instant" });
    });
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#services [data-reveal]")].every(
        (node) => node.dataset.revealed === "true",
      ),
    );
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#services [data-reveal]")].every(
        (node) =>
          getComputedStyle(node).opacity === "1" &&
          !node
            .getAnimations()
            .some((animation) => animation.playState === "running"),
      ),
    );
    const card = page.locator("#services [data-tilt]").first();
    const bounds = await card.boundingBox();
    await page.mouse.move(
      bounds.x + bounds.width * 0.8,
      bounds.y + bounds.height * 0.3,
    );
    await page.waitForFunction(
      () =>
        document
          .querySelector("#services [data-tilt]")
          .style.getPropertyValue("--tilt-y") !== "",
    );
    assert.notEqual(
      await card.evaluate((node) => getComputedStyle(node).transform),
      "none",
    );
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-scroll-services.png"),
    });
    await page.mouse.move(10, 90);
    await page.waitForFunction(
      () =>
        !document
          .querySelector("#services [data-tilt]")
          .hasAttribute("data-hovered"),
    );
    await page.evaluate(() =>
      window.scrollTo({
        top: document.querySelector("#about").offsetTop - 100,
        behavior: "instant",
      }),
    );
    await page.waitForFunction(
      () => document.querySelector(".layer-scene").dataset.onscreen === "true",
    );
    assert.equal(
      await page
        .locator(".layer-stack")
        .evaluate((node) => getComputedStyle(node).animationPlayState),
      "running",
    );
    await page.waitForFunction(() =>
      [...document.querySelectorAll("#about [data-reveal]")].every(
        (node) =>
          getComputedStyle(node).opacity === "1" &&
          !node
            .getAnimations()
            .some((animation) => animation.playState === "running"),
      ),
    );
    await page.screenshot({
      path: path.join(os.tmpdir(), "s3olabs-scroll-about.png"),
    });
    await page
      .getByRole("button", { name: "Pause animations", exact: true })
      .click();
    await page.locator('.home-motion[data-motion="paused"]').waitFor();
    assert.equal(await page.locator(".motion-pending").count(), 0);
    assert.equal(
      await page
        .locator(".layer-stack")
        .evaluate((node) => getComputedStyle(node).animationPlayState),
      "paused",
    );
    await page.reload();
    await page
      .getByRole("button", { name: "Play animations", exact: true })
      .waitFor();
    assert.equal(await page.locator(".motion-pending").count(), 0);
    await page
      .getByRole("button", { name: "Play animations", exact: true })
      .click();
    await page.goto(base + "/#services", { waitUntil: "networkidle" });
    await page.waitForFunction(
      () =>
        document.querySelector("#services").getBoundingClientRect().top >= 77 &&
        document.querySelector("#services").getBoundingClientRect().top < 180,
    );
    assert.equal(await page.locator("#services .motion-pending").count(), 0);
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    await page.waitForFunction(() => {
      const transform = getComputedStyle(
        document.querySelector(".home-scroll-progress > span"),
      ).transform;
      return new DOMMatrixReadOnly(transform).a > 0.98;
    });
    assert.equal(
      await page
        .locator(".layer-stack")
        .evaluate((node) => getComputedStyle(node).animationPlayState),
      "paused",
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await context.close();
    console.log(
      "PASS: scroll reveals, 3D tilt/reset, ambient visibility, pause persistence, deep-link visibility and scroll progress.",
    );

    for (const reducedMotion of ["no-preference", "reduce"]) {
      const mobile = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        reducedMotion,
      });
      const screen = await mobile.newPage();
      screen.on("pageerror", (error) => errors.push(error.message));
      await screen.goto(base + "/#services", { waitUntil: "networkidle" });
      await screen.locator("#services").scrollIntoViewIfNeeded();
      assert.ok(
        await screen.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Mobile overflow",
      );
      const mobileCard = screen.locator("#services [data-tilt]").first();
      await mobileCard.tap();
      assert.equal(await mobileCard.getAttribute("data-hovered"), null);
      if (reducedMotion === "reduce") {
        assert.equal(await screen.locator(".motion-pending").count(), 0);
        assert.equal(
          await screen
            .getByRole("button", { name: "Pause animations" })
            .count(),
          0,
        );
        assert.equal(
          await screen
            .locator(".layer-stack")
            .evaluate((node) => getComputedStyle(node).animationName),
          "none",
        );
        assert.equal(
          await screen.evaluate(
            () => getComputedStyle(document.documentElement).scrollBehavior,
          ),
          "auto",
        );
      }
      await screen.screenshot({
        path: path.join(
          os.tmpdir(),
          "s3olabs-scroll-mobile-" + reducedMotion + ".png",
        ),
      });
      await mobile.close();
    }
    const staticContext = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const staticPage = await staticContext.newPage();
    await staticPage.goto(base + "/#services");
    assert.equal(await staticPage.locator(".motion-pending").count(), 0);
    assert.ok(await staticPage.locator("#services h2").isVisible());
    assert.ok(await staticPage.locator("#contact h2").isVisible());
    assert.equal(
      await staticPage
        .locator("#services h2")
        .evaluate((node) => getComputedStyle(node).opacity),
      "1",
    );
    await staticContext.close();
    assert.deepEqual(errors, []);
    console.log(
      "PASS: mobile touch behaviour, reduced motion, no-JavaScript content and no browser errors.",
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error.stack);
  process.exitCode = 1;
});
