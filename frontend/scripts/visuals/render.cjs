// Renders the interface concepts used on the services pages, the article covers and the share image.
//
//   node frontend/scripts/visuals/render.cjs            render everything
//   node frontend/scripts/visuals/render.cjs domains    render only names that contain "domains"
//   node frontend/scripts/visuals/render.cjs --sizes    only rebuild the smaller copies (no browser needed)
//
// Rendering needs a Chromium-based browser (set CHROME_PATH if it is not found) and an internet
// connection for the fonts. Nothing here runs as part of the website build: the results are committed.
//
// Every picture is also saved in smaller widths (name.w480.webp, name.w960.webp) so phones and
// thumbnails do not download the full size. lib/pictureWidths.json lists what exists; the website
// reads it to offer those files to the browser.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const sharp = require('sharp');
const { page } = require('./kit.cjs');
const screens = require('./screens.cjs');

const frontend = path.resolve(__dirname, '../..');
const brandIcon = 'file:///' + path.join(frontend, 'public/brand/s3olabs-icon.webp').replace(/\\/g, '/');
const findChrome = () => [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(file => file && fs.existsSync(file));

let tmp;
async function capture(name, html, [width, height]) {
  const chrome = findChrome();
  if (!chrome) throw new Error('No Chromium-based browser found. Set CHROME_PATH to its executable.');
  tmp ??= fs.mkdtempSync(path.join(os.tmpdir(), 's3o-visuals-'));
  const file = path.join(tmp, name + '.html');
  const shot = path.join(tmp, name + '.png');
  fs.writeFileSync(file, html);
  // The window is taller than the picture because the browser keeps part of it for itself; the extra is cropped.
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${width},${height + 200}`, '--virtual-time-budget=9000', '--default-background-color=0b0d1cff', `--screenshot=${shot}`, 'file:///' + file.replace(/\\/g, '/')], { stdio: 'ignore' });
  return sharp(shot).extract({ left: 0, top: 0, width, height });
}

// name: [screen function, output folder, optional view]
const SERVICE_SCREENS = {
  'process-automation': screens.processAutomation,
  'automated-systems': screens.automatedSystems,
  'custom-systems-development': screens.customSystems,
  'organization-management': screens.organizationManagement,
  'expired-domain-management': screens.expiredDomains,
  'seo-link-intelligence': screens.linkIntelligence,
  'social-media-operations': screens.socialOperations,
  'infrastructure-process-planning': screens.infrastructurePlanning,
  'project-management': screens.projectManagement,
  'security-monitoring': screens.securityMonitoring,
  'hardware-support': screens.hardwareSupport,
  'ai-machine-learning': screens.machineLearning,
  'iot-solutions': screens.iotSolutions,
};
const COVERS = {
  'how-to-vet-an-expired-domain': [screens.expiredDomains, { x: -620, y: -250, scale: 1.42 }],
  'what-to-automate-first-in-an-operations-team': [screens.processAutomation, { x: -330, y: -170, scale: 1.5 }],
  'security-monitoring-checklist-for-igaming-back-offices': [screens.securityMonitoring, { x: -250, y: -330, scale: 1.45 }],
};

// Smaller copies of every picture, made from the full-size file, and the list the website reads.
const WIDTHS = [480, 960];
const FOLDERS = ['images/services', 'images/insights'];
async function smallerCopies(wanted) {
  const list = {};
  for (const folder of FOLDERS) {
    const dir = path.join(frontend, 'public', folder);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      if (!file.endsWith('.webp') || /\.w\d+\.webp$/.test(file)) continue;
      const full = path.join(dir, file);
      const { width } = await sharp(full).metadata();
      const widths = WIDTHS.filter(value => value < width);
      for (const value of widths) {
        const target = full.replace(/\.webp$/, `.w${value}.webp`);
        if (!wanted(file) && fs.existsSync(target)) continue;
        const info = await sharp(full).resize({ width: value }).webp({ quality: 82, effort: 6 }).toFile(target);
        console.log(path.relative(frontend, target).replace(/\\/g, '/'), Math.round(info.size / 1024) + ' kB');
      }
      list[`/${folder}/${file}`] = [...widths, width];
    }
  }
  const lines = Object.entries(list).map(([name, widths]) => `  ${JSON.stringify(name)}: ${JSON.stringify(widths)}`);
  fs.writeFileSync(path.join(frontend, 'lib/pictureWidths.json'), '{\n' + lines.join(',\n') + '\n}\n');
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.find(value => !value.startsWith('--'));
  const wanted = name => !only || name.includes(only);
  if (args.includes('--sizes')) return smallerCopies(wanted);
  const jobs = [];
  for (const [name, screen] of Object.entries(SERVICE_SCREENS)) if (screen && wanted(name)) jobs.push({ name, screen, view: {}, size: [1600, 1200], out: `public/images/services/${name}.webp` });
  for (const [name, [screen, view]] of Object.entries(COVERS)) if (screen && wanted(name)) jobs.push({ name: 'cover-' + name, screen, view, size: [1600, 1000], out: `public/images/insights/${name}.webp` });
  for (const job of jobs) {
    const spec = job.screen();
    const html = page({ ...spec, nav: screens.NAV, brandIcon, view: job.view, size: job.size }).replace('</style>', (spec.css || '') + '</style>');
    const target = path.join(frontend, job.out);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const info = await (await capture(job.name, html, job.size)).webp({ quality: 84, effort: 6 }).toFile(target);
    console.log(job.out, Math.round(info.size / 1024) + ' kB');
  }
  if (wanted('share') && screens.shareImage) {
    const target = path.join(frontend, 'public/images/share.png');
    const info = await (await capture('share', screens.shareImage({ frontend }), [1200, 630])).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(target);
    console.log('public/images/share.png', Math.round(info.size / 1024) + ' kB');
  }
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  await smallerCopies(wanted);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
