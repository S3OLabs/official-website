// Initial content belongs in the database. Public components never fall back to it.
const card = (id, title, description = '', extra = {}) => ({ id, title, description, image: '', button: '', href: '', ...extra });
const section = (id, type, title, description = '', cards = [], extra = {}) => ({ ...card(id, title, description), module: id, type, visible: true, cards, ...extra });
const DEFAULT_SECTIONS = [
  section('statistics', 'cards', 'Company statistics', 'Confirm your company figures before making this section visible.', [
    card('stat-projects', '150+', 'Projects delivered'), card('stat-clients', '50+', 'Clients worldwide'),
    card('stat-years', '12+', 'Years in business'), card('stat-uptime', '99.9%', 'Uptime guaranteed'),
  ], { visible: false }),
  section('features', 'cards', 'What sets us apart', '', [
    card('feature-teams', 'Dedicated teams', 'Engineers and designers focused on your project.'),
    card('feature-agile', 'Agile delivery', 'Regular demos and clear milestones throughout development.'),
    card('feature-security', 'Security by design', 'Security considerations throughout design, engineering and deployment.'),
    card('feature-support', 'Ongoing support', 'Maintenance and support to keep your software running smoothly.'),
  ]),
  section('mission', 'text', 'Why we exist', 'We believe every business deserves software that is reliable, beautiful, and built to last. Our mission is to bridge the gap between ambitious ideas and world-class technology — empowering companies to move faster, serve better, and grow without limits.'),
  section('values', 'cards', 'What we stand for', '', [
    card('value-results', 'Results-driven', 'Every line of code is tied to a measurable business outcome.'),
    card('value-innovation', 'Innovation first', 'Practical technology choices that fit your goals.'),
    card('value-partnership', 'Client partnership', 'We treat your goals as our own and build relationships that last beyond the project.'),
    card('value-transparency', 'Transparency', 'Open communication, honest timelines, and no surprises.'),
  ]),
  section('process', 'cards', 'How we work', '', [
    card('process-discovery', 'Discovery', 'We learn your business, users, and goals to define clear requirements and a technical roadmap.'),
    card('process-design', 'Design', 'UX research, wireframes, and high-fidelity prototypes validated with your stakeholders.'),
    card('process-development', 'Development', 'Agile sprints with continuous integration, code reviews, and regular demos.'),
    card('process-delivery', 'Delivery', 'Launch, monitoring, performance tuning, and ongoing support to keep you growing.'),
  ]),
  section('cta', 'cta', 'Ready to transform your business?', "Let's talk about how S3O Labs can help you build, scale, and succeed with technology.", [], { button: 'Get in touch', href: '/#contact', secondaryButton: 'See our work', secondaryHref: '/projects' }),
  section('about-cta', 'cta', 'Ready to work with us?', "Let's talk about how S3O Labs can help you build, scale, and succeed with technology.", [], { button: 'Get in touch', href: '/#contact', secondaryButton: 'See our work', secondaryHref: '/projects' }),
  section('projects', 'cards', 'Featured work', 'Explore the products and experiences we bring to life.'),
  section('blog', 'text', 'Thinking forward.', 'Stories, lessons and ideas from our work in technology.'),
  section('tech-stack', 'techstack', 'Our Technology Stack', 'Technologies we use to build software', ['React', 'Next.js', 'Node.js', 'TypeScript', 'PostgreSQL', 'Docker', 'AWS', 'Python', 'Kubernetes', 'GraphQL', 'MongoDB', 'Redis', 'Tailwind CSS', 'Flutter'].map((name, index) => card('technology-' + index, name)), { visible: false }),
  section('faq', 'faq', 'Frequently Asked Questions', 'Everything you need to know about working with us', [
    card('faq-industries', 'What industries do you work with?', 'We work with businesses across a range of industries. Contact us to discuss your domain, requirements and goals.'),
    card('faq-timelines', 'How long does a typical project take?', 'Timelines depend on scope and complexity. We agree a roadmap and milestones during discovery.'),
    card('faq-support', 'Do you offer ongoing support and maintenance?', 'We can plan ongoing maintenance, improvements and support around your needs.'),
    card('faq-process', 'What is your development process?', 'We use an iterative process with regular planning, development, testing and demos.'),
    card('faq-teams', 'Can you work with our existing team?', 'We can collaborate with your existing team or provide a dedicated project team.'),
    card('faq-communication', 'How do you handle project communication?', 'We agree communication channels, reporting and review meetings at the start of your project.'),
  ], { visible: false, button: 'Ask us directly', href: '/#contact' }),
];

function upgradeContent(original) {
  const content = structuredClone(original);
  if ((content.contentVersion || 0) >= 2) return content;
  const aliases = section => section.module || (section.type === 'hero' ? 'hero' : section.id === 'techstack' ? 'tech-stack' : section.id);
  for (const item of content.sections) {
    item.module = aliases(item);
    if (['hero', 'about', 'services', 'contact', 'cta', 'about-cta', 'mission', 'projects', 'blog'].includes(item.module)) item.cards = [];
    if (item.module === 'hero') {
      item.image ||= '/images/hero-team.jpg';
      item.videos ??= ['/videos/hero-bg.mp4', '/videos/hero-bg-2.mp4', '/videos/hero-bg-3.mp4'];
      item.autoplay ??= true;
      const primaryServices = ['#services', '/#services', '/services'].includes(item.href);
      item.secondaryButton ??= primaryServices ? '' : 'Explore services'; item.secondaryHref ??= primaryServices ? '' : '/services';
    }
    if (item.module === 'about') item.image ||= '/images/office-modern.jpg';
  }
  for (const item of DEFAULT_SECTIONS) if (!content.sections.some(existing => aliases(existing) === item.module)) content.sections.push(structuredClone(item));
  content.contactEmail ??= ''; content.contactPhone ??= ''; content.contactAddress ??= ''; content.responseTime ??= 'Within 24 hours';
  content.social ??= {};
  content.contentVersion = 2;
  delete content.motion;
  return content;
}
module.exports = { DEFAULT_SECTIONS, upgradeContent };
