const { PrismaClient } = require('@prisma/client');
const { randomUUID } = require('crypto');
const db = new PrismaClient();

async function main() {
  // === SERVICES ===
  const services = [
    {
      slug: 'custom-software-development',
      title: 'Custom Software Development',
      shortDescription: 'Bespoke software solutions engineered around your unique business processes, workflows, and goals.',
      fullDescription: 'Every business is different, and off-the-shelf software rarely fits perfectly. Our custom software development service delivers tailored solutions that align precisely with your operations.\n\nWe start with deep discovery — understanding your workflows, pain points, and growth plans. Then we architect, build, and deploy software that streamlines operations, reduces manual effort, and scales with your business.\n\nFrom enterprise resource planning systems to internal tools and customer-facing platforms, we handle the full lifecycle: requirements analysis, UI/UX design, development, testing, deployment, and ongoing maintenance.\n\nOur tech stack includes Node.js, Python, .NET, React, Angular, and cloud-native architectures on AWS, Azure, and GCP.',
      category: 'Development',
      image: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'web-application-development',
      title: 'Web Application Development',
      shortDescription: 'Modern, responsive web applications built with cutting-edge frameworks for speed, security, and scale.',
      fullDescription: 'We build web applications that deliver exceptional user experiences across every device and browser. Whether you need a customer portal, SaaS platform, e-commerce solution, or internal dashboard, our team delivers production-ready applications.\n\nOur frontend expertise spans React, Next.js, Angular, and Vue.js, paired with robust backend systems using Node.js, NestJS, Python, and Go.\n\nEvery application we build is optimized for performance, accessibility, and SEO. We implement progressive web app capabilities, server-side rendering, and edge caching to ensure your users get the fastest possible experience.\n\nSecurity is built in from day one with OAuth 2.0, role-based access control, data encryption, and regular security audits.',
      category: 'Development',
      image: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'mobile-app-development',
      title: 'Mobile App Development',
      shortDescription: 'Native and cross-platform mobile apps for iOS and Android that keep your customers connected.',
      fullDescription: 'Mobile is where your customers are. We build mobile applications that feel native, perform flawlessly, and drive engagement.\n\nOur mobile development covers React Native and Flutter for cross-platform efficiency, as well as native Swift and Kotlin development when platform-specific performance is critical.\n\nWe handle every aspect: UX research, interface design, API integration, push notifications, offline capabilities, biometric authentication, and app store optimization.\n\nPost-launch, we provide ongoing support including performance monitoring, crash reporting, OS update compatibility, and feature iterations based on user feedback.',
      category: 'Development',
      image: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'cloud-devops',
      title: 'Cloud & DevOps',
      shortDescription: 'Cloud infrastructure, automated deployments, and monitoring to keep your applications running at peak performance.',
      fullDescription: 'Modern software demands modern infrastructure. Our Cloud & DevOps services ensure your applications are reliable, scalable, and cost-efficient.\n\nWe design and implement cloud architectures on AWS, Azure, and Google Cloud Platform, using Infrastructure as Code tools like Terraform and Pulumi.\n\nOur CI/CD pipelines automate building, testing, and deploying your code, reducing release cycles from weeks to hours. We implement GitOps workflows, blue-green deployments, and canary releases.\n\nMonitoring and observability are core to what we deliver — Prometheus, Grafana, and Datadog for comprehensive logging, metrics, and alerting.',
      category: 'Infrastructure',
      image: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'ui-ux-design',
      title: 'UI/UX Design',
      shortDescription: 'User-centered design that turns complex workflows into intuitive, beautiful digital experiences.',
      fullDescription: 'Great software starts with great design. Our UI/UX team creates interfaces that users love and businesses depend on.\n\nWe begin every engagement with research — user interviews, journey mapping, and competitive analysis. Our design process moves through wireframes, interactive prototypes, and high-fidelity mockups, with user testing at every stage.\n\nWe specialize in complex B2B interfaces, data-heavy dashboards, and enterprise applications where clarity and efficiency are paramount.\n\nDeliverables include Figma design files, interactive prototypes, design systems, style guides, and developer-ready specifications.',
      category: 'Design',
      image: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'consulting-strategy',
      title: 'Technology Consulting & Strategy',
      shortDescription: 'Expert guidance on technology decisions, architecture, and digital transformation initiatives.',
      fullDescription: 'Making the right technology decisions early saves millions later. Our consulting practice helps businesses navigate the complex technology landscape with confidence.\n\nWe provide architecture reviews, technology audits, and strategic roadmaps that align your technical capabilities with business objectives.\n\nOur consulting covers technology stack selection, system architecture design, API strategy, data architecture, security assessment, and team structure optimization.\n\nEvery recommendation is grounded in practical experience delivering production systems, not theoretical frameworks.',
      category: 'Strategy',
      image: '',
      status: 'PUBLISHED',
    },
  ];

  for (const s of services) {
    await db.service.upsert({ where: { slug: s.slug }, create: s, update: s });
  }
  console.log(`Created ${services.length} services`);

  // === PROJECTS ===
  const projects = [
    {
      slug: 'finpay-digital-banking',
      name: 'FinPay Digital Banking Platform',
      overview: 'A complete digital banking platform serving over 200,000 users with real-time transactions, multi-currency wallets, and regulatory compliance across three markets.\n\nWe built the entire platform from scratch — a React Native mobile app, a Next.js web portal, and a microservices backend running on Kubernetes. The system processes over 50,000 transactions daily with 99.99% uptime.\n\nKey features include biometric authentication, instant P2P transfers, bill payments, virtual cards, and a real-time fraud detection engine powered by machine learning.',
      technologies: ['React Native', 'Next.js', 'Node.js', 'Kubernetes', 'PostgreSQL', 'Redis', 'AWS'],
      category: 'Fintech',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'medconnect-healthcare',
      name: 'MedConnect Healthcare Platform',
      overview: 'A HIPAA-compliant telemedicine and patient management platform connecting 500+ healthcare providers with patients across rural and urban clinics.\n\nThe platform features real-time video consultations, electronic health records, appointment scheduling, prescription management, and a patient mobile app.\n\nWe designed the architecture for healthcare-grade security — end-to-end encryption, audit logging, role-based access control, and SOC 2 compliance.',
      technologies: ['React', 'NestJS', 'TypeScript', 'Docker', 'PostgreSQL', 'WebRTC', 'Azure'],
      category: 'Healthcare',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'logistix-fleet-management',
      name: 'Logistix Fleet Management System',
      overview: 'An end-to-end fleet management and logistics optimization platform used by a national delivery company to manage 1,200+ vehicles and 3,000 daily routes.\n\nThe system provides real-time GPS tracking, route optimization using AI, driver performance analytics, fuel management, and maintenance scheduling.\n\nThe route optimization engine reduced fuel costs by 18% and delivery times by 23% in the first quarter after deployment.',
      technologies: ['React', 'Flutter', 'Python', 'FastAPI', 'MongoDB', 'Redis', 'Google Cloud'],
      category: 'Logistics',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'eduverse-learning-platform',
      name: 'EduVerse Learning Platform',
      overview: 'A comprehensive online learning platform supporting 50,000+ students with live classes, interactive courses, assessments, and AI-powered personalized learning paths.\n\nWe developed the platform with a Next.js frontend, a microservices backend, and a real-time collaboration engine for live classrooms supporting up to 500 concurrent participants.\n\nFeatures include adaptive learning algorithms, automated grading, plagiarism detection, progress analytics, and gamification.',
      technologies: ['Next.js', 'Node.js', 'Python', 'WebSocket', 'PostgreSQL', 'AWS', 'OpenAI'],
      category: 'EdTech',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'greentrack-sustainability',
      name: 'GreenTrack ESG Dashboard',
      overview: 'A sustainability reporting and ESG analytics platform helping enterprises track, measure, and report their environmental impact across global operations.\n\nThe dashboard aggregates data from IoT sensors, utility providers, and supply chain partners to provide real-time carbon footprint tracking.\n\nWe built automated reporting pipelines that generate GRI, SASB, and TCFD-compliant reports, reducing the reporting cycle from months to days.',
      technologies: ['React', 'D3.js', 'Python', 'Django', 'TimescaleDB', 'Kafka', 'GCP'],
      category: 'Enterprise',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
    {
      slug: 'shopstack-ecommerce',
      name: 'ShopStack E-Commerce Engine',
      overview: 'A headless e-commerce platform powering 30+ online stores with a unified backend, handling $12M+ in annual transactions.\n\nWe architected a composable commerce solution with a GraphQL API layer, enabling brands to build unique storefronts while sharing inventory and fulfillment infrastructure.\n\nThe recommendation engine increased average order value by 32%.',
      technologies: ['Next.js', 'GraphQL', 'Node.js', 'Redis', 'PostgreSQL', 'Stripe', 'AWS'],
      category: 'E-Commerce',
      image: '',
      url: '',
      status: 'PUBLISHED',
    },
  ];

  for (const p of projects) {
    await db.project.upsert({ where: { slug: p.slug }, create: p, update: p });
  }
  console.log(`Created ${projects.length} projects`);

  // === BLOG POSTS ===
  const posts = [
    {
      slug: 'why-custom-software-beats-off-the-shelf',
      title: 'Why Custom Software Beats Off-the-Shelf Solutions in 2027',
      excerpt: 'Off-the-shelf software forces your business to adapt to its limitations. Custom software adapts to you.',
      content: 'Every growing business eventually faces the same question: should we keep stretching off-the-shelf tools, or invest in custom software that fits our exact needs?\n\nThe answer depends on where you are and where you are headed. But for businesses with unique processes, competitive advantages tied to technology, or scaling challenges that generic tools cannot handle, custom software is not a luxury — it is a strategic necessity.\n\nOff-the-shelf tools are designed for the average use case. They work well initially, but as your business grows, you find yourself building workarounds, paying for features you do not need, and missing features you desperately want.\n\nCustom software eliminates these compromises. It is built around your workflows, your data models, and your users. It scales exactly the way your business scales.\n\nThe total cost of ownership often surprises people. While the upfront investment is higher, custom software eliminates recurring license fees, reduces the integration tax of connecting multiple tools, and dramatically improves team productivity.\n\nThe key is choosing the right partner — one who invests in understanding your business before writing a single line of code.',
      category: 'Engineering',
      tags: ['Custom Software', 'Business Strategy', 'Technology'],
      image: '',
      status: 'PUBLISHED',
      publishedAt: new Date('2027-01-01'),
    },
    {
      slug: 'microservices-vs-monolith-2027',
      title: 'Microservices vs Monolith: Making the Right Architecture Choice',
      excerpt: 'The microservices vs monolith debate is not about which is better — it is about which is right for your team and stage of growth.',
      content: 'We have seen too many startups begin with a microservices architecture because it seems like the modern thing to do, only to drown in operational complexity before they find product-market fit.\n\nAt S3O Labs, we recommend starting with a well-structured monolith and evolving toward microservices as your team and traffic grow.\n\nA monolith is not a ball of mud. A well-architected monolith has clear module boundaries, separated concerns, and can be deployed with a single pipeline. For teams under 20 engineers, it offers dramatically simpler development, testing, and debugging.\n\nMicroservices shine when you have distinct scaling requirements, when multiple teams need to deploy independently, or when different services have fundamentally different technology needs.\n\nOur approach: define service boundaries early, build them as modules within a monolith, and extract them into independent services when the operational benefits outweigh the complexity costs.',
      category: 'Architecture',
      tags: ['Microservices', 'Architecture', 'Backend', 'DevOps'],
      image: '',
      status: 'PUBLISHED',
      publishedAt: new Date('2026-12-20'),
    },
    {
      slug: 'building-secure-applications-from-day-one',
      title: 'Building Secure Applications from Day One',
      excerpt: 'Security is not a feature you add later. It is a practice you embed into every phase of development.',
      content: 'Security breaches are not just technical failures — they are business-ending events. The average cost of a data breach exceeded $4.5 million in 2026.\n\nAt S3O Labs, security is woven into every stage of our development process.\n\nIt starts with threat modeling during the design phase. Before we write code, we map out potential attack vectors, identify sensitive data flows, and establish security requirements.\n\nDuring development, we follow secure coding practices: parameterized queries, output encoding, proper authentication and authorization at every API endpoint, and encryption for data at rest and in transit.\n\nOur CI/CD pipelines include automated security scanning — static analysis, dependency vulnerability checks, and container image scanning.\n\nWe conduct regular penetration testing and maintain incident response plans for every application we build.\n\nThe result: zero security breaches across all applications we have built and maintain.',
      category: 'Security',
      tags: ['Security', 'Best Practices', 'DevSecOps'],
      image: '',
      status: 'PUBLISHED',
      publishedAt: new Date('2026-12-15'),
    },
    {
      slug: 'ai-powered-features-practical-guide',
      title: 'Adding AI-Powered Features to Your Product: A Practical Guide',
      excerpt: 'A practical framework for identifying where AI adds real value to your product — and where it does not.',
      content: 'The hype around AI has led many product teams to ask the wrong question. Instead of asking how can we use AI, the right question is where does AI solve a real user problem better than traditional approaches?\n\nHere are the areas where we see AI delivering the most value in 2027:\n\nIntelligent search and discovery. AI-powered search understands intent, not just keywords.\n\nPersonalization engines. Recommendation systems that learn from user behavior to surface relevant content and products.\n\nDocument processing and extraction. Turning unstructured documents into structured data — invoices, contracts, medical records.\n\nPredictive analytics. Using historical data to forecast demand, identify churn risk, or flag anomalies.\n\nConversational interfaces. AI assistants that handle customer queries and guide users through complex workflows.\n\nThe anti-pattern: using AI for things that simple rules handle perfectly well. Not every feature needs a neural network.',
      category: 'AI & Innovation',
      tags: ['AI', 'Machine Learning', 'Product Strategy', 'Innovation'],
      image: '',
      status: 'PUBLISHED',
      publishedAt: new Date('2026-12-10'),
    },
    {
      slug: 'scaling-from-zero-to-million-users',
      title: 'Scaling from Zero to a Million Users: Lessons Learned',
      excerpt: 'Architecture decisions and practices that make the difference when scaling from launch to millions of users.',
      content: 'Scaling a product from zero to a million users is not a single engineering challenge — it is a series of different challenges at different stages.\n\nAt launch (0 to 10K users), your priority is speed of iteration. Use a managed database, deploy to a PaaS, and focus on finding product-market fit.\n\nAt 10K to 100K users, you will hit your first real bottlenecks. Add caching with Redis, optimize database queries, add connection pooling, and implement a CDN.\n\nAt 100K to 500K users, you need horizontal scaling. Stateless application servers behind a load balancer, read replicas, asynchronous processing for non-critical tasks, and proper observability.\n\nAt 500K to 1M+ users, architecture decisions matter deeply. Database sharding, event-driven patterns, multi-region deployment, or extracting hot-path services.\n\nThe thread through every stage: measure before you optimize, optimize the biggest bottleneck first, and never sacrifice reliability for performance.',
      category: 'Engineering',
      tags: ['Scaling', 'Architecture', 'Performance', 'Cloud'],
      image: '',
      status: 'PUBLISHED',
      publishedAt: new Date('2026-12-05'),
    },
  ];

  for (const p of posts) {
    await db.blogPost.upsert({ where: { slug: p.slug }, create: p, update: p });
  }
  console.log(`Created ${posts.length} blog posts`);

  // === TEAM MEMBERS ===
  const team = [
    { name: 'Nisal Fernando', role: 'Founder & CEO', sortOrder: 1 },
    { name: 'Kavinda Perera', role: 'CTO & Lead Architect', sortOrder: 2 },
    { name: 'Sachini De Silva', role: 'Head of Design', sortOrder: 3 },
    { name: 'Tharindu Jayawardena', role: 'Senior Full-Stack Engineer', sortOrder: 4 },
    { name: 'Dilini Wickramasinghe', role: 'Project Manager', sortOrder: 5 },
    { name: 'Ravindu Bandara', role: 'DevOps Engineer', sortOrder: 6 },
  ];

  for (const t of team) {
    const existing = await db.teamMember.findFirst({ where: { name: t.name } });
    if (!existing) {
      await db.teamMember.create({ data: { ...t, image: '', visible: true } });
    }
  }
  console.log(`Created ${team.length} team members`);

  console.log('\nAll data populated successfully!');
}

main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
