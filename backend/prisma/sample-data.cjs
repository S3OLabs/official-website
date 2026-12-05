// Add demo content without replacing existing records, credentials or homepage edits.
// Docker: docker compose exec -T backend node prisma/sample-data.cjs
const { PrismaClient } = require("@prisma/client");
const sharp = require("sharp");
const { mkdir, writeFile } = require("node:fs/promises");
const { join } = require("node:path");
const db = new PrismaClient();
const folder = process.env.UPLOAD_DIR || "/app/uploads";
const card = (id, title, description, extra = {}) => ({
  id,
  title,
  description,
  image: "",
  button: "",
  href: "",
  ...extra,
});
const section = (id, type, title, description, cards) => ({
  ...card(id, title, description),
  module: id,
  type,
  visible: true,
  cards,
});

function cover(index) {
  const colors = [
    ["#aa65f5", "#231036", "#b893ef"],
    ["#4acfb5", "#0c292a", "#9de7d9"],
    ["#e4ab6d", "#2f1c24", "#f2d4b3"],
  ][index];
  const [accent, dark, soft] = colors;
  const bars = [92, 145, 116, 205, 180, 245, 215, 285]
    .map(
      (height, i) =>
        '<rect x="' +
        (390 + i * 53) +
        '" y="' +
        (550 - height) +
        '" width="26" height="' +
        height +
        '" rx="8" fill="' +
        accent +
        '" opacity="' +
        (0.45 + i * 0.065) +
        '"/>',
    )
    .join("");
  const rows = [0, 1, 2, 3]
    .map(
      (i) =>
        '<rect x="370" y="' +
        (334 + i * 60) +
        '" width="450" height="42" rx="9" fill="#ffffff06"/><circle cx="393" cy="' +
        (355 + i * 60) +
        '" r="10" fill="' +
        accent +
        '" opacity=".4"/><rect x="420" y="' +
        (350 + i * 60) +
        '" width="' +
        (100 + i * 20) +
        '" height="8" rx="4" fill="' +
        soft +
        '" opacity=".5"/><rect x="704" y="' +
        (346 + i * 60) +
        '" width="85" height="18" rx="9" fill="' +
        accent +
        '" opacity=".22"/>',
    )
    .join("");
  const content = index === 1 ? rows : bars;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><radialGradient id="glow"><stop stop-color="' +
    accent +
    '" stop-opacity=".55"/><stop offset="1" stop-color="' +
    dark +
    '"/></radialGradient><linearGradient id="panel" x2="1" y2="1"><stop stop-color="#35263d"/><stop offset="1" stop-color="#100d19"/></linearGradient><filter id="shadow"><feDropShadow dx="0" dy="20" stdDeviation="24" flood-opacity=".4"/></filter></defs><rect width="1200" height="800" fill="' +
    dark +
    '"/><ellipse cx="640" cy="330" rx="700" ry="560" fill="url(#glow)"/><circle cx="1100" cy="710" r="190" fill="none" stroke="' +
    accent +
    '" stroke-opacity=".18"/><circle cx="90" cy="50" r="170" fill="none" stroke="' +
    soft +
    '" stroke-opacity=".14"/><g transform="translate(0 8)" filter="url(#shadow)"><rect x="125" y="115" width="950" height="570" rx="24" fill="#140f1e" stroke="' +
    soft +
    '" stroke-opacity=".25"/><path d="M149 115h902q24 0 24 24v28H125v-28q0-24 24-24" fill="#ffffff05"/><circle cx="155" cy="141" r="5" fill="#ffffff40"/><circle cx="174" cy="141" r="5" fill="#ffffff25"/><circle cx="193" cy="141" r="5" fill="#ffffff18"/><rect x="480" y="131" width="220" height="18" rx="9" fill="#ffffff07"/><rect x="147" y="190" width="165" height="469" rx="14" fill="#ffffff04"/><rect x="170" y="215" width="26" height="26" rx="8" fill="' +
    accent +
    '"/><rect x="206" y="221" width="76" height="7" rx="3" fill="' +
    soft +
    '"/><rect x="169" y="275" width="121" height="32" rx="7" fill="' +
    accent +
    '" opacity=".3"/>' +
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          '<rect x="179" y="' +
          (331 + i * 40) +
          '" width="' +
          (80 - i * 6) +
          '" height="7" rx="3" fill="' +
          soft +
          '" opacity=".26"/>',
      )
      .join("") +
    '<rect x="342" y="202" width="190" height="12" rx="6" fill="' +
    soft +
    '"/><rect x="342" y="227" width="130" height="6" rx="3" fill="' +
    soft +
    '" opacity=".35"/><rect x="925" y="202" width="120" height="30" rx="8" fill="' +
    accent +
    '" opacity=".7"/><rect x="342" y="265" width="510" height="325" rx="16" fill="url(#panel)" stroke="#ffffff0b"/>' +
    content +
    '<rect x="878" y="265" width="167" height="147" rx="16" fill="' +
    accent +
    '" opacity=".12"/><circle cx="962" cy="325" r="35" fill="none" stroke="' +
    accent +
    '" stroke-width="13" opacity=".25"/><path d="M962 290a35 35 0 1 1-34 44" fill="none" stroke="' +
    soft +
    '" stroke-width="13" stroke-linecap="round"/><rect x="918" y="380" width="87" height="6" rx="3" fill="' +
    soft +
    '" opacity=".5"/><rect x="878" y="435" width="167" height="155" rx="16" fill="#ffffff05"/>' +
    [0, 1, 2]
      .map(
        (i) =>
          '<circle cx="901" cy="' +
          (465 + i * 40) +
          '" r="9" fill="' +
          accent +
          '" opacity=".4"/><rect x="921" y="' +
          (461 + i * 40) +
          '" width="' +
          (88 - i * 15) +
          '" height="7" rx="3" fill="' +
          soft +
          '" opacity=".4"/>',
      )
      .join("") +
    '<rect x="342" y="614" width="703" height="44" rx="12" fill="' +
    accent +
    '" opacity=".08"/><rect x="364" y="632" width="240" height="7" rx="3" fill="' +
    soft +
    '" opacity=".4"/><rect x="930" y="627" width="90" height="17" rx="8" fill="' +
    accent +
    '" opacity=".35"/></g></svg>'
  );
}

const assetIds = [
  "b33b4bea-36c4-4f11-9955-5aa010000001",
  "b33b4bea-36c4-4f11-9955-5aa010000002",
  "b33b4bea-36c4-4f11-9955-5aa010000003",
];
const image = (index) => "/api/v1/media/" + assetIds[index];
const projects = [
  {
    slug: "sample-atlas-commerce",
    name: "Atlas Commerce",
    category: "Web applications",
    technologies: ["Next.js", "Node.js", "PostgreSQL"],
    image: image(0),
    url: "",
    status: "PUBLISHED",
    overview:
      "Sample project — A concept retail workspace that brings orders, product inventory and customer support into one place.\n\nThe example includes an accessible operations dashboard, a searchable product catalogue and clear order status updates. Its interface is designed around the everyday tasks of a small retail team.\n\nThis is demonstration portfolio content, not a commissioned client project.",
  },
  {
    slug: "sample-flowops-platform",
    name: "FlowOps Platform",
    category: "Business software",
    technologies: ["React", "TypeScript", "Prisma"],
    image: image(1),
    url: "",
    status: "PUBLISHED",
    overview:
      "Sample project — A concept operations platform for planning deliveries, assigning tasks and keeping teams informed.\n\nThe workspace groups current jobs, upcoming work and exceptions into a focused view. Reusable forms and activity history help a team understand what changed and what needs attention.\n\nThis is demonstration portfolio content, not a commissioned client project.",
  },
  {
    slug: "sample-gather-booking",
    name: "Gather Booking",
    category: "Mobile experiences",
    technologies: ["React", "Node.js", "PostgreSQL"],
    image: image(2),
    url: "",
    status: "PUBLISHED",
    overview:
      "Sample project — A mobile-first booking concept for studios, workshops and community spaces.\n\nVisitors can explore availability, choose a session and review their booking details. The companion admin interface keeps schedules and customer information in one place.\n\nThis is demonstration portfolio content, not a commissioned client project.",
  },
];
const posts = [
  {
    slug: "sample-from-idea-to-first-release",
    title: "From an idea to a useful first release",
    category: "Product thinking",
    tags: ["Sample", "Product design", "Planning"],
    image: image(0),
    excerpt:
      "Sample article — How a focused first release helps a team learn what to build next.",
    content:
      "Sample article for the S3O Labs demo.\n\nStart with the job your users need to finish. A short description of that job is often more useful than a long feature list.\n\nSketch the smallest journey that gets a person from their starting point to a useful result. Include the empty states, errors and confirmation messages, because these are part of the experience too.\n\nUse a small prototype to discuss the flow with the people who will use it. Their questions reveal unclear language and missing steps before the team commits to an implementation.\n\nAfter the first release, collect observations and choose the next improvement deliberately. A clear learning goal helps keep the roadmap focused.",
  },
  {
    slug: "sample-dashboards-with-clarity",
    title: "Designing dashboards with clarity",
    category: "Design & experience",
    tags: ["Sample", "UI/UX", "Accessibility"],
    image: image(1),
    excerpt:
      "Sample article — Give people a clear starting point, useful context and an obvious next action.",
    content:
      "Sample article for the S3O Labs demo.\n\nA dashboard is a place to make decisions. Begin by identifying the questions a person brings to the page and arrange the content around those questions.\n\nUse consistent labels and predictable navigation. A short descriptive heading can help more than an extra decorative chart.\n\nPlace context beside each number: what it measures, the period it covers and where the underlying information can be found. Show empty states honestly when there is no data yet.\n\nKeep important actions easy to reach on smaller screens. Tables can scroll within their own container, while forms should remain comfortable to read and complete.\n\nFinish by checking keyboard navigation, contrast and understandable feedback after an action.",
  },
  {
    slug: "sample-preparing-for-launch",
    title: "Preparing a web app for launch",
    category: "Engineering",
    tags: ["Sample", "Delivery", "Quality"],
    image: image(2),
    excerpt:
      "Sample article — A practical conversation about content, user journeys and the handover to support.",
    content:
      "Sample article for the S3O Labs demo.\n\nA launch is more than moving code to a server. Content, account access, support ownership and the main user journeys all need attention.\n\nWalk through the experience from the perspective of a first-time visitor. Check that navigation, forms, images and confirmation messages make sense together.\n\nAgree who will maintain the content and who will respond when someone reports a problem. A short handover document makes these responsibilities visible.\n\nRehearse the release process in a separate environment and make sure the team understands how to recover if a change causes a problem.\n\nAfter launch, review real feedback and turn it into a short list of improvements. Treat the release as the beginning of ongoing care.",
  },
];
const technology = section(
  "tech-stack",
  "cards",
  "The right tools. Built to work together.",
  "A practical stack for thoughtful design, reliable applications and room to grow.",
  [
    card(
      "sample-tech-next",
      "Next.js",
      "Fast, responsive web experiences with a flexible foundation.",
    ),
    card(
      "sample-tech-react",
      "React",
      "Reusable interfaces that stay consistent as your product grows.",
    ),
    card(
      "sample-tech-node",
      "Node.js",
      "APIs and services that connect your product and business workflows.",
    ),
    card(
      "sample-tech-postgres",
      "PostgreSQL",
      "Structured data at the centre of your application.",
    ),
    card(
      "sample-tech-prisma",
      "Prisma",
      "A clear, typed connection between application code and data.",
    ),
    card(
      "sample-tech-docker",
      "Docker",
      "Consistent environments from development through delivery.",
    ),
  ],
);
const testimonials = section(
  "testimonials",
  "testimonials",
  "Good software. Better partnerships.",
  "Thoughtful collaboration matters as much as the finished product. Explore this preview of our client feedback section.",
  [
    card(
      "sample-testimonial-maya",
      "Maya Perera",
      "The team turned a complicated stock workflow into an interface our store managers could actually use. Every review gave us a clear picture of what was coming next.",
      {
        role: "Product Lead",
        company: "Northstar Retail",
        rating: 5,
        isSample: true,
      },
    ),
    card(
      "sample-testimonial-daniel",
      "Daniel Fernando",
      "We needed a clearer way to coordinate our operations. The proposed platform brought the right information together and made the next step easy to understand.",
      {
        role: "Operations Director",
        company: "Harbor Logistics",
        rating: 5,
        isSample: true,
      },
    ),
    card(
      "sample-testimonial-asha",
      "Asha Silva",
      "From the first sketches to the final walkthrough, the focus stayed on the people using the product. The booking experience feels simple, considered and easy to manage.",
      { role: "Founder", company: "Kite Studio", rating: 5, isSample: true },
    ),
  ],
);
testimonials.button = "Start a conversation";
testimonials.href = "#contact";

async function main() {
  const existingHome = await db.page.findUnique({ where: { slug: "home" } });
  if (!existingHome?.seo || !Array.isArray(existingHome.seo.sections))
    throw Error(
      "Initialize the homepage with prisma/setup.cjs before adding samples.",
    );
  await mkdir(folder, { recursive: true });
  const assets = [];
  for (let index = 0; index < assetIds.length; index++) {
    const id = assetIds[index],
      key = id + ".webp";
    const buffer = await sharp(Buffer.from(cover(index)))
      .webp({ quality: 90 })
      .toBuffer();
    try {
      await writeFile(join(folder, key), buffer, { flag: "wx" });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    assets.push({
      id,
      key,
      url: image(index),
      mimeType: "image/webp",
      size: buffer.length,
    });
  }
  const report = await db.$transaction(
    async (tx) => {
      const added = {
        projects: 0,
        articles: 0,
        images: 0,
        sections: 0,
        testimonials: 0,
      };
      for (const asset of assets) {
        const existing = await tx.mediaAsset.findUnique({
          where: { id: asset.id },
        });
        if (!existing) {
          await tx.mediaAsset.create({ data: asset });
          added.images++;
        }
      }
      for (const project of projects) {
        const existing = await tx.project.findUnique({
          where: { slug: project.slug },
        });
        await tx.project.upsert({
          where: { slug: project.slug },
          create: project,
          update: {},
        });
        if (!existing) added.projects++;
      }
      for (const post of posts) {
        const existing = await tx.blogPost.findUnique({
          where: { slug: post.slug },
        });
        await tx.blogPost.upsert({
          where: { slug: post.slug },
          create: { ...post, status: "PUBLISHED", publishedAt: new Date() },
          update: {},
        });
        if (!existing) added.articles++;
      }
      const page = await tx.page.findUniqueOrThrow({ where: { slug: "home" } });
      const content = structuredClone(page.seo);
      for (const sample of [technology, testimonials]) {
        const exists = content.sections.some(
          (item) =>
            item.id === sample.id ||
            item.module === sample.module ||
            (sample.type === "testimonials" && item.type === "testimonials"),
        );
        if (exists) continue;
        const contactIndex = content.sections.findIndex(
          (item) => item.type === "cta" || item.id === "contact",
        );
        content.sections.splice(
          contactIndex < 0 ? content.sections.length : contactIndex,
          0,
          sample,
        );
        added.sections++;
        if (sample.type === "testimonials")
          added.testimonials += sample.cards.length;
      }
      if (added.sections)
        await tx.page.update({
          where: { id: page.id },
          data: { seo: content },
        });
      if (Object.values(added).some(Boolean))
        await tx.activityLog.create({
          data: {
            action: "SAMPLE_DATA_ADDED",
            resource: page.id,
            result: "SUCCESS",
            metadata: added,
          },
        });
      return added;
    },
    { timeout: 15000 },
  );
  console.log("Sample data added: " + JSON.stringify(report));
  console.log(
    "Existing content and accounts preserved. Re-running this script does not duplicate or replace records.",
  );
}
main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
