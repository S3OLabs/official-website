# Website content and admin controls

The website reads its content from PostgreSQL. There are no sample people, projects, FAQ answers or technologies used as public fallbacks. An empty or hidden card area renders no heading or spacing. Project and service lists use published records only.

| Website content | Admin location |
| --- | --- |
| Hero heading, description, image, videos, autoplay and buttons | Hero → Hero banner |
| Company figures shown in Hero and About | Hero → Company statistics |
| About introduction, company highlights, mission and values | About |
| Process steps | All Sections → How we work |
| Service introduction and service records | Services |
| Homepage featured work and project listing introduction | Projects |
| Blog listing introduction and articles | Blog |
| Technology names | Tech Stack |
| Client quotes, names, roles, companies, ratings and photos | Testimonials |
| Questions and answers | FAQ |
| Homepage and About call-to-action banners | Contact |
| Contact heading, email, phone, office and response time | Contact |
| Company name, footer text and social profiles | Site Settings |
| Team members, photos, ordering and visibility (kept in the admin; the public website has no team section) | Leadership |

The Hero heading can name several audiences in square brackets, separated by a vertical bar, for example `the systems behind [iGaming companies | marketing agencies | your business].` The website then shows them one at a time in that order. Keep each to about 20 characters and put the most general one last; that one is used in the page title. A heading without brackets is shown as written. The same audiences are listed as rows under the Heading field, so the brackets never have to be typed: use the arrows on a row to change the order, the bin to remove it and **Add audience** to add one (up to six). With one audience left the heading is an ordinary sentence that stays still. Nothing changes on the website until **Publish changes** is pressed.

On the website, company highlights appear under **Targets**, the mission under **Vision** and company values under **Ideas**, on the home page and on About.

Page text, cards, visibility and settings are published using **Publish changes**. Services, projects and articles have their own **Draft / Published** status and save actions. The same services appear on the homepage, Services pages and footer. The homepage uses published projects instead of separate sample case studies.

On Services, Projects and Blog, expand **Page introduction** below the records to edit the page heading and description.

Company figures are initially hidden because the old design's figures were unverified examples. Enter the correct figures and enable visibility to publish them. Blank contact details and social links are hidden. FAQ and technology examples are stored as hidden, editable sections; they never reappear after deleting the section or its items.

Hero videos accept existing `/videos/` paths or HTTPS MP4/WebM URLs. Image uploads still accept JPEG, PNG and WebP. Several videos play one after another and start again after the last. When the Hero autoplay setting is off, or a visitor asks for reduced motion, nothing plays by itself: the configured image is shown with the browser's video controls.

## Existing database upgrade

```powershell
node backend/prisma/migrate-site-content.cjs
```

The upgrade backs up the original page and services to a local temporary directory, migrates the old service cards to service records, removes obsolete Hero cards, and adds editable sections for previously hardcoded copy. It preserves existing service records, accounts, team members and uploads. `contentVersion` makes it safe to rerun without restoring deleted content. Fresh setup creates the current content model directly.

## Validation

`node frontend/tests/integration/admin-navigation.cjs` checks persistent admin navigation without publishing changes.

`node frontend/tests/integration/hero-audiences.cjs` checks the audiences of the Hero heading: listing, reordering, adding and removing them in the admin, and the result on the website. It publishes a test heading and restores the original content afterward, with the same safeguards as the check below.

`node frontend/tests/integration/managed-content.cjs` checks actual admin publishing, service draft/publish/delete, shared website settings, hidden and empty sections, and validation. Run this against a local development instance: it temporarily publishes test values and restores the original content afterward. It saves a backup and refuses to overwrite concurrent content changes during cleanup. These scripts use the saved local admin credentials or `ADMIN_TEST_EMAIL` / `ADMIN_TEST_PASSWORD`. The browser checks start Edge unless `BROWSER_CHANNEL` names another installed browser, such as `chrome`.
