# S3O Labs platform

Next.js frontend and NestJS / Prisma / PostgreSQL backend for the S3O Labs website and content manager.

**Strategy to Software. Solution to Outcome**

## Official logos

The supplied PNG originals are preserved in `frontend/assets/brand`. The icon is used for browser/device icons and the admin sidebar, the text logo is used in public navigation and the admin workspace, and the combined logo is used on the authentication screens. `BrandLogo` shares their sizing and accessible labels while preserving the images' original transparency on light and dark backgrounds.

Run `npm.cmd run brand:prepare` after replacing the originals to regenerate the trimmed WebP files in `frontend/public/brand` and the favicon, app icon and Apple touch icon in `frontend/app`. This only trims transparent margins and resizes the supplied artwork. The two wide logos are saved at 480, 720 and 1200 pixels wide so a page downloads the smallest one that stays sharp.

## Managed website content

Public business content is stored in PostgreSQL and edited through the admin panel. See [content management](docs/content-management.md) for the editor-to-website map, safe database upgrade and integration checks.

The Hero heading, description, buttons, videos and image come from the Hero editor; see [Public website](#public-website) for how the heading can roll through several audiences. Hero card editors and inactive sculpture/motion settings have been removed. Page content, service records, shared contact details and social links use their admin values; empty areas never load sample records.

## Public website

The public pages are in `frontend/app/(site)`: the home page, `/services` with a page for each service, `/about`, `/contact`, `/projects`, `/blog` (shown as Insights) and their detail pages. They share one shell, `frontend/components/site/SiteShell.tsx`, and one stylesheet, `frontend/styles/site.css`. The stylesheet only applies inside the `.site` wrapper, so the admin and sign-in screens keep their own look. The site has one light theme with dark panels, and no theme switch. Entrance and scroll effects are skipped for visitors who ask for reduced motion, and the content stays readable without JavaScript.

Each page shows the first visible section of a website area, so the map in [content management](docs/content-management.md) applies unchanged. A hidden or empty area leaves no gap. Projects and Insights leave the navigation and the sitemap while they have no published records.

### Hero headline

The Hero heading can name several audiences. List them in square brackets, separated by a vertical bar:

```text
We build and maintain the systems behind [iGaming companies | marketing agencies | SEO teams | your business].
```

The hero shows one audience at a time, in the order written, and lists them underneath so a visitor can pick one. Up to six are used. Keep each to about 20 characters so it stays on one line on phones, and put the most general one last: that one is used in the page title and in link previews. The rotation pauses under the pointer, under keyboard focus and off screen, and becomes a plain fade when reduced motion is requested. A list with one audience is shown as an ordinary sentence that stays still, and a heading without brackets is shown as written.

In the admin (Hero, then the Hero banner) the same audiences are listed as rows under the Heading field, so nobody has to type the brackets. Each row has arrows to change the order and a button to remove it, and "Add audience" adds a row. Removing the last audience takes the brackets out of the heading, and adding one to a heading without a list puts the list at the end of the heading. `node frontend/tests/integration/hero-audiences.cjs` checks the rows in the admin and the result on the website, then restores the saved content.

Below the heading, the hero plays the videos set in the editor one after another, or shows the hero image. With neither, it shows a built-in illustration of an operations console, labelled as demo data.

### Footer

The footer shows the footer text from Site Settings, the service groups, the page links, and any contact details and social links that are filled in. A footer text made of two or three short sentences is set one sentence to a line.

Below them the company name spans the width of the page content (`frontend/components/site/FooterMark.tsx`). Its letters rise into place when the footer is reached. A soft light on them drifts slowly, and keeps level with the pointer while it is over the footer. With reduced motion the name and the light stay still. The name is set in the heading typeface, not with the logo image: the supplied logo artwork has uneven edges that show at that size.

### Services content

`backend/prisma/services-site-content.cjs` loads the services catalogue (13 services in five groups) and the company copy that goes with it: hero, about, vision, ideas, targets, process, questions and calls to action. It only lists what would change until `--apply` is given. Before writing, it saves the current homepage and prints the command that restores it.

```powershell
node backend/prisma/services-site-content.cjs
node backend/prisma/services-site-content.cjs --apply --with-articles --retire-other-services
```

`--with-articles` publishes three starter articles, `--retire-other-services` sets published services outside the catalogue to draft, and `--keep-media` keeps the current hero videos, hero image and about image. Accounts, uploads, projects, team members and messages are not touched. In Docker, run `docker compose exec -T backend node prisma/services-site-content.cjs --apply`.

This copy is a starting point. Review it in the admin before going live, in particular the reply time, the statements about security and process, and the FAQ answers.

### Pictures

The service pictures, article covers and the share image are interface concepts drawn in HTML and rendered to files by `frontend/scripts/visuals`. They show demo data and `.example` domains, and the pages label them as concepts. To change one, edit its screen in `screens.cjs` and render again:

```powershell
node frontend/scripts/visuals/render.cjs              # everything
node frontend/scripts/visuals/render.cjs domains      # names that contain "domains"
node frontend/scripts/visuals/render.cjs --sizes      # only rebuild the smaller copies
```

Rendering needs Chrome or Edge (set `CHROME_PATH` if it is not found) and an internet connection for the fonts. Each picture is saved at full size and at 480 and 960 pixels wide, and `frontend/lib/pictureWidths.json` lists the widths so pages can offer the smaller files to phones and thumbnails. Commit the pictures together with that file. A picture uploaded in the admin works as before, as a single file.

### Automation example and company wording

The flow chart under "Automate your everyday process with us" is described in `frontend/lib/automationExample.ts`: its steps, the tool named at each step, the counts and the note below it. Product names appear as plain-text examples of tools that can be connected, with a line saying they belong to their owners. No logos are used. The counts are illustrative and the chart says so.

The paragraphs about the company name on the About page are in `frontend/lib/brand.ts`.

### Search engines

Set `SITE_URL` (for example `https://www.example.com`) in the frontend environment so canonical links, the sitemap and structured data use the public address. Without it they follow the host of each request. The site serves `/sitemap.xml` and `/robots.txt`, gives every page a title, description, canonical link and share image, and adds structured data for the organisation, services, questions, breadcrumbs and articles. Filtered or empty listings and the client feedback pages are marked `noindex`. `frontend/next.config.ts` sends the basic security headers; `Strict-Transport-Security` and a content security policy are left to the proxy that terminates HTTPS.

## Super Admin workspace

All admin screens share the S3O Labs navy and violet theme, including dialogs and content editors. The header and footer stay in place while the main content scrolls independently. Sidebar navigation remains scrollable with its scrollbar hidden. The dashboard's content chart uses the existing homepage section/card counts.

Admin navigation keeps the sidebar, header and footer mounted and preserves the sidebar's scroll position. Only the main view resets when the selected page changes. Run `node frontend/tests/integration/admin-navigation.cjs` to check navigation, browser history, mobile menus and unsaved-change handling without publishing edits. The check uses the saved local credentials, or `ADMIN_TEST_EMAIL` and `ADMIN_TEST_PASSWORD` when provided.

Open http://localhost:4001/admin and sign in using the existing local administrator account. Initial local credentials are stored in the ignored `admin-credentials.local.txt` file. After changing credentials in Profile, use the new values; the initial credentials file is not automatically rewritten.

Public registration is disabled, and only active superadmin accounts can sign in. Open **Profile** in the sidebar or select your account in the top bar to change your sign-in email or password. Both actions require your current password. Email changes sign out other sessions; password changes sign out all sessions and invalidate existing recovery tokens. Setup preserves the existing superadmin even after their email changes.

- Dashboard: real section, project, article and media counts, publishing status and recent activity.
- Hero, About, Tech Stack, FAQ, Contact and All Sections: editors tailored to the fields displayed in each website area. Hero includes videos, autoplay and company figures.
- Testimonials: client names, quotes, job titles, companies, optional ratings and photos, sample labels, ordering and section visibility.
- All Sections: manage website areas, visibility, text and item order.
- Services, Projects and Blog: searchable, paginated records with create/edit/delete, categories, cover images and draft/published status.
- Uploads: upload JPEG, PNG or WebP images, select images in editors, copy URLs and delete unused files.
- Site Settings: company name, footer text and social links. Contact manages the shared email, phone, address and response time.
- Profile: update the superadmin email and password.
- Activity Log: the latest 20 sign-in and content events.

Homepage edits become public when **Publish changes** is selected. Service, project and article editors save individual records; only published records appear at `/projects`, `/blog`, their detail pages and relevant homepage areas. Draft details return 404. Empty collections display an empty state.

Hero, About, Services, Tech Stack, Testimonials, Contact, Projects and Blog support create/read/update/delete. Uploads support upload/read/select/delete; files cannot be renamed or edited in place. Site Settings supports reading and updating the brand and footer. Profile manages the current superadmin's sign-in credentials. All Sections combines the homepage content areas, while Dashboard and Activity Log are read-only.

Public account creation and user/role management are unavailable. Contact manages the homepage section's content and links; Messages lists contact-form submissions.

## Sample content

To populate the existing database with demo content:

```powershell
docker compose exec -T backend node prisma/sample-data.cjs
```

This adds three published sample projects, three sample articles, three reusable cover images, a technology section with six cards, and three fictional testimonials. Projects and articles identify themselves as samples; testimonial cards display a sample label and a disclosure. Replace demo copy with your own content and approved client feedback before using it as real portfolio material.

The script preserves existing accounts, records and homepage sections. Stable project slugs, media IDs and section IDs prevent duplicates on subsequent runs. Testimonials are stored in the homepage's PostgreSQL JSON content, using the same authenticated publishing flow as the other homepage modules; no database reset or new migration is needed.

Run `node frontend/tests/integration/testimonials-ui.cjs` to check editing, publishing, ordering, validation, visibility and public rendering. It restores the homepage after its temporary checks. `node frontend/tests/integration/testimonials-pager.cjs` is read-only: with the sample testimonials visible, it checks that the home page shows one quote at a time and that the previous and next controls work with a pointer, the keyboard and touch, with reduced motion and without JavaScript.

Images are limited to 5 MB and 24 megapixels, validated by decoding, resized to at most 2400 × 2400, and stored as WebP with metadata removed. Files persist in the Docker `s3olabs-media` volume and metadata in PostgreSQL. Back up both. This is local persistent storage; cloud object storage is not configured. Images referenced by saved homepage content, projects or articles cannot be deleted.

## Docker development

The existing workspace database is already migrated and its original content preserved.

```powershell
docker compose up -d postgres redis
docker compose build backend frontend
docker compose run --rm --no-deps backend npx prisma migrate deploy
docker compose up -d --no-deps backend frontend
```

For a fresh database, initialize the local administrator and homepage once:

```powershell
docker compose exec -T backend node prisma/setup.cjs
docker compose cp backend:/tmp/s3olabs-admin-credentials.txt ./admin-credentials.local.txt
```

The setup preserves an existing account and homepage. The credentials file is created only when the administrator is first created.

For an older database that was created with `prisma db push`, verify that its schema matches `202611120001_baseline`, then mark that migration as applied before deploying subsequent migrations:

```powershell
docker compose run --rm --no-deps backend npx prisma migrate resolve --applied 202611120001_baseline
docker compose run --rm --no-deps backend npx prisma migrate deploy
```

Do not run the baseline command on a fresh database.

Frontend: http://localhost:4001  
API: http://localhost:4000/api/v1  
Swagger: http://localhost:4000/docs

For development outside Docker, copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env.local`. Set `DATABASE_URL` to your local PostgreSQL connection for the `s3olabs` database and `UPLOAD_DIR` to a writable absolute directory. URL-encode special characters in the database password (`@` becomes `%40`). The frontend proxies API requests to `API_INTERNAL_URL`; keep backend secrets in `backend/.env`.

Run these commands from the project root in PowerShell:

```powershell
npm.cmd install
npm.cmd run db:generate
npm.cmd run db:deploy
npm.cmd run db:setup
Copy-Item -LiteralPath "$env:TEMP/s3olabs-admin-credentials.txt" -Destination ./admin-credentials.local.txt
npm.cmd run dev
```

Copy the credentials file only after the first setup creates the administrator. Later setup runs preserve the existing account and homepage. The `.cmd` commands also work when PowerShell script execution is disabled. Redis is reserved for future use and is not required by the current local application.

## Verification

Run from the repository root against the running local apps:

```powershell
node backend/prisma/verify-cms.cjs
node backend/prisma/verify-modules.cjs
node frontend/tests/integration/dashboard-ui.cjs
```

The browser checks use an installed Edge browser; set `BROWSER_CHANNEL` (for example to `chrome`) to use another installed browser. They load `playwright-core` from `PLAYWRIGHT_CORE_PATH` or the temporary `s3olabs-browser-qa/node_modules/playwright-core` directory. Screenshots go to the operating-system temporary directory. Checks use temporary records and restore edited homepage content; audit events remain as the record of those actions.

For the complete local CRUD and access-control audit, run the commands below with the seeded apps running. This also tests invalid content, publishing, visibility, ordering, image references and pagination. It creates two disposable accounts without admin permissions for access checks. Keep the temporary fixture private and run cleanup even if a check fails. Run these checks sequentially, with no concurrent content edits, because the audit temporarily publishes test content and restores its original snapshot.

```powershell
docker compose exec -T backend node prisma/crud-audit-fixture.cjs create
docker compose cp backend:/tmp/s3olabs-crud-audit-fixture.json "$env:TEMP/s3olabs-crud-audit-fixture.json"
try {
    node frontend/tests/integration/super-admin-audit.cjs
} finally {
    docker compose exec -T backend node prisma/crud-audit-fixture.cjs cleanup
    Remove-Item -LiteralPath "$env:TEMP/s3olabs-crud-audit-fixture.json"
}
```

Results are saved to `$env:TEMP/s3olabs-crud-audit-results.json`. The audit removes its temporary records and confirms that the original homepage and record counts are restored. Run `dashboard-ui.cjs` and `testimonials-ui.cjs` separately to verify dashboard interactions at desktop and mobile sizes.

## Authentication

The sign-in page uses a dark violet split layout: email and password on the left, with the official S3O Labs icon and slogan on the right. The icon rotates 360 degrees around its central vertical axis every 12 seconds. Visitors can pause it; it also stops offscreen, in a hidden tab, or when reduced motion is requested. The panels stack on smaller screens. The larger icon asset is regenerated by `npm.cmd run brand:prepare`.

Run `npm.cmd run test:profile` against the local running apps to verify superadmin-only access, disabled registration and user management, email/password updates, current-password checks, CSRF/origin validation, rate limits and session revocation. It uses disposable test accounts and preserves the real administrator and website content. `node frontend/tests/integration/profile-ui.cjs` checks the corresponding browser flows using the Edge/Playwright setup above.

The running implementation uses Argon2id passwords, HTTP-only SameSite cookies, server-side expiring/revocable sessions, database role checks, origin validation and CSRF checks for mutations. JWT refresh-token rotation, MFA and the remaining enterprise authentication requirements are not implemented.

