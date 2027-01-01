const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

async function main() {
  // Update project images
  const projectImages = {
    'finpay-digital-banking': 'https://images.unsplash.com/photo-1551650975-87deedd944c3?w=1200&q=80',
    'medconnect-healthcare': 'https://images.unsplash.com/photo-1504439468489-c8920d796a29?w=1200&q=80',
    'logistix-fleet-management': 'https://images.unsplash.com/photo-1578575437130-527eed3abbec?w=1200&q=80',
    'eduverse-learning-platform': 'https://images.unsplash.com/photo-1588912914074-b93851ff14b8?w=1200&q=80',
    'greentrack-sustainability': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80',
    'shopstack-ecommerce': 'https://images.unsplash.com/photo-1612103198005-b238154f4590?w=1200&q=80',
  };

  for (const [slug, image] of Object.entries(projectImages)) {
    await db.project.update({ where: { slug }, data: { image } });
  }
  console.log(`Updated ${Object.keys(projectImages).length} project images`);

  // Update blog post images
  const blogImages = {
    'why-custom-software-beats-off-the-shelf': 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=80',
    'microservices-vs-monolith-2027': 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=1200&q=80',
    'building-secure-applications-from-day-one': 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&q=80',
    'ai-powered-features-practical-guide': 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&q=80',
    'scaling-from-zero-to-million-users': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80',
  };

  for (const [slug, image] of Object.entries(blogImages)) {
    await db.blogPost.update({ where: { slug }, data: { image } });
  }
  console.log(`Updated ${Object.keys(blogImages).length} blog post images`);

  console.log('All images added!');
}

main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
