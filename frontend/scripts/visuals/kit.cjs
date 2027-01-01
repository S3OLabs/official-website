// Building blocks for the interface concepts: one shared look, expressed as small HTML helpers.
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const ICONS = {
  grid: '<rect x="2" y="2" width="6" height="6" rx="1.5"/><rect x="10" y="2" width="6" height="6" rx="1.5"/><rect x="2" y="10" width="6" height="6" rx="1.5"/><rect x="10" y="10" width="6" height="6" rx="1.5"/>',
  list: '<path d="M3 5h12M3 9h12M3 13h8"/>',
  bars: '<path d="M4 15V9M9 15V4M14 15v-8"/>',
  shield: '<path d="M9 1.8l5.6 2v4.3c0 3.5-2.3 6.1-5.6 7.6-3.3-1.5-5.6-4.1-5.6-7.6V3.8z"/>',
  clock: '<circle cx="9" cy="9" r="6.6"/><path d="M9 5.2V9l2.6 1.7"/>',
  nodes: '<circle cx="4" cy="9" r="2.1"/><circle cx="14" cy="4.4" r="2.1"/><circle cx="14" cy="13.6" r="2.1"/><path d="M6 8.1l6-2.8M6 9.9l6 2.8"/>',
  globe: '<circle cx="9" cy="9" r="6.6"/><path d="M2.4 9h13.2M9 2.4c2 2 2.9 4.2 2.9 6.6S11 13.6 9 15.6C7 13.6 6.1 11.4 6.1 9S7 4.4 9 2.4z"/>',
  users: '<circle cx="6.6" cy="6.2" r="2.6"/><path d="M1.8 15c.4-2.7 2.3-4.2 4.8-4.2s4.4 1.5 4.8 4.2"/><path d="M12 3.9a2.5 2.5 0 010 4.7M13.6 11c1.5.6 2.4 1.9 2.7 4"/>',
  chip: '<rect x="4.5" y="4.5" width="9" height="9" rx="1.6"/><path d="M7 2v2.5M11 2v2.5M7 13.5V16M11 13.5V16M2 7h2.5M2 11h2.5M13.5 7H16M13.5 11H16"/>',
  calendar: '<rect x="2.5" y="3.5" width="13" height="12" rx="2"/><path d="M2.5 7.5h13M6 2v3M12 2v3"/>',
  link: '<path d="M7.6 10.4a3.3 3.3 0 004.7 0l2.2-2.2a3.3 3.3 0 00-4.7-4.7l-.9.9"/><path d="M10.4 7.6a3.3 3.3 0 00-4.7 0L3.5 9.8a3.3 3.3 0 004.7 4.7l.9-.9"/>',
  gear: '<circle cx="9" cy="9" r="2.4"/><path d="M9 1.8v2.1M9 14.1v2.1M1.8 9h2.1M14.1 9h2.1M3.9 3.9l1.5 1.5M12.6 12.6l1.5 1.5M14.1 3.9l-1.5 1.5M5.4 12.6l-1.5 1.5"/>',
  box: '<path d="M9 1.8l6.3 3.3v7.8L9 16.2l-6.3-3.3V5.1z"/><path d="M2.7 5.1L9 8.4l6.3-3.3M9 8.4v7.8"/>',
  flag: '<path d="M4 16V2.5M4 3.2h9.5l-2 3.2 2 3.2H4"/>',
  spark: '<path d="M9 2l1.7 4.3L15 8l-4.3 1.7L9 14l-1.7-4.3L3 8l4.3-1.7z"/>',
  wave: '<path d="M1.8 9h3l2-5 3.4 10 2.2-5h3.8"/>',
};
const icon = (name, size = 20) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.grid}</svg>`;

const chip = (text, tone = 'plain') => `<span class="chip ${tone}">${esc(text)}</span>`;
const dot = tone => `<i class="dot ${tone}"></i>`;

function kpis(items) {
  return `<div class="kpis">${items.map(item => `<div class="kpi"><span class="lbl">${esc(item.label)}</span><b>${esc(item.value)}</b>${item.note ? `<span class="note ${item.tone || ''}">${esc(item.note)}</span>` : ''}</div>`).join('')}</div>`;
}

function panel(title, meta, body, style = '') {
  return `<section class="panel" style="${style}"><header><span>${esc(title)}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</header>${body}</section>`;
}

// rows: arrays of cell HTML. cols: CSS grid template. focus: index of the highlighted row.
function table(cols, head, rows, focus = -1) {
  const row = (cells, cls) => `<div class="tr ${cls}" style="grid-template-columns:${cols}">${cells.map(cell => `<span>${cell}</span>`).join('')}</div>`;
  return `<div class="table">${row(head.map(esc), 'th')}${rows.map((cells, index) => row(cells, index === focus ? 'on' : '')).join('')}</div>`;
}

function meter(value, tone = '') {
  return `<span class="meter ${tone}"><i style="width:${value}%"></i></span>`;
}

function path(values, width, height, pad = 6) {
  const min = Math.min(...values), max = Math.max(...values);
  return values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - pad - ((value - min) / (max - min || 1)) * (height - pad * 2);
    return (index ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}

// One or more lines on a shared scale. series: [{ values, tone }]
function lines(series, width, height, opts = {}) {
  const all = series.flatMap(item => item.values);
  const min = Math.min(...all), max = Math.max(...all);
  const scale = values => values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - 8 - ((value - min) / (max - min || 1)) * (height - 16);
    return [x, y];
  });
  const grid = [0.25, 0.5, 0.75].map(f => `<path d="M0 ${(height * f).toFixed(1)}H${width}" class="gridline"/>`).join('');
  const drawn = series.map((item, index) => {
    const pts = scale(item.values);
    const d = pts.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
    const area = index === 0 && opts.area !== false ? `<path d="${d} L${width} ${height} L0 ${height} Z" class="area ${item.tone || ''}"/>` : '';
    const [lx, ly] = pts[pts.length - 1];
    return `${area}<path d="${d}" class="line ${item.tone || ''}"/><circle cx="${lx}" cy="${ly}" r="4.5" class="pt ${item.tone || ''}"/>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${grid}${drawn}</svg>`;
}

function bars(values, width, height, hot = -1) {
  const max = Math.max(...values);
  const step = width / values.length;
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${values.map((value, index) => {
    const h = Math.max(3, (value / max) * (height - 6));
    return `<rect x="${(index * step + step * 0.18).toFixed(1)}" y="${(height - h).toFixed(1)}" width="${(step * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="3" class="bar ${index === hot ? 'hot' : ''}"/>`;
  }).join('')}</svg>`;
}

const CSS = `
:root{--bg:#0b0d1c;--side:#0e1123;--win:#12152a;--panel:#171b33;--raise:#1d2240;--line:rgba(255,255,255,.085);--ink:#f2f2f8;--ink2:#c9cbdd;--mut:#8b90ad;--acc:#9a90ff;--accf:#6252f0;--ok:#4ac997;--warn:#e9aa52;--bad:#f5707c}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1600px;height:1200px;overflow:hidden}
body{background:var(--bg);font:19px/1.35 'Geist',system-ui,sans-serif;color:var(--ink2);-webkit-font-smoothing:antialiased;font-feature-settings:'tnum'}
.mono{font-family:'Geist Mono',ui-monospace,monospace}
.canvas{position:absolute;inset:0;background:radial-gradient(1100px 760px at 78% 8%,#1b1f45 0%,rgba(27,31,69,0) 62%),var(--bg)}
.canvas:before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.2px);background-size:28px 28px;mask-image:linear-gradient(180deg,#000,transparent 70%)}
.win{position:absolute;left:104px;top:96px;width:1780px;height:1340px;display:grid;grid-template-columns:252px 1fr;border-radius:22px;border:1px solid rgba(255,255,255,.11);background:var(--win);box-shadow:0 0 0 1px rgba(0,0,0,.4),0 70px 160px rgba(0,0,0,.6);overflow:hidden;transform-origin:0 0}
.side{padding:26px 16px;background:var(--side);border-right:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:12px;padding:0 10px;margin-bottom:34px;font-size:20px;font-weight:600;color:var(--ink);letter-spacing:-.01em}
.brand img{width:26px;height:30px}
.brand small{margin-left:auto;font:13px 'Geist Mono',monospace;color:var(--mut);border:1px solid var(--line);border-radius:6px;padding:2px 6px}
.nav{display:grid;gap:3px}
.nav a{display:flex;align-items:center;gap:13px;padding:11px 12px;border-radius:11px;color:var(--mut);font-size:18px;font-weight:500}
.nav a.on{background:rgba(255,255,255,.075);color:var(--ink)}
.nav a.on .ic{color:var(--acc)}
.nav a em{margin-left:auto;font:13px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
.nav .sep{margin:18px 12px 8px;font:12.5px 'Geist Mono',monospace;letter-spacing:.09em;text-transform:uppercase;color:#656a88}
.main{padding:30px 40px 0;min-width:0}
.top{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:28px;width:1170px}
.crumb{margin-bottom:9px;font:14px 'Geist Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.crumb b{font-weight:500;color:var(--acc)}
h1{font-size:34px;line-height:1.1;font-weight:600;letter-spacing:-.025em;color:var(--ink)}
.tools{display:flex;align-items:center;gap:12px}
.search{display:flex;align-items:center;gap:10px;width:250px;height:46px;padding:0 14px;border:1px solid var(--line);border-radius:12px;color:var(--mut);font-size:17px}
.search kbd{margin-left:auto;font:13px 'Geist Mono',monospace;border:1px solid var(--line);border-radius:6px;padding:1px 6px}
.btn{display:inline-flex;align-items:center;gap:9px;height:46px;padding:0 18px;border-radius:12px;background:var(--accf);color:#fff;font-size:17px;font-weight:600}
.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--ink2)}
.avatar{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:var(--raise);color:var(--ink);font-size:16px;font-weight:600}
.chip{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:8px;background:rgba(255,255,255,.075);color:var(--ink2);font-size:15.5px;font-weight:500;line-height:1.3;white-space:nowrap}
.chip.acc{background:rgba(154,144,255,.17);color:var(--acc)}
.chip.ok{background:rgba(74,201,151,.15);color:var(--ok)}
.chip.warn{background:rgba(233,170,82,.16);color:var(--warn)}
.chip.bad{background:rgba(245,112,124,.16);color:var(--bad)}
.chip.line{background:transparent;border:1px solid var(--line);color:var(--mut)}
.chip.solid{background:var(--ink);color:#0b0d1c}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--mut)}
.dot.ok{background:var(--ok)}.dot.warn{background:var(--warn)}.dot.bad{background:var(--bad)}.dot.acc{background:var(--acc)}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;width:1170px;margin-bottom:16px}
.kpi{padding:18px 20px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
.kpi .lbl{display:block;font-size:15.5px;color:var(--mut)}
.kpi b{display:block;margin-top:8px;font-size:36px;line-height:1;font-weight:600;letter-spacing:-.03em;color:var(--ink)}
.kpi .note{display:block;margin-top:9px;font:14px 'Geist Mono',monospace;color:var(--mut)}
.note.ok{color:var(--ok)}.note.warn{color:var(--warn)}.note.bad{color:var(--bad)}
.panel{border:1px solid var(--line);border-radius:16px;background:var(--panel);padding:20px 22px;min-width:0}
.panel>header{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:14px;font:14px 'Geist Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.panel>header .meta{letter-spacing:.02em;text-transform:none}
.row{display:flex;gap:16px}
.table{font-size:17px}
.tr{display:grid;align-items:center;gap:16px;min-height:56px;padding:0 12px;margin:0 -12px;border-top:1px solid var(--line);border-radius:10px}
.tr.th{min-height:38px;border-top:0;font:13.5px 'Geist Mono',monospace;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}
.tr.on{background:rgba(154,144,255,.11);border-top-color:transparent;box-shadow:inset 3px 0 0 var(--acc)}
.tr.on+.tr{border-top-color:transparent}
.tr span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tr b{font-weight:500;color:var(--ink)}
.tr .num{font-family:'Geist Mono',monospace;font-size:16px}
.meter{display:inline-block;vertical-align:middle;width:74px;height:5px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
.meter i{display:block;height:100%;background:var(--acc)}
.meter.ok i{background:var(--ok)}.meter.warn i{background:var(--warn)}.meter.bad i{background:var(--bad)}
.chart{display:block;overflow:visible}
.gridline{stroke:rgba(255,255,255,.07);stroke-width:1}
.line{fill:none;stroke:var(--acc);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.line.ok{stroke:var(--ok)}.line.mut{stroke:#5d6282;stroke-dasharray:5 6}.line.warn{stroke:var(--warn)}
.area{fill:rgba(154,144,255,.13)}.area.ok{fill:rgba(74,201,151,.12)}
.pt{fill:var(--acc);stroke:var(--panel);stroke-width:3}.pt.ok{fill:var(--ok)}.pt.mut{fill:#5d6282}.pt.warn{fill:var(--warn)}
.bar{fill:rgba(154,144,255,.42)}.bar.hot{fill:var(--bad)}
.mut{color:var(--mut)}.ink{color:var(--ink)}.acc{color:var(--acc)}.okc{color:var(--ok)}.warnc{color:var(--warn)}.badc{color:var(--bad)}
.sm{font-size:15.5px}.xs{font:13.5px 'Geist Mono',monospace;letter-spacing:.04em}
`;

/* The application window every concept sits in. view: { x, y, scale } moves and zooms the window. */
function page({ title, crumb, nav, active, action, body, brandIcon, view = {}, size = [1600, 1200] }) {
  const items = nav.map(([name, glyph, count]) => `<a class="${name === active ? 'on' : ''}">${icon(glyph)}${esc(name)}${count ? `<em>${count}</em>` : ''}</a>`).join('');
  const transform = `translate(${view.x || 0}px,${view.y || 0}px) scale(${view.scale || 1})`;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400..700&family=Geist+Mono:wght@400..600&display=block">
<style>${CSS}html,body{width:${size[0]}px;height:${size[1]}px}</style></head><body><div class="canvas"></div>
<div class="win" style="transform:${transform}">
  <aside class="side">
    <div class="brand"><img src="${brandIcon}" alt="">Operations<small>demo</small></div>
    <nav class="nav">${items}<div class="sep">Workspace</div><a>${icon('users')}Team</a><a>${icon('gear')}Settings</a></nav>
  </aside>
  <div class="main">
    <div class="top">
      <div><div class="crumb">${crumb}</div><h1>${esc(title)}</h1></div>
      <div class="tools"><div class="search">Search<kbd>/</kbd></div>${action ? `<div class="btn">${esc(action)}</div>` : ''}<div class="avatar">OP</div></div>
    </div>
    ${body}
  </div>
</div></body></html>`;
}

module.exports = { esc, icon, chip, dot, kpis, panel, table, meter, path, lines, bars, page, CSS };
