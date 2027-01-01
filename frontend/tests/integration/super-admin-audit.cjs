// Complete local CRUD audit. Existing homepage content is restored and test records removed.
// First create/copy the private fixture with prisma/crud-audit-fixture.cjs (see README).
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const base = "http://localhost:4001",
  api = base + "/api/v1";
const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
  } catch (error) {
    results.push({ name, passed: false, error: error.message.slice(0, 500) });
    console.log("FAIL " + name + ": " + error.message.split("\n")[0]);
  }
}
const status = (response, expected) =>
  assert.equal(
    response.status,
    expected,
    "Expected HTTP " + expected + ", received " + response.status,
  );
const card = (title) => ({
  id: randomUUID(),
  title,
  description: "Audit description",
  image: "",
  button: "",
  href: "",
});
async function main() {
  const fixtures = JSON.parse(
    fs.readFileSync(
      path.join(os.tmpdir(), "s3olabs-crud-audit-fixture.json"),
      "utf8",
    ),
  );
  const credentials = fs.readFileSync("admin-credentials.local.txt", "utf8");
  const login = await fetch(api + "/auth/login", {
    method: "POST",
    headers: { Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: credentials.match(/Email: (.+)/)[1].trim(),
      password: credentials.match(/Password: (.+)/)[1].trim(),
    }),
  });
  status(login, 201);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const me = await (
    await fetch(api + "/auth/me", { headers: { cookie } })
  ).json();
  const headers = { cookie, Origin: base, "x-csrf-token": me.csrfToken };
  const request = (route, method = "GET", body, extra = {}) =>
    fetch(api + route, {
      method,
      headers: {
        ...headers,
        ...(body !== undefined && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...extra,
      },
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  const original = (await (await request("/admin/content")).json()).seo;
  const recordIds = { projects: new Set(), blog: new Set() },
    assets = new Set();
  const baseline = {
    sections: original.sections.length,
    cards: original.sections.reduce((n, s) => n + s.cards.length, 0),
  };
  for (const module of ["projects", "blog"])
    baseline[module] = (
      await (await request("/admin/collections/" + module)).json()
    ).total;
  baseline.media = (await (await request("/admin/media")).json()).total;
  const run = "audit-" + Date.now();
  const save = (content) => request("/admin/content", "PUT", content);
  const readHome = async () =>
    await (await fetch(api + "/content/home")).json();
  const readHtml = async () => await (await fetch(base)).text();
  async function upload(format = "png", buffer) {
    const body = new FormData();
    body.append(
      "file",
      new Blob([buffer || Buffer.from(fixtures.images[format], "base64")], {
        type: "image/" + format,
      }),
      "audit." + format,
    );
    const response = await request("/admin/media", "POST", body);
    if (response.ok) {
      const item = await response.clone().json();
      assets.add(item.id);
    }
    return response;
  }
  async function create(module, body) {
    const response = await request(
      "/admin/collections/" + module,
      "POST",
      body,
    );
    if (response.ok) recordIds[module].add((await response.clone().json()).id);
    return response;
  }
  async function rejectHome(name, mutate) {
    await check("Validation/" + name, async () => {
      const body = structuredClone(original);
      mutate(body);
      const response = await save(body);
      if (response.ok) status(await save(original), 200);
      status(response, 400);
    });
  }
  let testImage;
  try {
    const protectedOperations = [
      ["/admin/content", "GET"],
      ["/admin/content", "PUT"],
      ["/admin/activity", "GET"],
      ["/admin/collections/projects", "GET"],
      ["/admin/collections/projects", "POST"],
      ["/admin/collections/projects/missing", "PUT"],
      ["/admin/collections/projects/missing", "DELETE"],
      ["/admin/collections/blog", "GET"],
      ["/admin/collections/blog", "POST"],
      ["/admin/collections/blog/missing", "PUT"],
      ["/admin/collections/blog/missing", "DELETE"],
      ["/admin/media", "GET"],
      ["/admin/media", "POST"],
      ["/admin/media/missing", "DELETE"],
    ];
    for (const [route, method] of protectedOperations) {
      await check("Permissions/anonymous " + method + " " + route, async () =>
        status(await request(route, method, undefined, { cookie: "" }), 401),
      );
      await check("Permissions/non-admin " + method + " " + route, async () =>
        status(
          await request(route, method, undefined, {
            cookie: fixtures.sessions.regular.cookie,
            "x-csrf-token": fixtures.sessions.regular.csrf,
          }),
          403,
        ),
      );
    }
    for (const state of ["expired", "revoked", "suspended"])
      await check("Permissions/" + state + " session", async () =>
        status(
          await request("/admin/content", "GET", undefined, {
            cookie: fixtures.sessions[state].cookie,
          }),
          401,
        ),
      );
    for (const route of [
      "/admin/content",
      "/admin/collections/projects",
      "/admin/collections/blog",
      "/admin/media",
    ]) {
      const method = route === "/admin/content" ? "PUT" : "POST";
      await check("Permissions/CSRF " + route, async () =>
        status(
          await request(route, method, undefined, { "x-csrf-token": "" }),
          403,
        ),
      );
      await check("Permissions/origin " + route, async () =>
        status(
          await request(route, method, undefined, {
            Origin: "https://untrusted.example",
          }),
          403,
        ),
      );
    }
    for (const format of ["png", "jpeg", "webp"])
      await check("Uploads/create " + format, async () => {
        const response = await upload(format);
        status(response, 201);
        testImage = await response.json();
      });
    assert.ok(testImage, "A valid test upload is required");
    await check("Uploads/read file", async () => {
      const response = await fetch(base + testImage.url);
      status(response, 200);
      assert.match(response.headers.get("content-type"), /image\/webp/);
      assert.equal(
        Buffer.from(await response.arrayBuffer())
          .subarray(0, 4)
          .toString(),
        "RIFF",
      );
    });
    await check("Uploads/list", async () => {
      const data = await (await request("/admin/media")).json();
      assert.equal(data.total, baseline.media + 3);
      assert.ok(data.items.some((item) => item.id === testImage.id));
    });
    await check("Uploads/missing file", async () =>
      status(await request("/admin/media", "POST", new FormData()), 400),
    );
    await check("Uploads/fake image", async () =>
      status(await upload("png", Buffer.from("not an image")), 400),
    );
    await check("Uploads/5 MB limit", async () =>
      status(await upload("png", Buffer.alloc(5 * 1024 * 1024 + 1)), 413),
    );
    await check("Uploads/SVG rejected", async () => {
      const body = new FormData();
      body.append(
        "file",
        new Blob(["<svg/>"], { type: "image/svg+xml" }),
        "bad.svg",
      );
      status(await request("/admin/media", "POST", body), 400);
    });
    await check("Uploads/missing media read", async () =>
      status(await fetch(api + "/media/" + randomUUID()), 404),
    );
    await check("Uploads/missing media delete", async () =>
      status(await request("/admin/media/" + randomUUID(), "DELETE"), 404),
    );

    const modules = [
      ["hero", "hero"],
      ["about", "text"],
      ["services", "cards"],
      ["tech-stack", "cards"],
      ["testimonials", "testimonials"],
      ["contact", "cta"],
    ];
    for (const [module, type] of modules) {
      const section = {
        ...card(run + " " + module),
        type,
        module,
        visible: true,
        cards: [],
      };
      const working = structuredClone(original);
      working.sections.push(section);
      await check(module + "/create section", async () =>
        status(await save(working), 200),
      );
      await check(module + "/read section", async () =>
        assert.equal(
          (await readHome()).sections.find((s) => s.id === section.id).title,
          section.title,
        ),
      );
      const item = {
        ...card(run + " " + module + " card"),
        image: testImage.url,
        ...(type === "testimonials"
          ? {
              role: "Reviewer",
              company: "Audit demo",
              rating: 4,
              isSample: true,
            }
          : { button: "View sample", href: "#contact" }),
      };
      section.cards.push(item);
      await check(module + "/create card", async () => {
        status(await save(working), 200);
        assert.equal(
          (await readHome()).sections.find((s) => s.id === section.id).cards[0]
            .title,
          item.title,
        );
      });
      section.title += " updated";
      section.description = "Updated section copy";
      section.button = "Audit action";
      section.href = "#contact";
      item.description = "Updated card copy";
      item.title += " updated";
      await check(module + "/update text, CTA and image", async () => {
        status(await save(working), 200);
        assert.deepEqual(
          (await readHome()).sections.find((s) => s.id === section.id),
          section,
        );
        assert.ok((await readHtml()).includes(item.title));
      });
      await check(module + "/protect referenced image", async () =>
        status(await request("/admin/media/" + testImage.id, "DELETE"), 409),
      );
      section.visible = false;
      await check(module + "/hide", async () => {
        status(await save(working), 200);
        assert.ok(!(await readHtml()).includes(section.title));
      });
      section.visible = true;
      await check(module + "/show", async () => {
        status(await save(working), 200);
        assert.ok((await readHtml()).includes(section.title));
      });
      working.sections = [
        section,
        ...working.sections.filter((s) => s.id !== section.id),
      ];
      await check(module + "/reorder section", async () => {
        status(await save(working), 200);
        assert.equal((await readHome()).sections[0].id, section.id);
      });
      if (type === "testimonials") {
        const second = {
          ...card(run + " second quote"),
          rating: 0,
          isSample: true,
        };
        section.cards.push(second);
        section.cards.reverse();
        await check("testimonials/reorder cards", async () => {
          status(await save(working), 200);
          assert.equal((await readHome()).sections[0].cards[0].id, second.id);
        });
      }
      section.cards = [];
      await check(module + "/delete cards", async () => {
        status(await save(working), 200);
        assert.equal((await readHome()).sections[0].cards.length, 0);
        assert.ok(!(await readHtml()).includes(item.title));
      });
      await check(module + "/delete section", async () => {
        status(await save(original), 200);
        assert.ok(
          !(await readHome()).sections.some((s) => s.id === section.id),
        );
      });
    }
    await check("All Sections/change layout", async () => {
      const body = structuredClone(original);
      const extra = {
        ...card(run + " layout"),
        type: "text",
        visible: true,
        cards: [],
      };
      body.sections.push(extra);
      status(await save(body), 200);
      extra.type = "cards";
      status(await save(body), 200);
      assert.equal((await readHome()).sections.at(-1).type, "cards");
      status(await save(original), 200);
    });
    await check("Settings/update brand and footer", async () => {
      const body = {
        ...structuredClone(original),
        brand: "S3O Labs AUDIT",
        footer: "Audit footer text",
      };
      status(await save(body), 200);
      const html = await readHtml();
      assert.ok(html.includes(body.brand) && html.includes(body.footer));
      status(await save(original), 200);
    });
    await rejectHome("footer must be text", (body) => {
      body.footer = { bad: true };
    });
    await rejectHome("required section title", (body) => {
      delete body.sections[0].title;
    });
    await rejectHome("required card ID", (body) => {
      delete body.sections[0].cards[0].id;
    });
    await rejectHome("duplicate section IDs", (body) => {
      body.sections[1].id = body.sections[0].id;
    });
    await rejectHome("duplicate card IDs", (body) => {
      body.sections[0].cards.push(structuredClone(body.sections[0].cards[0]));
    });
    await rejectHome("visibility must be boolean", (body) => {
      body.sections[0].visible = "yes";
    });
    await rejectHome("unsupported layout", (body) => {
      body.sections[0].type = "invalid";
    });
    await rejectHome("unsafe CTA link", (body) => {
      body.sections[0].href = "javascript:alert(1)";
    });
    await rejectHome("unsafe image URL", (body) => {
      body.sections[0].image = "data:text/html,bad";
    });
    await rejectHome("nonexistent uploaded image", (body) => {
      body.sections[0].image = "/api/v1/media/" + randomUUID();
    });
    for (const [field, value] of [
      ["rating", 6],
      ["description", ""],
      ["isSample", "yes"],
    ])
      await rejectHome("testimonial " + field, (body) => {
        body.sections.find((s) => s.type === "testimonials").cards[0][field] =
          value;
      });
    await rejectHome("section count limit", (body) => {
      body.sections = Array.from({ length: 51 }, () => ({
        ...card("Limit"),
        type: "text",
        visible: true,
        cards: [],
      }));
    });
    await rejectHome("card count limit", (body) => {
      body.sections[0].cards = Array.from({ length: 101 }, () => card("Limit"));
    });

    for (const module of ["projects", "blog"]) {
      const isProject = module === "projects";
      const body = {
        slug: run + "-" + module,
        status: "DRAFT",
        category: "Audit category",
        image: testImage.url,
        ...(isProject
          ? {
              name: run + " project",
              overview: "Original overview",
              url: "https://example.com",
              technologies: ["Next.js"],
            }
          : {
              title: run + " article",
              excerpt: "Original excerpt",
              content: "Original article body",
              tags: ["Audit"],
            }),
      };
      let record;
      await check(module + "/create", async () => {
        const response = await create(module, body);
        status(response, 201);
        record = await response.json();
      });
      if (!record) continue;
      await check(module + "/read/search", async () => {
        const data = await (
          await request("/admin/collections/" + module + "?q=" + run)
        ).json();
        assert.ok(data.items.some((item) => item.id === record.id));
      });
      await check(module + "/duplicate slug", async () =>
        status(await create(module, body), 409),
      );
      await check(module + "/draft hidden", async () => {
        status(await fetch(api + "/content/" + module + "/" + body.slug), 404);
        assert.equal(
          (await (await fetch(api + "/content/" + module + "?q=" + run)).json())
            .total,
          0,
        );
      });
      const updated = {
        ...body,
        ...(isProject
          ? {
              name: run + " updated project",
              overview: "Updated overview",
              technologies: ["React", "PostgreSQL"],
            }
          : {
              title: run + " updated article",
              excerpt: "Updated excerpt",
              content: "Updated article body",
              tags: ["React", "Audit"],
            }),
        status: "PUBLISHED",
      };
      await check(module + "/update/publish", async () => {
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "PUT",
            updated,
          ),
          200,
        );
        const response = await fetch(
          api + "/content/" + module + "/" + body.slug,
        );
        status(response, 200);
        assert.equal(
          (await response.json())[isProject ? "name" : "title"],
          updated[isProject ? "name" : "title"],
        );
      });
      await check(module + "/public detail", async () => {
        const response = await fetch(base + "/" + module + "/" + body.slug);
        status(response, 200);
        assert.ok(
          (await response.text()).includes(
            isProject ? "Updated overview" : "Updated article body",
          ),
        );
      });
      await check(module + "/category filters", async () => {
        assert.equal(
          (
            await (
              await fetch(
                api +
                  "/content/" +
                  module +
                  "?q=" +
                  run +
                  "&category=Audit%20category",
              )
            ).json()
          ).total,
          1,
        );
        assert.equal(
          (
            await (
              await fetch(
                api + "/content/" + module + "?q=" + run + "&category=no-match",
              )
            ).json()
          ).total,
          0,
        );
      });
      await check(module + "/in-use image protection", async () =>
        status(await request("/admin/media/" + testImage.id, "DELETE"), 409),
      );
      await check(module + "/replace/remove image", async () => {
        const next = { ...updated, image: "" };
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "PUT",
            next,
          ),
          200,
        );
        assert.equal(
          (
            await (
              await fetch(api + "/content/" + module + "/" + body.slug)
            ).json()
          ).image,
          "",
        );
      });
      await check(module + "/change slug", async () => {
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "PUT",
            { ...updated, slug: body.slug + "-renamed" },
          ),
          200,
        );
        status(await fetch(api + "/content/" + module + "/" + body.slug), 404);
        status(
          await fetch(
            api + "/content/" + module + "/" + body.slug + "-renamed",
          ),
          200,
        );
      });
      await check(module + "/unpublish", async () => {
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "PUT",
            body,
          ),
          200,
        );
        status(await fetch(api + "/content/" + module + "/" + body.slug), 404);
      });
      await check(module + "/invalid status type", async () => {
        const response = await create(module, {
          ...body,
          slug: body.slug + "-invalid",
          status: ["PUBLISHED"],
        });
        status(response, 400);
      });
      await check(module + "/missing uploaded image", async () => {
        const response = await create(module, {
          ...body,
          slug: body.slug + "-image",
          image: "/api/v1/media/" + randomUUID(),
        });
        status(response, 400);
      });
      await check(module + "/delete", async () => {
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "DELETE",
          ),
          200,
        );
        recordIds[module].delete(record.id);
        const data = await (
          await request("/admin/collections/" + module + "?q=" + run)
        ).json();
        assert.ok(!data.items.some((item) => item.id === record.id));
      });
      await check(module + "/delete missing record", async () =>
        status(
          await request(
            "/admin/collections/" + module + "/" + record.id,
            "DELETE",
          ),
          404,
        ),
      );
      await check(module + "/update missing record", async () =>
        status(
          await request(
            "/admin/collections/" + module + "/" + randomUUID(),
            "PUT",
            body,
          ),
          404,
        ),
      );
      await check(module + "/search pagination", async () => {
        for (let i = 0; i < 13; i++)
          status(
            await create(module, {
              ...body,
              slug: run + "-page-" + module + "-" + i,
              ...(isProject
                ? { name: run + " pagination " + i }
                : { title: run + " pagination " + i }),
            }),
            201,
          );
        const first = await (
          await request(
            "/admin/collections/" +
              module +
              "?q=" +
              run +
              "%20pagination&page=1",
          )
        ).json();
        const second = await (
          await request(
            "/admin/collections/" +
              module +
              "?q=" +
              run +
              "%20pagination&page=2",
          )
        ).json();
        assert.equal(first.total, 13);
        assert.equal(first.items.length, 12);
        assert.equal(second.items.length, 1);
        assert.ok(!first.items.some((item) => item.id === second.items[0].id));
      });
      await check(module + "/reject malformed search", async () =>
        status(await request("/admin/collections/" + module + "?q[]=bad"), 400),
      );
      await check(module + "/reject malformed public category", async () =>
        status(
          await fetch(api + "/content/" + module + "?category[]=bad"),
          400,
        ),
      );
      await check(module + "/reject malformed page", async () =>
        status(
          await request("/admin/collections/" + module + "?page[]=2"),
          400,
        ),
      );
      await check(module + "/reject fractional public page", async () =>
        status(await fetch(api + "/content/" + module + "?page=1.5"), 400),
      );
    }
    await check("Uploads/pagination", async () => {
      while ((await (await request("/admin/media")).json()).total < 25)
        status(await upload(), 201);
      const first = await (await request("/admin/media?page=1")).json();
      const second = await (await request("/admin/media?page=2")).json();
      assert.equal(first.items.length, 24);
      assert.ok(second.items.length > 0);
      assert.ok(
        !first.items.some((item) =>
          second.items.some((other) => other.id === item.id),
        ),
      );
    });
    await check("Uploads/reject malformed page", async () =>
      status(await request("/admin/media?page[]=2"), 400),
    );
    await check(
      "Uploads/new image visible when uploading on page 2",
      async () => {
        const { chromium } = require(
          process.env.PLAYWRIGHT_CORE_PATH ||
            path.join(
              os.tmpdir(),
              "s3olabs-browser-qa/node_modules/playwright-core",
            ),
        );
        const browser = await chromium.launch({
          channel: process.env.BROWSER_CHANNEL || "msedge",
          headless: true,
        });
        try {
          const context = await browser.newContext({
            viewport: { width: 1440, height: 1000 },
          });
          await context.addCookies([
            {
              name: "s3olabs_session",
              value: cookie.slice("s3olabs_session=".length),
              url: base,
            },
          ]);
          const page = await context.newPage();
          await page.goto(base + "/admin/media");
          const nextPage = page.waitForResponse((r) =>
            r.url().endsWith("/admin/media?page=2"),
          );
          await page
            .getByRole("button", { name: "Go to page 2", exact: true })
            .click();
          await nextPage;
          const pending = page.waitForResponse(
            (r) =>
              r.url().endsWith("/admin/media") &&
              r.request().method() === "POST",
          );
          await page
            .locator("input[type=file]")
            .setInputFiles({
              name: "pagination-check.png",
              mimeType: "image/png",
              buffer: Buffer.from(fixtures.images.png, "base64"),
            });
          const response = await pending;
          assert.equal(response.status(), 201);
          const image = await response.json();
          assets.add(image.id);
          await page
            .locator('.cms-media-item img[src$="' + image.id + '"]')
            .waitFor({ timeout: 4000 });
        } finally {
          await browser.close();
        }
      },
    );
    await check("Activity/read recent events", async () => {
      const events = await (await request("/admin/activity")).json();
      assert.ok(events.length <= 20 && events.length > 0);
      assert.ok(events.some((event) => event.action === "MEDIA_UPLOADED"));
    });
    await check("Activity/no delete operation", async () =>
      status(await request("/admin/activity", "DELETE"), 404),
    );
    await check("Unknown collection", async () =>
      status(await request("/admin/collections/unknown"), 404),
    );
  } finally {
    status(await save(original), 200);
    for (const module of ["projects", "blog"])
      for (const id of recordIds[module]) {
        const response = await request(
          "/admin/collections/" + module + "/" + id,
          "DELETE",
        );
        if (![200, 404].includes(response.status))
          throw Error("Failed to remove audit " + module + " record");
      }
    for (const id of assets) {
      const response = await request("/admin/media/" + id, "DELETE");
      if (![200, 404].includes(response.status))
        throw Error("Failed to remove audit media");
    }
    await check("Cleanup/homepage restored", async () =>
      assert.deepEqual(await readHome(), original),
    );
    for (const module of ["projects", "blog"])
      await check("Cleanup/" + module + " count restored", async () =>
        assert.equal(
          (await (await request("/admin/collections/" + module)).json()).total,
          baseline[module],
        ),
      );
    await check("Cleanup/media count restored", async () =>
      assert.equal(
        (await (await request("/admin/media")).json()).total,
        baseline.media,
      ),
    );
    await check("Session/logout", async () =>
      status(await request("/auth/logout", "POST"), 201),
    );
    await check("Session/revoked after logout", async () =>
      status(await request("/admin/content"), 401),
    );
  }
  const report = {
    at: new Date().toISOString(),
    baseline,
    total: results.length,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed),
    results,
  };
  fs.writeFileSync(
    path.join(os.tmpdir(), "s3olabs-crud-audit-results.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        baseline,
        total: report.total,
        passed: report.passed,
        failed: report.failed.map((r) => r.name),
      },
      null,
      2,
    ),
  );
  if (report.failed.length) process.exitCode = 1;
}
main().catch((error) => {
  console.error(error.stack);
  process.exitCode = 1;
});
