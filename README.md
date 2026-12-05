# S3O Labs platform

Next.js frontend and NestJS / Prisma / PostgreSQL backend for the S3O Labs website and content manager.

## Animated hero

The default hero uses a lazy-loaded Three.js ribbon sculpture with breathing ribbon shapes, moving studio highlights, two satellite orbits with light trails, and a drifting particle halo. Desktop visitors can drag the sculpture to rotate it; pointer movement adds depth to the floating glass cards. The cards shimmer gently and the sculpture responds to scrolling. A CSS sculpture remains available when WebGL 2 is unavailable.

The homepage also has staggered section and card reveals, pointer-controlled card tilt and highlights, floating 3D layers in About, a scroll progress line and a sticky header. The motion button pauses the homepage effects and remembers that preference on the device. Reduced-motion settings are respected; continuous effects stop offscreen or when the tab is hidden, and touch devices skip pointer tilt and hero parallax. Content remains visible without JavaScript. All copy, cards and images still use the CMS.

Hero text and cards still come from the CMS. Setting a Hero image replaces the sculpture; clear the image to restore the animation. Additional cards beyond the first three appear below the hero instead of overlapping.

Run `node frontend/tests/integration/hero-animation.cjs` to verify WebGL rendering, drag interaction, pointer response, pause/resume, mobile sizing, reduced motion and fallback behaviour using the same browser setup described below.

Run `node frontend/tests/integration/home-motion.cjs` for scroll reveals, 3D card interaction, deep links, pause persistence, reduced motion and no-JavaScript checks. Set `MOTION_TEST_URL` to check a temporary sharing URL.

Testimonials move continuously from right to left. Hover pauses the row; keyboard focus or touch switches it to manual horizontal browsing. The global motion control, offscreen visibility and reduced-motion settings also pause automatic movement. Empty and single-item sections do not loop. Run `node frontend/tests/integration/testimonials-motion.cjs` to check direction, the loop seam, pause behaviour and mobile browsing.

Technology cards use the same continuous right-to-left row, with all CMS cards inline. Desktop shows three at a time, tablet shows two, and mobile shows one with a preview of the next. Hover pauses movement; touch and keyboard focus allow manual browsing.

## Super Admin workspace

Open http://localhost:3000/admin and sign in using the existing local administrator account. Local credentials are stored in the ignored `admin-credentials.local.txt` file.

- Dashboard: real section, project, article and media counts, publishing status and recent activity.
- Hero, About, Services, Tech Stack, Contact: dedicated section and card editors, image selection and visibility controls.
- Testimonials: client names, quotes, job titles, companies, optional ratings and photos, sample labels, ordering and section visibility.
- All Sections: create, edit, reorder and remove homepage sections.
- Projects and Blog: searchable, paginated tables with create/edit/delete, categories, tags or technologies, cover images and draft/published status.
- Uploads: upload JPEG, PNG or WebP images, select images in editors, copy URLs and delete unused files.
- Site Settings: brand name and footer.
- Activity Log: the latest 20 sign-in and content events.

Homepage edits become public when **Publish changes** is selected. Project and article editors save individual records; only published records appear at `/projects`, `/blog`, their detail pages, and the homepage. Draft details return 404. Empty collections display an empty state.

There are **13 sidebar screens**, covering **10 distinct editable content areas**. Hero, About, Services, Tech Stack, Testimonials, Contact, Projects and Blog support create/read/update/delete. Uploads support upload/read/select/delete; files cannot be renamed or edited in place. Site Settings supports reading and updating the brand and footer. All Sections is a combined view of the six homepage areas, while Dashboard and Activity Log are read-only.

User/role management, SEO metadata, navigation labels, theme colours, animation settings, traffic analytics and a contact-message inbox are not currently editable through this dashboard. Contact manages the homepage section's content and links.

## Sample content

To populate the existing database with demo content:

```powershell
docker compose exec -T backend node prisma/sample-data.cjs
```

This adds three published sample projects, three sample articles, three reusable cover images, a technology section with six cards, and three fictional testimonials. Projects and articles identify themselves as samples; testimonial cards display a sample label and a disclosure. Replace demo copy with your own content and approved client feedback before using it as real portfolio material.

The script preserves existing accounts, records and homepage sections. Stable project slugs, media IDs and section IDs prevent duplicates on subsequent runs. Testimonials are stored in the homepage's PostgreSQL JSON content, using the same authenticated publishing flow as the other homepage modules; no database reset or new migration is needed.

Run `node frontend/tests/integration/testimonials-ui.cjs` to check editing, publishing, ordering, validation, visibility and public rendering. It restores the homepage after its temporary checks.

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

Frontend: http://localhost:3000  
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

The browser check uses an installed Edge browser and `playwright-core` from `PLAYWRIGHT_CORE_PATH` or the temporary `s3olabs-browser-qa/node_modules/playwright-core` directory. Screenshots go to the operating-system temporary directory. Checks use temporary records and restore edited homepage content; audit events remain as the record of those actions.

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

The running implementation uses Argon2id passwords, HTTP-only SameSite cookies, server-side expiring/revocable sessions, database role checks, origin validation and CSRF checks for mutations. JWT refresh-token rotation, MFA and the remaining enterprise authentication requirements are not implemented.

