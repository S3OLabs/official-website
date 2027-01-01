// Prepare the supplied artwork for the web without changing its colours or design.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const frontend = path.resolve(__dirname, '..');
const originals = path.join(frontend, 'assets', 'brand');
const output = path.join(frontend, 'public', 'brand');

function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    header[entry] = size;
    header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(image => image.png)]);
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  const icon = await sharp(path.join(originals, 's3olabs-icon.png')).trim().toBuffer();
  await sharp(icon).resize({ height: 256 }).webp({ quality: 95, alphaQuality: 100 }).toFile(path.join(output, 's3olabs-icon.webp'));
  await sharp(icon).resize({ height: 768 }).webp({ quality: 95, alphaQuality: 100 }).toFile(path.join(output, 's3olabs-icon-large.webp'));
  // The full width, and two smaller copies for the sizes the logos are shown at (see BrandLogo.tsx).
  for (const name of ['wordmark', 'full']) {
    for (const width of [1200, 720, 480]) {
      await sharp(path.join(originals, `s3olabs-${name}.png`))
        .trim()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 95, alphaQuality: 100 })
        .toFile(path.join(output, `s3olabs-${name}${width === 1200 ? '' : '-' + width}.webp`));
    }
  }

  async function square(size, background = { r: 0, g: 0, b: 0, alpha: 0 }) {
    const padding = Math.max(1, Math.round(size * 0.08));
    return sharp(icon)
      .resize(size - padding * 2, size - padding * 2, { fit: 'contain', background })
      .extend({ top: padding, right: padding, bottom: padding, left: padding, background })
      .png()
      .toBuffer();
  }

  const images = [];
  for (const size of [16, 32, 48]) images.push({ size, png: await square(size) });
  await fs.writeFile(path.join(frontend, 'app', 'favicon.ico'), ico(images));
  await fs.writeFile(path.join(frontend, 'app', 'icon.png'), await square(192));
  const apple = await square(180);
  await sharp(apple).flatten({ background: '#0b0f1a' }).toFile(path.join(frontend, 'app', 'apple-icon.png'));
  console.log('Prepared the three official logos, favicon, app icon and Apple touch icon.');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
