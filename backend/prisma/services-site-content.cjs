// Loads the services catalogue and the company content that goes with it: hero, about,
// vision, ideas, targets, process, questions and calls to action.
//
// Nothing is written unless --apply is given. The previous homepage content is saved first and
// can be restored. Accounts, media, projects, team members and messages are never touched.
//
//   node prisma/services-site-content.cjs                       show what would change
//   node prisma/services-site-content.cjs --apply               write the content
//   node prisma/services-site-content.cjs --apply --with-articles --retire-other-services
//   node prisma/services-site-content.cjs --restore=home-backup-20270101-101500
//
// Docker: docker compose exec -T backend node prisma/services-site-content.cjs --apply
//
// Options
//   --with-articles           also publish the three starter articles for the Insights section
//   --retire-other-services   set published services that are not in this catalogue to draft
//   --keep-media              keep the current hero video, hero image and about image
const path = require('node:path');
try { require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true }); } catch {}
const { PrismaClient } = require('@prisma/client');
const { upgradeContent } = require('./site-defaults.cjs');

const args = process.argv.slice(2);
const flag = name => args.includes('--' + name);
const restoreSlug = (args.find(arg => arg.startsWith('--restore=')) || '').slice('--restore='.length);
const apply = flag('apply');

const card = (id, title, description = '', extra = {}) => ({ id, title, description, image: '', button: '', href: '', ...extra });

/* ------------------------------------------------------------------ Services */

const AUTOMATION = 'Automation & systems';
const GROWTH = 'SEO & growth';
const PLANNING = 'Planning & delivery';
const SECURITY = 'Security & support';
const AI = 'AI & IoT';

// Full descriptions use a small set of plain-text marks the website understands:
// "## " starts a heading, "- " a bullet, "1. " a numbered step. Everything else is a paragraph.
const SERVICES = [
  {
    slug: 'process-automation',
    category: AUTOMATION,
    title: 'Process automation',
    shortDescription: 'We replace repetitive manual work, such as reports, reconciliations and data entry, with software that runs on schedule and flags only the exceptions.',
    fullDescription: `Process automation means handing repetitive, rule-based work to software. For most teams that means the daily reports, reconciliations, data transfers and checks that someone currently does by hand in spreadsheets and back-office screens.

## What we automate
- Daily, weekly and monthly reports built from several systems
- Affiliate and payment reconciliations
- Data transfer between back office, CRM, affiliate platform and finance tools
- Alerts when a number moves outside an agreed range
- Routine approvals and handovers between teams

## How it works
1. We watch the task being done and write down every step, rule and exception.
2. We build the automation against your real systems, with a log for every run.
3. We run it alongside the manual process until the results match.
4. Your team switches over and only handles the exceptions the system flags.

## Do we need to replace our existing tools?
No. Automation sits on top of the tools you already use. We connect through APIs where they exist, and through exports or secure browser automation where they do not.

## What you get
- Work that runs on schedule without anyone starting it
- A log of every run, so results can be checked and audited
- Fewer errors from copying data by hand
- Time back for work that needs judgment`,
  },
  {
    slug: 'automated-systems',
    category: AUTOMATION,
    title: 'Automated systems',
    shortDescription: 'Data pipelines, scheduled jobs and integrations that keep your tools in sync and run around the clock without anyone watching them.',
    fullDescription: `An automated system is software that does a complete job on its own: it collects data, applies your rules, acts on the result and reports what it did. Where process automation removes single tasks, an automated system runs a whole workflow around the clock.

## What we build
- Data pipelines that collect, clean and store data from every source you use
- Integrations that keep back office, CRM, affiliate and finance systems in sync
- Scheduled jobs for publishing, checking, exporting and archiving
- Monitoring bots that watch pages, prices, rankings or availability
- Notification flows to email, chat or dashboards when something needs attention

## Built to be left alone
Unattended software has to be dependable. Every system we deliver includes retries for temporary failures, alerts for real ones, a history of every run, and a clear way to pause or replay a job.

## How is this different from process automation?
Process automation takes over a task a person used to do. An automated system is designed from the start to run without a person, often at a volume or speed no team could match by hand.

## What you get
- Workflows that keep running outside office hours
- One place to see what ran, when, and with what result
- Data that arrives where it is needed without manual exports`,
  },
  {
    slug: 'custom-systems-development',
    category: AUTOMATION,
    title: 'Custom systems development',
    shortDescription: 'Back-office tools, dashboards, portals and internal platforms designed around how your team works, for when off-the-shelf software does not fit.',
    fullDescription: `Custom systems development is software designed and built for one company's way of working. We build it when an off-the-shelf product forces your team into workarounds, or when no product covers the job at all.

## What we build
- Back-office and operations tools
- Reporting dashboards and management views
- Affiliate, partner and customer portals
- Internal platforms that join several tools into one
- Web and mobile applications

## How a build runs
1. Discovery: we map the process, the users and the data involved.
2. Design: we agree on screens and flows before development starts.
3. Delivery: we release in short cycles, with a working version to review at each one.
4. Handover: documentation and training are part of the delivery.

## Can you extend a system we already have?
Yes. We can take over an existing codebase, review it, and extend or modernize it step by step instead of starting again.

## What you get
- Software that matches your process instead of changing it
- One system in place of several disconnected tools
- A codebase that is documented and ready to extend`,
  },
  {
    slug: 'organization-management',
    category: AUTOMATION,
    title: 'Organization management',
    shortDescription: 'Systems for running the company itself: staff records, attendance, roles, approvals and internal requests in one place instead of scattered files.',
    fullDescription: `Organization management covers the systems a company uses to run itself: who works where, who reports to whom, who is in today, and who can approve what. We build these systems for teams that have outgrown spreadsheets and chat threads.

## What it covers
- Employee records, roles and reporting lines
- Attendance, shifts and leave across offices and remote teams
- Approval flows for requests, purchases and access
- Task assignment and workload views for managers
- Internal notices, policies and onboarding checklists

## Built for teams that work in shifts
Many of the teams we work with, iGaming operations among them, run around the clock. We design for shift patterns, several locations and time zones, and role-based access so each person sees only what they should.

## Can it connect to payroll and HR tools?
Yes. We can exchange data with the payroll, HR and accounting tools you already use, so records are entered once.

## What you get
- One reliable record of people, roles and attendance
- Approvals that are tracked instead of lost in messages
- Managers who can see workload and coverage at a glance`,
  },
  {
    slug: 'expired-domain-management',
    category: GROWTH,
    title: 'Expired domain management',
    shortDescription: 'We find, vet, acquire and manage expired domains, checking history, backlinks and risk so your portfolio is built on domains worth owning.',
    fullDescription: `Expired domain management is the work of finding domains that are about to lapse or have already dropped, judging which are worth owning, acquiring them, and looking after them afterwards. Done carefully, it gives a new project a real head start. Done carelessly, it buys problems.

## What we do
- Monitor expiring, expired and deleted domain lists every day
- Filter by topic, language, age and link profile
- Check each domain's history for spam, penalties, trademark issues and unrelated past use
- Handle backorders, auctions and registration
- Manage the portfolio: renewals, DNS, hosting, redirects and records

## How we vet a domain
1. History: what the site was, and whether its past matches your plans for it.
2. Links: who links to it, why, and whether those links are still live.
3. Risk: spam signals, legal exposure and previous penalties.
4. Value: what it is reasonably worth against what it costs.

## Is using expired domains safe for SEO?
It depends on how they are used. Search engines treat a repurposed domain filled with unrelated or low-value content as spam. We shortlist domains that are relevant to what you will publish, and we tell you plainly when a domain is not worth the risk.

## What you get
- A shortlist with the evidence behind each recommendation
- One record of every domain you own, with renewal dates and status
- Fewer expensive mistakes at auction`,
  },
  {
    slug: 'seo-link-intelligence',
    category: GROWTH,
    title: 'SEO link intelligence',
    shortDescription: 'Backlink research and monitoring that shows which links matter, which are missing and which put you at risk, so link budgets go where they count.',
    fullDescription: `SEO link intelligence is the research behind link decisions: which sites link to you and your competitors, which of those links carry weight, and where the best new opportunities are. We build the tooling and run the analysis.

## What we analyze
- Your backlink profile: quality, relevance, anchor text and growth over time
- Competitor gaps: strong sites that link to them and not to you
- Link prospects scored by topic, traffic and trust
- Lost, broken and changed links, checked automatically
- Risky links that may need to be removed or disavowed

## From data to a working list
Raw link data is easy to buy and hard to use. We combine several sources, remove duplicates and junk, score what remains against your criteria, and deliver a ranked list your team can act on.

## Can you guarantee rankings?
No, and nobody honestly can. Rankings depend on content, competition and time as well as links. What we provide is better information, so each link decision is made on evidence.

## What you get
- A ranked, regularly updated list of link opportunities
- Alerts when valuable links disappear
- Reports that connect link work to visibility over time`,
  },
  {
    slug: 'social-media-operations',
    category: GROWTH,
    title: 'Social media operations',
    shortDescription: "We secure and manage your brand's social handles, then plan, schedule, publish and report across every channel and market from one place.",
    fullDescription: `Social media operations is the day-to-day running of a brand's social presence: securing its handles, planning and publishing content, responding to the community and reporting on results. For brands in regulated markets such as iGaming, it also means keeping every post within each platform's rules and each market's advertising requirements.

## What we handle
- Handle research and registration across platforms, markets and languages
- Content calendars, scheduling and publishing
- Community moderation and escalation to your team
- Account security: ownership records, access control and two-factor sign-in
- Reporting on reach, engagement and traffic

## One place for every account
Brands that operate in several markets quickly collect dozens of accounts. We set up a single system that shows who owns each account, who can post to it, what is scheduled and how it is performing.

## Do you work within platform rules for gambling content?
Yes. Each platform and market sets its own rules for gambling-related content, including age limits and required wording. We build those checks into the publishing process. Final compliance decisions stay with your legal and compliance team.

## What you get
- Consistent handles that protect the brand from impersonation
- A publishing routine that does not depend on one person
- Clear reports for each channel and market`,
  },
  {
    slug: 'infrastructure-process-planning',
    category: PLANNING,
    title: 'Infrastructure and process planning',
    shortDescription: 'We review how your systems and teams work today, then design the infrastructure and processes you need for the next stage of growth.',
    fullDescription: `Infrastructure and process planning answers two questions before money is spent: what should our systems look like, and how should work flow through them? We review what you have, design what you need, and give you a plan you can act on with us or with your own team.

## What we plan
- Hosting and cloud architecture sized for your real traffic and its peaks
- Environments, deployment pipelines, backups and disaster recovery
- Data flows between products, markets and teams
- Operating procedures for incidents, releases and access requests
- Capacity and cost forecasts

## How an engagement works
1. Review: we document the systems, costs and processes you have today.
2. Findings: we list the risks and bottlenecks, ordered by impact.
3. Design: we propose a target setup with options and cost ranges.
4. Roadmap: we break the change into steps that can be delivered in order.

## Do we have to use S3O Labs to implement the plan?
No. The plan is written so that any competent team can carry it out. We can implement it as well, but that is a separate decision.

## What you get
- A written picture of your current setup and its risks
- A target architecture with realistic costs
- A step-by-step roadmap in priority order`,
  },
  {
    slug: 'project-management',
    category: PLANNING,
    title: 'Project management',
    shortDescription: 'Delivery leads who plan the work, coordinate teams and suppliers, and keep technology projects on scope, on budget and visible.',
    fullDescription: `Project management is the discipline of getting a defined piece of work delivered on time, within budget and to the agreed scope. We provide delivery leads for technology projects, whether our engineers are building it, yours are, or several suppliers are involved.

## What we take on
- Scoping, planning and estimating
- Coordinating developers, designers, suppliers and stakeholders
- Tracking progress, risks, changes and budget
- Clear status reporting on a regular schedule
- Release planning, launch and handover

## How we keep projects on track
We work in short cycles with a visible board, a written decision log and a regular status report. Problems are raised when they appear, with options and their cost.

## Can you manage a project that is already in trouble?
Yes. We start with a short review of scope, progress and risks, then agree on a recovery plan with realistic dates before taking over day-to-day coordination.

## What you get
- One person accountable for delivery
- A plan and a status that everyone can see
- Fewer surprises late in the project`,
  },
  {
    slug: 'security-monitoring',
    category: SECURITY,
    title: 'Security monitoring',
    shortDescription: 'Continuous watch over your systems, accounts and domains, with alerts on suspicious activity and a clear plan for what happens next.',
    fullDescription: `Security monitoring is the continuous watching of systems, accounts and networks for signs of attack, misuse or failure, so problems are caught in minutes instead of months. Companies that hold money and personal data, as iGaming operators do, are targeted accordingly.

## What we monitor
- Servers, cloud accounts and network traffic
- Sign-ins and privileged access to back-office tools
- Websites and domains: uptime, certificates, DNS changes and defacement
- Vulnerabilities in the software you run
- Backups, to confirm they complete and can be restored

## From alert to action
An alert is only useful if someone acts on it. We tune out the noise, agree with you who is called for which kind of event, and write down the steps to follow, so a 3 a.m. alert has a clear owner and a clear response.

## Does this replace a security audit or a compliance certification?
No. Monitoring shows what is happening now. It supports audits and certifications with evidence, but it does not replace them.

## What you get
- Earlier warning of attacks and outages
- Alerts that reach the right person with context
- A regular report of what happened and what was done about it`,
  },
  {
    slug: 'hardware-support',
    category: SECURITY,
    title: 'Hardware support',
    shortDescription: 'Setup, maintenance and repair for the equipment your team depends on: workstations, servers, networks and office devices.',
    fullDescription: `Hardware support keeps the physical equipment behind your business working: the workstations your teams use, the network that connects them, and the servers and devices in your offices. We set it up, keep an inventory, maintain it and fix it when it fails.

## What we cover
- Workstations, laptops and peripherals
- Office networks, Wi-Fi, firewalls and VPN access
- On-premises servers and storage
- Procurement advice, installation and configuration
- Asset inventory, warranty tracking and replacement planning

## Support that fits shift work
Teams that work around the clock cannot wait until Monday. We agree on response times for each kind of equipment and plan spares for the items that matter most.

## Do you support remote and multi-office teams?
Yes. We manage devices remotely where possible and coordinate on-site work when hands are needed.

## What you get
- Equipment that is documented, patched and ready
- One contact for hardware problems
- Planned replacement instead of emergency purchases`,
  },
  {
    slug: 'ai-machine-learning',
    category: AI,
    title: 'AI and machine learning',
    shortDescription: 'Practical AI for your team: models that classify, predict and summarize, built on your own data and tested before they are trusted.',
    fullDescription: `AI and machine learning let software learn patterns from data instead of following fixed rules. We apply them where they earn their place: tasks with too much data for people to read and too much variation for simple rules.

## Where we use it
- Classifying and routing support tickets, documents and content
- Detecting unusual activity in transactions, traffic or sign-ins
- Forecasting demand, traffic and workload
- Summarizing reports, conversations and research
- Assistants that answer questions from your own documents and data

## How we approach an AI project
1. Start with the decision: what will change if the model is right?
2. Check the data: is there enough, and is it good enough?
3. Build the simplest model that works, and measure it against a clear baseline.
4. Put it into production with monitoring, and keep a person in the loop where mistakes are costly.

## Do we need a data science team to benefit?
No. Many useful applications run on existing models with your data added. We handle the engineering, and we tell you when a simpler method would do the job.

## What you get
- Models measured on your data, with accuracy you can see
- AI features built into the tools your team already uses
- Clear limits on what the system should and should not decide`,
  },
  {
    slug: 'iot-solutions',
    category: AI,
    title: 'IoT solutions',
    shortDescription: 'Connected devices and sensors, with the software that collects their data and turns it into monitoring, alerts and automatic control.',
    fullDescription: `The Internet of Things (IoT) connects physical devices, such as sensors, meters, cameras and controllers, to software that reads their data and acts on it. We design and build complete IoT projects: the devices, the connectivity and the platform behind them.

## What we build
- Environmental monitoring for server rooms and offices: temperature, humidity and power
- Access control and occupancy tracking
- Equipment and asset tracking
- Dashboards and alerts for live device data
- Automatic control: switching, scheduling and responding to events

## From device to dashboard
1. Choose sensors and controllers that suit the environment and the budget.
2. Connect them securely over Wi-Fi, Ethernet or mobile networks.
3. Collect and store the data on a platform you control.
4. Show it in dashboards, and trigger alerts or actions automatically.

## Can you work with devices we already own?
Usually, yes. Most modern devices expose their data through standard protocols. We check what you have before recommending anything new.

## What you get
- Live visibility of physical spaces and equipment
- Alerts before a small problem becomes an outage
- A data history for planning and audits`,
  },
].map(service => ({ ...service, image: `/images/services/${service.slug}.webp` }));

/* --------------------------------------------------------- Homepage content */

const SECTIONS = {
  hero: {
    type: 'hero',
    // Square brackets list the audiences the headline rolls through, in order. See frontend/lib/headline.ts.
    title: 'We build and maintain the systems behind [iGaming companies | marketing agencies | SEO teams | your business].',
    description: 'S3O Labs designs custom software, automation and SEO operations around your requirements, then supports and maintains them after launch. We work with iGaming operators and affiliates, digital marketing agencies and companies in other industries.',
    button: 'Start a project', href: '/contact', secondaryButton: 'See what we do', secondaryHref: '#services',
  },
  about: {
    type: 'text',
    title: 'An engineering partner that builds around the way your team works.',
    description: 'Every company has routine jobs that someone still does by hand, and systems that need looking after once they are live. We take those jobs apart and rebuild them as software, from a single automated report to the full set of systems a company runs on, and we stay to support and maintain what we build. iGaming and digital marketing are the industries we know best, and we bring the same approach to companies in any other field: bring us the requirement and we find the solution.',
  },
  services: {
    type: 'cards',
    // Also the introduction of the Services page.
    title: 'Services that take manual work off your team.',
    description: 'Automation, custom systems, SEO operations, infrastructure and support from one engineering team. We build, support and maintain them around your requirements, for iGaming companies, digital marketing agencies and businesses in other industries.',
  },
  mission: {
    type: 'text',
    title: 'Operations that run on systems, not on late nights.',
    description: 'We want every team we work with to reach the point where routine work happens on its own, the numbers can be trusted, and people spend their time on decisions instead of copy and paste. Our vision is to be the engineering partner that gets companies there, in iGaming, in digital marketing and in every other industry we work with, and stays to keep those systems running.',
  },
  values: {
    type: 'cards',
    title: 'The ideas we build on.',
    description: '',
    cards: [
      card('idea-automate', 'Automate the routine', 'If a task is done the same way every day, software should do it. People are for judgment, not for repetition.'),
      card('idea-process', 'Build around your process', 'Off-the-shelf tools make you work their way. We start from how your team already works and build the system to fit.'),
      card('idea-data', 'Data you can trust', 'One source for every number, with a clear trail of where it came from. Decisions get easier when nobody argues about the data.'),
      card('idea-security', 'Security from the start', 'Access control, monitoring and backups belong in the first version, not in a project for later.'),
    ],
  },
  features: {
    type: 'cards',
    title: 'What we are working towards.',
    description: '',
    cards: [
      card('target-partner', 'One partner for the whole stack', 'Software, infrastructure, SEO tooling and hardware from one team, so nothing falls into the gap between suppliers.'),
      card('target-hours', 'Hours back every week', 'Every project should remove manual work you can measure: reports that build themselves, checks that run on their own, handovers that no longer need a message.'),
      card('target-growth', 'Systems that grow with you', 'What we build for one brand or market should be ready for the next one without starting again.'),
      card('target-partnerships', 'Partnerships that last', 'We aim to stay after launch: monitoring, improving and extending what we built as your business changes.'),
    ],
  },
  process: {
    type: 'cards',
    title: 'How a project runs.',
    description: 'Four steps, each with a clear result.',
    cards: [
      card('step-discover', 'Discover', 'We map how the work is done today: who does what, in which tools, and where time is lost. You get a short written summary of what we found.'),
      card('step-plan', 'Plan', 'We agree on scope, priorities, timeline and cost before any code is written, so you know what you are getting and when.'),
      card('step-build', 'Build', 'We deliver in short cycles with regular demos. You see working software early and can change direction while it is still cheap to do so.'),
      card('step-run', 'Run and improve', 'After launch we monitor, support and extend the system. What we learn in production feeds the next round of improvements.'),
    ],
  },
  cta: {
    type: 'cta',
    title: 'Tell us what slows your team down.',
    description: 'Describe the process, the tool or the problem. We will reply with how we would approach it.',
    button: 'Start a conversation', href: '/contact', secondaryButton: 'See our services', secondaryHref: '/services',
  },
  'about-cta': {
    type: 'cta',
    title: 'Have a process that should run itself?',
    description: 'Tell us how it works today and we will show you how we would automate it.',
    button: 'Start a conversation', href: '/contact', secondaryButton: 'See our services', secondaryHref: '/services',
  },
  projects: { type: 'cards', title: 'Selected work', description: 'A look at systems we have designed and built.' },
  blog: { type: 'text', title: 'Insights', description: 'Notes on automation, SEO operations and running the technology behind a business.' },
  faq: {
    type: 'faq',
    title: 'Questions we hear often.',
    description: 'Straight answers about what we do and how we work.',
    button: 'Ask us directly', href: '/contact',
    cards: [
      card('question-what', 'What does S3O Labs do?', 'S3O Labs is a software engineering company. We build, support and maintain systems for iGaming companies, digital marketing agencies and businesses in other industries. Our work covers process automation, custom software, SEO operations such as expired-domain research and link analysis, social media operations, infrastructure planning, security monitoring, AI and machine learning, IoT and hardware support.'),
      card('question-who', 'Do you only work with iGaming companies?', 'No. iGaming operators and affiliates are one part of our work. We also work with digital marketing agencies and with companies in other industries: we build, support and maintain their systems and run their SEO operations. The method is the same everywhere: if your team repeats a process by hand, we can map it, automate it and keep it running. Send us your requirements and we will tell you plainly whether we can help.'),
      card('question-tools', 'Can you work with the tools and platforms we already use?', 'Yes. We usually start by connecting what you already have, such as your back office, CRM, affiliate platform, analytics and spreadsheets. We integrate through APIs where they exist and build careful workarounds where they do not.'),
      card('question-time', 'How long does a project take?', 'It depends on scope. A single automation is a matter of weeks, while a full custom system is delivered in stages over several months. We agree on a timeline during planning, before development starts.'),
      card('question-security', 'How do you keep our data secure?', 'Security is part of the first version. We limit access to the people who need it, encrypt data in transit and at rest, keep audit logs, and agree with you where data is stored and who can reach it. We can work under your NDA and inside your own infrastructure.'),
      card('question-support', 'Do you provide support after launch?', 'Yes. We offer ongoing monitoring, maintenance and improvement for the systems we build, and we can take over support and maintenance for systems you already run.'),
      card('question-start', 'How do we start?', 'Send us a short description of the process or problem through the contact form. We reply with questions, then propose a scope, a timeline and a cost.'),
    ],
  },
  contact: {
    type: 'cta',
    title: 'Start a conversation.',
    description: 'Tell us what you are working on. A short description is enough to begin, and we will follow up with questions.',
  },
};

/* ------------------------------------------------------------------ Articles */

const ARTICLES = [
  {
    slug: 'how-to-vet-an-expired-domain',
    title: 'How to vet an expired domain before you buy it',
    category: 'SEO operations',
    tags: ['Expired domains', 'Due diligence', 'SEO'],
    image: '/images/insights/how-to-vet-an-expired-domain.webp',
    excerpt: 'Four checks that separate a domain worth owning from one that only looks good in a metrics tool: history, links, risk and value.',
    content: `An expired domain is worth buying when its history, its links and its risk all fit what you plan to publish on it. Authority scores alone do not tell you that. These four checks do, and they take less time than recovering from a bad purchase.

## 1. Read the history first
Look at what the site was in every year it was live, not only at its last version. Archived copies show whether it was a real publication, a thin affiliate page or something that changed hands and topics several times. A domain that has already been repurposed once is a weaker and riskier asset.

## 2. Check the links by hand
Export the referring domains and open the strongest twenty. Ask three questions of each: does the linking page still exist, does the link make sense in context, and is the linking site itself still maintained? Links from pages that were deleted years ago are worth nothing, whatever a tool reports.

## 3. Look for risk
- A sharp drop in indexed pages or visibility before the domain expired
- Anchor text that is mostly commercial keywords
- Links from hacked pages, comment spam or link networks
- A name that includes someone else's trademark
Any one of these is a reason to walk away.

## 4. Decide what it is worth to you
Value depends on fit. A modest domain about the exact topic you cover is worth more than a strong one about something else, because search engines treat unrelated content on a repurposed domain as spam. Set a maximum price before the auction starts and keep to it.

## Keep a record
Write down why each domain was bought or rejected. Six months later, that record is how you learn which signals actually predicted a good purchase.`,
  },
  {
    slug: 'what-to-automate-first-in-an-operations-team',
    title: 'What to automate first in an operations team',
    category: 'Automation',
    tags: ['Process automation', 'Operations', 'Reporting'],
    image: '/images/insights/what-to-automate-first-in-an-operations-team.webp',
    excerpt: 'Start with the task that is frequent, rule-based and checked against another system. In most teams that is a daily report or a reconciliation.',
    content: `Automate the task that is done often, follows fixed rules and can be checked against another source. In most operations teams that describes the daily reports and reconciliations, which is why they are usually the right place to start.

## Three tests for a first automation
- Frequency: it happens every day or every week, so the time saved adds up quickly.
- Rules: two people doing the task would reach the same result.
- Verification: the output can be compared with another system, so you can prove the automation is right.
A task that passes all three is low risk and shows its value within weeks.

## Good first candidates
- The morning report assembled from three or four systems, such as the back office, the CRM and the payment provider
- Reconciling payments, commissions or stock against what another system recorded
- Moving new orders, registrations or leads from one system into another
- Checking that pages, offers and tracking links are live and correct

## What to leave for later
Leave tasks that depend on judgment, change every month or happen a few times a year. They cost more to automate and return less. Automating a process that nobody has agreed on only makes the disagreement faster.

## Run both versions side by side
Keep the manual process going for two or three cycles while the automation runs next to it. Differences at this stage are valuable: they reveal rules that were never written down.

## Measure the result
Record how long the task took before, how long exceptions take now, and how many errors were caught. Those numbers decide what is automated next.`,
  },
  {
    slug: 'security-monitoring-checklist-for-igaming-back-offices',
    title: 'A security monitoring checklist for iGaming back offices',
    category: 'Security',
    tags: ['Security monitoring', 'Back office', 'Checklist'],
    image: '/images/insights/security-monitoring-checklist-for-igaming-back-offices.webp',
    excerpt: 'Seven things every back office should be watching, from privileged sign-ins to backups that have actually been restored.',
    content: `A back office should be monitored for who signs in, what they change and whether the systems behind it are healthy. The seven checks below cover the events that matter most and can be set up with tools most teams already own.

## The checklist
1. Privileged sign-ins. Alert on administrator sign-ins from a new device, a new country or outside working hours.
2. Permission changes. Log every new administrator and every change of role, and review the log each week.
3. Bulk actions. Flag large exports, mass edits and unusual volumes of adjustments.
4. Failed sign-ins. Many failures against one account, or a few against many accounts, both deserve attention.
5. Certificates and domains. Track expiry dates and watch for DNS changes you did not make.
6. Software updates. Know which servers and dependencies are behind on security patches.
7. Backups. Confirm that backups complete, and restore one on a schedule to prove that they work.

## Decide who acts
For each alert, name one person or rota that responds, and write down the first three steps. An alert without an owner is noise.

## Cut the noise early
Too many alerts train people to ignore them. Review every alert type after the first month and remove or tune any that never led to action.

## What monitoring does not do
Monitoring shows what is happening. It does not replace access reviews, penetration tests or the audits that a license may require. Treat it as the evidence that supports them.`,
  },
];

/* --------------------------------------------------------------------- Run */

const areaOf = section => section.module || (section.type === 'hero' ? 'hero' : section.id === 'techstack' ? 'tech-stack' : section.id);

function buildContent(current) {
  const content = upgradeContent(current || { brand: 'S3O Labs', footer: 'Strategy to Software. Solution to Outcome', sections: [] });
  const notes = [];
  for (const [area, { type, cards, ...fields }] of Object.entries(SECTIONS)) {
    let section = content.sections.find(item => areaOf(item) === area);
    if (!section) {
      section = { ...card(area === 'hero' ? 'home' : area, ''), module: area, type, visible: true, cards: [] };
      content.sections.push(section);
      notes.push('add section: ' + area);
    }
    Object.assign(section, fields, { visible: true });
    if (cards) section.cards = structuredClone(cards);
  }
  if (!flag('keep-media')) {
    const hero = content.sections.find(item => areaOf(item) === 'hero');
    const about = content.sections.find(item => areaOf(item) === 'about');
    if (hero.image || (hero.videos || []).some(Boolean)) notes.push('hero: remove the video and photograph so the operations console is shown');
    hero.image = ''; hero.videos = [];
    if (about.image) notes.push('about: remove the photograph');
    about.image = '';
  }
  const stack = content.sections.find(item => areaOf(item) === 'tech-stack');
  if (stack?.visible) { stack.visible = false; notes.push('technology stack: hide (edit the list, then show it again in the admin)'); }
  const testimonials = content.sections.find(item => areaOf(item) === 'testimonials');
  if (testimonials?.visible && testimonials.cards.length && testimonials.cards.every(item => item.isSample)) {
    testimonials.visible = false;
    notes.push('testimonials: hide, because every entry is a sample');
  }
  const ids = new Set();
  for (const item of content.sections.flatMap(section => [section, ...section.cards])) {
    if (ids.has(item.id)) throw new Error('Duplicate content ID: ' + item.id);
    ids.add(item.id);
  }
  if (JSON.stringify(content).length > 100000) throw new Error('Homepage content is larger than the editor allows.');
  return { content, notes };
}

const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);

async function main() {
  const db = new PrismaClient();
  try {
    if (restoreSlug) {
      const backup = await db.page.findUnique({ where: { slug: restoreSlug } });
      if (!backup || !/^home-backup-/.test(restoreSlug)) throw new Error('No saved homepage named ' + restoreSlug + '.');
      await db.page.update({ where: { slug: 'home' }, data: { seo: backup.seo } });
      console.log('Homepage content restored from ' + restoreSlug + '. Services and articles were not changed.');
      return;
    }

    const home = await db.page.findUnique({ where: { slug: 'home' } });
    const { content, notes } = buildContent(home?.seo);
    const slugs = SERVICES.map(service => service.slug);
    const existing = await db.service.findMany({ where: { slug: { in: slugs } }, select: { slug: true } });
    const others = await db.service.findMany({ where: { slug: { notIn: slugs }, status: 'PUBLISHED' }, select: { slug: true, title: true } });
    const known = new Set(existing.map(service => service.slug));

    console.log((apply ? 'Applying' : 'Dry run (add --apply to write)') + '\n');
    console.log('Homepage: update ' + Object.keys(SECTIONS).join(', '));
    for (const note of notes) console.log('  - ' + note);
    console.log('\nServices: ' + slugs.filter(slug => !known.has(slug)).length + ' to add, ' + known.size + ' to update');
    if (others.length) {
      console.log((flag('retire-other-services') ? '  Set to draft: ' : '  Left published (add --retire-other-services to set them to draft): ') + others.map(service => service.slug).join(', '));
    }
    if (flag('with-articles')) console.log('\nArticles: ' + ARTICLES.map(article => article.slug).join(', '));
    if (!apply) return;

    const backupSlug = 'home-backup-' + stamp();
    await db.$transaction(async tx => {
      if (home) {
        await tx.page.create({ data: { slug: backupSlug, title: 'Homepage before services content', status: 'DRAFT', seo: home.seo ?? {} } });
        await tx.page.update({ where: { slug: 'home' }, data: { seo: content, status: 'PUBLISHED' } });
      } else {
        await tx.page.create({ data: { slug: 'home', title: 'Home', status: 'PUBLISHED', seo: content } });
      }
      // The public list is ordered newest first, so creation times set the catalogue order.
      const base = Date.UTC(2027, 0, 1, 12, 0, 0);
      for (const [index, service] of SERVICES.entries()) {
        const data = { ...service, status: 'PUBLISHED', createdAt: new Date(base - index * 60000) };
        await tx.service.upsert({ where: { slug: service.slug }, create: data, update: data });
      }
      if (flag('retire-other-services')) await tx.service.updateMany({ where: { slug: { notIn: slugs }, status: 'PUBLISHED' }, data: { status: 'DRAFT' } });
      if (flag('with-articles')) {
        for (const [index, article] of ARTICLES.entries()) {
          const publishedAt = new Date(base - index * 7 * 86400000);
          const data = { ...article, status: 'PUBLISHED', publishedAt, createdAt: publishedAt };
          await tx.blogPost.upsert({ where: { slug: article.slug }, create: data, update: data });
        }
      }
    });
    console.log('\nDone.' + (home ? ' The previous homepage was saved as "' + backupSlug + '".\nRestore it with: node prisma/services-site-content.cjs --restore=' + backupSlug : ''));
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
