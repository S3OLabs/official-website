// The interface concepts shown on the services pages. Every name, domain and figure here is
// invented demo data: domains use the reserved .example ending and no real company is named.
const { esc, icon, chip, dot, kpis, panel, table, meter, lines, bars } = require('./kit.cjs');

const NAV = [['Overview', 'grid'], ['Automations', 'nodes', '18'], ['Domains', 'globe', '642'], ['Links', 'link'], ['Social', 'calendar'], ['Security', 'shield', '2'], ['People', 'users'], ['Assets', 'box']];
const num = value => `<span class="num">${value}</span>`;
const strong = value => `<b>${esc(value)}</b>`;

/* ---- Process automation: a workflow with its run log ---------------------------------------- */
function node(x, y, glyph, title, sub, state = 'done', width = 286) {
  const mark = state === 'done' ? `<span class="nstate okc"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5l3.2 3.2L14 5.8"/></svg></span>` : state === 'run' ? '<span class="nstate"><i class="ring"></i></span>' : '<span class="nstate"><i class="hollow"></i></span>';
  return `<div class="node ${state}" style="left:${x}px;top:${y}px;width:${width}px"><span class="nic">${icon(glyph, 20)}</span><span class="ntx"><b>${esc(title)}</b><em>${esc(sub)}</em></span>${mark}</div>`;
}
function wire(x1, y1, x2, y2, state = 'done') {
  const mid = (y1 + y2) / 2;
  return `<path d="M${x1} ${y1} C${x1} ${mid},${x2} ${mid},${x2} ${y2}" class="wire ${state}"/>`;
}
const FLOW_CSS = `
.flow{position:relative;height:812px;background-image:radial-gradient(rgba(255,255,255,.06) 1px,transparent 1.2px);background-size:24px 24px;border-radius:12px}
.flow>svg{position:absolute;inset:0}
.wire{fill:none;stroke:#3a3f63;stroke-width:2}.wire.done{stroke:var(--ok);opacity:.75}.wire.run{stroke:var(--acc);stroke-dasharray:6 7}
.node{position:absolute;display:flex;align-items:center;gap:12px;height:76px;padding:0 14px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:var(--raise)}
.node.run{border-color:var(--acc);box-shadow:0 0 0 4px rgba(154,144,255,.16)}
.node.wait{opacity:.6}
.nic{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:10px;background:rgba(255,255,255,.07);color:var(--ink)}
.node.run .nic{background:var(--accf);color:#fff}
.ntx{min-width:0;flex:1}.ntx b{display:block;font-size:17px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ntx em{display:block;margin-top:2px;font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut);white-space:nowrap}
.nstate{flex:none;display:grid;place-items:center;width:22px}
.ring{width:16px;height:16px;border-radius:50%;border:2.5px solid var(--acc);border-top-color:transparent}
.hollow{width:14px;height:14px;border-radius:50%;border:2px solid #5d6282}
.log{display:grid;gap:9px;font:15px/1.4 'Geist Mono',monospace;color:var(--ink2)}
.log span{color:var(--mut);margin-right:12px}.log .hl{color:var(--acc)}
`;
function processAutomation() {
  const flow = `<div class="flow"><svg viewBox="0 0 716 812">
    ${wire(358, 108, 159, 196)}${wire(358, 108, 557, 196)}${wire(159, 272, 358, 364)}${wire(557, 272, 358, 364)}
    ${wire(358, 440, 358, 532, 'run')}${wire(358, 608, 159, 700, 'wait')}${wire(358, 608, 557, 700, 'wait')}</svg>
    ${node(215, 32, 'clock', 'Every day at 02:00', 'schedule · UTC')}
    ${node(16, 196, 'box', 'Back-office export', '4,812 rows')}
    ${node(414, 196, 'link', 'Affiliate platform', '4,807 rows')}
    ${node(215, 364, 'nodes', 'Match by partner ID', '4,807 matched')}
    ${node(215, 532, 'flag', 'Difference over 1%?', 'checking 5 records', 'run')}
    ${node(16, 700, 'users', 'Flag for review', 'finance queue', 'wait')}
    ${node(414, 700, 'list', 'Send daily report', 'email and dashboard', 'wait')}
  </div>`;
  const log = `<div class="log">
    <div><span>02:00:01</span>schedule fired</div>
    <div><span>02:00:04</span>back office · 4,812 rows</div>
    <div><span>02:00:09</span>affiliates · 4,807 rows</div>
    <div><span>02:00:11</span>matched 4,807 records</div>
    <div class="hl"><span>02:00:12</span>5 unmatched, checking rule</div></div>`;
  const history = table('1fr 84px 118px', ['Run', 'Time', 'Result'], [
    [strong('Today 02:00'), num('12 s'), chip('Running', 'acc')],
    ['Yesterday', num('41 s'), chip('Done', 'ok')],
    ['2 days ago', num('39 s'), chip('Done', 'ok')],
    ['3 days ago', num('44 s'), chip('2 flagged', 'warn')],
    ['4 days ago', num('40 s'), chip('Done', 'ok')],
    ['5 days ago', num('38 s'), chip('Done', 'ok')],
    ['6 days ago', num('43 s'), chip('Done', 'ok')],
    ['7 days ago', num('40 s'), chip('1 flagged', 'warn')],
  ], 0);
  return {
    title: 'Affiliate report consolidation', crumb: 'Automations / <b>Workflow</b>', active: 'Automations', action: 'Edit workflow', css: FLOW_CSS,
    body: `<div class="row">${panel('Workflow', chip('Live', 'ok'), flow, 'width:762px')}<div style="width:392px;display:grid;gap:16px;align-content:start">${panel('This run', '<span class="mono">#1,284</span>', log)}${panel('History', '', history)}</div></div>`,
  };
}

/* ---- Automated systems: pipelines overview -------------------------------------------------- */
const SPARK_CSS = `.spark{display:block}.spark path{fill:none;stroke:var(--acc);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.spark.ok path{stroke:var(--ok)}.spark.warn path{stroke:var(--warn)}`;
function spark(values, tone = '') {
  const { path } = require('./kit.cjs');
  return `<svg class="spark ${tone}" width="120" height="30" viewBox="0 0 120 30">${`<path d="${path(values, 120, 30, 4)}"/>`}</svg>`;
}
function automatedSystems() {
  const rows = [
    [strong('Registrations → CRM'), 'Every 5 min', num('1 min ago'), spark([4, 6, 5, 7, 6, 8, 7, 9, 8, 10], 'ok'), chip('Healthy', 'ok')],
    [strong('Payments → finance ledger'), 'Every 15 min', num('9 min ago'), spark([7, 7, 8, 6, 8, 9, 8, 9, 10, 9], 'ok'), chip('Healthy', 'ok')],
    [strong('Ranking watch · 12 markets'), 'Hourly', num('22 min ago'), spark([5, 4, 6, 5, 7, 6, 5, 7, 8, 7]), chip('Running', 'acc')],
    [strong('Offer pages availability'), 'Every 10 min', num('3 min ago'), spark([9, 9, 8, 9, 9, 6, 9, 9, 9, 9], 'warn'), chip('1 retry', 'warn')],
    [strong('Data warehouse load'), 'Daily 03:30', num('6 h ago'), spark([3, 5, 4, 6, 5, 7, 6, 8, 7, 8], 'ok'), chip('Healthy', 'ok')],
    [strong('Archive and retention'), 'Weekly', num('2 d ago'), spark([6, 6, 6, 7, 6, 6, 7, 6, 6, 7], 'ok'), chip('Healthy', 'ok')],
  ];
  const throughput = [22, 26, 24, 30, 34, 31, 38, 44, 41, 47, 52, 49, 55, 61, 58, 64, 60, 67, 72, 69, 75, 71, 78, 83];
  return {
    title: 'Pipelines', crumb: 'Automations / <b>Systems</b>', active: 'Automations', action: 'New pipeline', css: SPARK_CSS,
    body: `${kpis([{ label: 'Jobs run today', value: '1,284', note: 'across 18 pipelines' }, { label: 'Completed first time', value: '1,279', note: '5 retried automatically', tone: 'ok' }, { label: 'Median duration', value: '38 s', note: 'longest 6 min 12 s' }, { label: 'Needs attention', value: '0', note: 'no open failures', tone: 'ok' }])}
    <div style="width:1170px;display:grid;gap:16px">${panel('Records processed per hour', '<span class="mono">last 24 h</span>', lines([{ values: throughput }], 1124, 150))}
    ${panel('Pipelines', chip('6 of 18 shown', 'line'), table('1.5fr 160px 150px 140px 128px', ['Pipeline', 'Schedule', 'Last run', 'Volume', 'Status'], rows, 2))}</div>`,
  };
}

/* ---- Custom systems: a back-office record with its detail drawer ---------------------------- */
const DRAWER_CSS = `
.drawer{width:430px;border:1px solid var(--line);border-radius:16px;background:var(--raise);padding:24px}
.drawer h2{font-size:25px;font-weight:600;letter-spacing:-.02em;color:var(--ink)}
.tabs{display:flex;gap:6px;margin:18px 0 6px;border-bottom:1px solid var(--line)}
.tabs span{padding:9px 12px;font-size:16.5px;color:var(--mut)}.tabs .on{color:var(--ink);box-shadow:inset 0 -2px 0 var(--acc)}
.fields{display:grid;grid-template-columns:150px 1fr;gap:14px 12px;padding:18px 0;font-size:16.5px}
.fields dt{color:var(--mut)}.fields dd{color:var(--ink)}
.note{padding:14px 16px;border-radius:12px;background:rgba(255,255,255,.05);font-size:16px;line-height:1.45}
.note small{display:block;margin-top:8px;font:13px 'Geist Mono',monospace;color:var(--mut)}
.filters{display:flex;gap:8px;margin-bottom:14px}
.act{margin-top:24px;padding-top:18px;border-top:1px solid var(--line)}
.act label{display:block;margin-bottom:10px;font:13.5px 'Geist Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.act div{display:grid;grid-template-columns:18px 1fr;gap:10px;padding:10px 0;font-size:16.5px;color:var(--ink)}
.act i{width:8px;height:8px;margin-top:8px;border-radius:50%;background:var(--acc)}
.act small{display:block;margin-top:2px;font:13.5px 'Geist Mono',monospace;color:var(--mut)}
`;
function customSystems() {
  const rows = [
    [strong('Northfield Media'), 'Revenue share', num('14'), chip('Active', 'ok')],
    [strong('Reel Weekly'), 'Hybrid', num('9'), chip('Active', 'ok')],
    [strong('Matchday Notes'), 'Fixed fee', num('3'), chip('Review', 'warn')],
    [strong('Table Stakes Guide'), 'Revenue share', num('21'), chip('Active', 'ok')],
    [strong('Odds and Insight'), 'CPA', num('6'), chip('Onboarding', 'acc')],
    [strong('Slotline News'), 'Hybrid', num('11'), chip('Active', 'ok')],
    [strong('Harbor Sports Daily'), 'CPA', num('4'), chip('Paused', 'line')],
    [strong('Greenfelt Review'), 'Revenue share', num('8'), chip('Active', 'ok')],
    [strong('Cornerflag Weekly'), 'Hybrid', num('5'), chip('Active', 'ok')],
    [strong('Riverbend Sports'), 'Revenue share', num('16'), chip('Review', 'warn')],
    [strong('Tabletop Digest'), 'CPA', num('2'), chip('Onboarding', 'acc')],
    [strong('Second Half Studio'), 'Fixed fee', num('7'), chip('Active', 'ok')],
    [strong('Harbor Line Media'), 'Revenue share', num('12'), chip('Active', 'ok')],
  ];
  const drawer = `<div class="drawer">
    <div class="crumb">Partner · P-2048</div><h2>Matchday Notes</h2>
    <div style="margin-top:12px;display:flex;gap:8px">${chip('Review', 'warn')}${chip('Fixed fee', 'line')}</div>
    <div class="tabs"><span class="on">Details</span><span>Agreements</span><span>Activity</span></div>
    <dl class="fields"><dt>Account owner</dt><dd>Partnerships team</dd><dt>Markets</dt><dd>3 active</dd><dt>Agreement ends</dt><dd>30 June</dd><dt>Tracking</dt><dd class="okc">Verified</dd><dt>Next action</dt><dd>Renewal call</dd></dl>
    <div class="note">Renewal terms sent. Waiting for the signed agreement before the next payout run.<small>added by operations · 2 d ago</small></div>
    <div style="margin-top:18px;display:flex;gap:10px"><div class="btn">Approve renewal</div><div class="btn ghost">Add note</div></div>
    <div class="act"><label>Recent activity</label>
      <div><i></i><span>Tracking links verified<small>automatic check · today 09:12</small></span></div>
      <div><i></i><span>Renewal terms sent<small>operations · 2 d ago</small></span></div>
      <div><i></i><span>Monthly payout approved<small>finance · 9 d ago</small></span></div>
      <div><i></i><span>Two brands added<small>partnerships · 3 w ago</small></span></div>
    </div>
  </div>`;
  return {
    title: 'Partner accounts', crumb: 'Back office / <b>Partners</b>', active: 'Overview', action: 'Add partner', css: DRAWER_CSS,
    body: `<div class="row" style="align-items:flex-start"><div style="width:724px">${panel('All partners', '<span class="mono">128 records</span>', `<div class="filters">${chip('All', 'solid')}${chip('Active 96')}${chip('Review 7')}${chip('Onboarding 12')}${chip('Paused 13')}</div>` + table('1.5fr 150px 90px 132px', ['Partner', 'Model', 'Brands', 'Status'], rows, 2))}</div>${drawer}</div>`,
  };
}

/* ---- Organization management: attendance and shifts ----------------------------------------- */
const SHIFT_CSS = `
.hours{display:grid;grid-template-columns:190px repeat(12,1fr);font:13px 'Geist Mono',monospace;color:var(--mut);margin-bottom:6px}
.shift{display:grid;grid-template-columns:190px 1fr;align-items:center;min-height:54px;border-top:1px solid var(--line)}
.who{display:flex;align-items:center;gap:11px;font-size:16.5px;color:var(--ink)}
.who i{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:var(--raise);font:600 12.5px 'Geist',sans-serif;font-style:normal;color:var(--ink2)}
.lane{position:relative;height:30px;border-radius:8px;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(100%/12 - 1px),rgba(255,255,255,.06) calc(100%/12 - 1px),rgba(255,255,255,.06) calc(100%/12))}
.blk{position:absolute;top:0;bottom:0;border-radius:8px;background:rgba(154,144,255,.32);border:1px solid rgba(154,144,255,.6);font:13px/28px 'Geist Mono',monospace;color:#e6e3ff;padding:0 9px;white-space:nowrap;overflow:hidden}
.blk.b{background:rgba(74,201,151,.22);border-color:rgba(74,201,151,.55);color:#c9f3e3}
.blk.c{background:rgba(233,170,82,.2);border-color:rgba(233,170,82,.55);color:#f6dfb8}
.blk.off{background:transparent;border:1px dashed #5d6282;color:var(--mut)}
.now{position:absolute;top:-8px;bottom:-8px;width:2px;background:var(--bad)}
.req{display:grid;gap:4px;padding:14px 0;border-top:1px solid var(--line);font-size:16.5px}
.req b{color:var(--ink);font-weight:500}.req em{font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
`;
function lane(initials, name, blocks) {
  return `<div class="shift"><div class="who"><i>${initials}</i>${esc(name)}</div><div class="lane">${blocks.map(([from, to, label, cls = '']) => `<span class="blk ${cls}" style="left:${(from / 24) * 100}%;width:${((to - from) / 24) * 100}%">${esc(label)}</span>`).join('')}<span class="now" style="left:${(14.2 / 24) * 100}%"></span></div></div>`;
}
function organizationManagement() {
  const hours = `<div class="hours"><span></span>${[0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map(hour => `<span>${String(hour).padStart(2, '0')}:00</span>`).join('')}</div>`;
  const lanes = [
    lane('DK', 'Dinuka · Support', [[6, 14, 'Shift A']]),
    lane('MA', 'Maya · Support', [[14, 22, 'Shift B', 'b']]),
    lane('IS', 'Ishan · Support', [[22, 24, 'Shift C', 'c'], [0, 6, 'Shift C', 'c']]),
    lane('LE', 'Leah · Payments', [[8, 16, 'Day']]),
    lane('TO', 'Tomas · Payments', [[12, 20, 'Late', 'b']]),
    lane('AM', 'Amara · Risk', [[6, 14, 'Shift A']]),
    lane('RA', 'Ravi · Risk', [[9, 17, 'Leave', 'off']]),
    lane('NI', 'Nina · Content', [[9, 17, 'Day']]),
    lane('OL', 'Oliver · Content', [[11, 19, 'Late', 'b']]),
    lane('SA', 'Sara · Trading', [[6, 14, 'Shift A']]),
    lane('KE', 'Kenji · Trading', [[14, 22, 'Shift B', 'b']]),
  ].join('');
  const coverage = [['Support', 96, 'ok'], ['Payments', 100, 'ok'], ['Risk', 75, 'warn'], ['Content', 100, 'ok'], ['Trading', 92, 'ok']]
    .map(([team, value, tone]) => `<div class="req" style="grid-template-columns:1fr auto;align-items:center;display:grid"><b>${team}</b><span>${meter(value, tone)} <span class="num" style="margin-left:10px">${value}%</span></span></div>`).join('');
  const requests = [
    ['Leave request · 3 days', 'Ravi · Risk · awaiting manager'],
    ['Shift swap · Friday', 'Maya ↔ Dinuka · awaiting both'],
    ['Back-office access', 'Nina · Content · awaiting security'],
    ['Equipment purchase', 'Payments · awaiting finance'],
  ].map(([title, meta]) => `<div class="req"><b>${esc(title)}</b><em>${esc(meta)}</em></div>`).join('');
  return {
    title: 'Attendance and shifts', crumb: 'People / <b>Today</b>', active: 'People', action: 'Plan rota', css: SHIFT_CSS,
    body: `${kpis([{ label: 'On shift now', value: '46', note: 'of 52 scheduled' }, { label: 'Coverage', value: 'Full', note: 'all teams staffed', tone: 'ok' }, { label: 'On leave', value: '4', note: '2 return Monday' }, { label: 'Open approvals', value: '7', note: '3 older than 2 days', tone: 'warn' }])}
    <div class="row">${panel('Rota · 3 offices', chip('Today', 'solid'), hours + lanes, 'width:800px')}<div style="width:354px;display:grid;gap:16px;align-content:start">${panel('Approvals', '<span class="mono">7 open</span>', requests)}${panel('Coverage by team', '', coverage)}</div></div>`,
  };
}

/* ---- Expired domain management: shortlist with a history check ------------------------------ */
const DOMAIN_CSS = `
.dom{font-family:'Geist Mono',monospace;font-size:15.5px;color:var(--ink)}
.hist{display:grid;gap:0}
.hist div{position:relative;padding:0 0 18px 24px;font-size:16px;line-height:1.4}
.hist div:before{content:'';position:absolute;left:4px;top:8px;bottom:-8px;width:1px;background:rgba(255,255,255,.14)}
.hist div:last-child:before{display:none}
.hist div:after{content:'';position:absolute;left:0;top:6px;width:9px;height:9px;border-radius:50%;background:var(--acc)}
.hist b{display:block;font:14px 'Geist Mono',monospace;font-weight:500;color:var(--mut)}
.checks{display:grid;gap:11px;margin-top:6px;padding-top:16px;border-top:1px solid var(--line);font-size:16px}
.checks div{display:flex;justify-content:space-between;align-items:center}
`;
function expiredDomains() {
  const rows = [
    ['northfield.example', '11 y', 62, '1,284', ['Clean', 'ok'], '2 d', ['Shortlist', 'acc']],
    ['oddsinsight.example', '6 y', 48, '731', ['Clean', 'ok'], '3 d', ['Watch', 'plain']],
    ['reelweekly.example', '9 y', 55, '2,019', ['Clean', 'ok'], '5 d', ['Shortlist', 'acc']],
    ['matchnotes.example', '4 y', 37, '412', ['Mixed', 'warn'], '6 d', ['Skip', 'line']],
    ['tablestakes.example', '13 y', 71, '3,377', ['Clean', 'ok'], '9 d', ['Bid placed', 'ok']],
    ['slotline.example', '7 y', 44, '598', ['Spam links', 'bad'], '11 d', ['Skip', 'line']],
    ['harborsports.example', '8 y', 52, '1,046', ['Clean', 'ok'], '12 d', ['Watch', 'plain']],
    ['greenfelt.example', '5 y', 41, '367', ['Mixed', 'warn'], '13 d', ['Watch', 'plain']],
    ['cornerflag.example', '10 y', 58, '1,512', ['Clean', 'ok'], '14 d', ['Shortlist', 'acc']],
    ['secondhalf.example', '6 y', 46, '655', ['Clean', 'ok'], '14 d', ['Watch', 'plain']],
    ['riverbend.example', '12 y', 66, '2,540', ['Clean', 'ok'], '14 d', ['Shortlist', 'acc']],
    ['tabletop.example', '4 y', 33, '304', ['Mixed', 'warn'], '14 d', ['Skip', 'line']],
  ].map(([name, age, score, links, history, drop, status]) => [`<span class="dom">${name}</span>`, num(age), `${num(score)} ${meter(score)}`, num(links), chip(...history), num(drop), chip(...status)]);
  const history = `<div class="dom" style="margin-bottom:18px">northfield.example</div>
    <div class="hist"><div><b>2015 to 2021</b>Sports news site, about 1,900 pages</div><div><b>2022</b>Same owner, fewer updates</div><div><b>2023 to now</b>Kept online, topic unchanged</div></div>
    <div class="checks"><div><span>Spam signals</span>${chip('None found', 'ok')}</div><div><span>Trademark</span>${chip('Clear', 'ok')}</div><div><span>Links still live</span>${chip('94%', 'ok')}</div><div><span>Topic fit</span>${chip('High', 'acc')}</div><div><span>Recommendation</span>${chip('Shortlist', 'solid')}</div></div>`;
  const drops = [14, 22, 18, 31, 27, 19, 12, 25, 34, 29, 21, 17, 26, 38];
  return {
    title: 'Dropping soon', crumb: 'Domains / <b>Watchlist</b>', active: 'Domains', action: 'Add filter', css: DOMAIN_CSS,
    body: `<div class="filters" style="display:flex;gap:8px;margin-bottom:16px">${chip('Drops within 14 days', 'solid')}${chip('Topic: sport and gaming')}${chip('Age 4 years +')}${chip('Ref. domains 300 +')}${chip('642 match', 'line')}</div>
    <div class="row" style="align-items:flex-start">${panel('Candidates', '<span class="mono">sorted by drop date</span>', table('1fr 56px 108px 70px 112px 50px 112px', ['Domain', 'Age', 'Authority', 'Links', 'History', 'Drop', 'Status'], rows, 0), 'width:854px')}
    <div style="width:300px;display:grid;gap:16px;align-content:start">${panel('History check', '', history)}${panel('Drops per day', '<span class="mono">next 14 d</span>', bars(drops, 254, 150))}</div></div>`,
  };
}

/* ---- SEO link intelligence: profile trend and ranked prospects ------------------------------ */
function linkIntelligence() {
  const you = [1510, 1528, 1541, 1560, 1574, 1603, 1625, 1651, 1688, 1720, 1769, 1842];
  const a = [1890, 1902, 1915, 1921, 1934, 1950, 1958, 1971, 1980, 1994, 2003, 2011];
  const b = [1320, 1335, 1329, 1348, 1360, 1371, 1365, 1382, 1398, 1404, 1419, 1431];
  const legend = `<span style="display:flex;gap:16px;align-items:center">${dot('acc')} You ${dot('')} Competitor A ${dot('')} Competitor B</span>`;
  const lost = [['harborline.example', 'Page removed', 'bad'], ['tabletop.example', 'Link changed to nofollow', 'warn'], ['harborsports.example', 'Redirected', 'warn'], ['greenfelt.example', 'Page removed', 'bad'], ['reelweekly.example', 'Restored', 'ok']]
    .map(([site, reason, tone]) => `<div class="req"><b class="dom" style="font:15.5px 'Geist Mono',monospace">${site}</b><em style="display:flex;align-items:center;gap:8px">${dot(tone)} ${reason}</em></div>`).join('');
  const rows = [
    ['northfield.example', 92, 'High', 88, ['New', 'acc']],
    ['matchnotes.example', 84, 'Medium', 81, ['Contacted', 'plain']],
    ['oddsinsight.example', 79, 'High', 77, ['Contacted', 'plain']],
    ['riverbend.example', 71, 'Medium', 70, ['New', 'acc']],
    ['secondhalf.example', 66, 'Low', 58, ['Won', 'ok']],
  ].map(([site, match, traffic, score, status]) => [`<span class="dom" style="font:15.5px 'Geist Mono',monospace;color:var(--ink)">${site}</span>`, `${meter(match)} <span class="num" style="margin-left:8px">${match}%</span>`, traffic, `<b class="num">${score}</b>`, chip(...status)]);
  return {
    title: 'Link profile', crumb: 'Links / <b>Intelligence</b>', active: 'Links', action: 'Export list', css: '.req{display:grid;gap:4px;padding:13px 0;border-top:1px solid var(--line);font-size:16.5px}.req em{font:14px \'Geist Mono\',monospace;font-style:normal;color:var(--mut)}',
    body: `${kpis([{ label: 'Referring domains', value: '1,842', note: '+38 this month', tone: 'ok' }, { label: 'Lost this week', value: '12', note: '3 were high value', tone: 'warn' }, { label: 'Prospects in queue', value: '264', note: 'scored and ranked' }, { label: 'Links at risk', value: '9', note: 'review suggested', tone: 'bad' }])}
    <div class="row" style="margin-bottom:16px">${panel('Referring domains, 12 months', legend, lines([{ values: you }, { values: a, tone: 'mut' }, { values: b, tone: 'mut' }], 690, 326), 'width:736px')}${panel('Lost and changed', '<span class="mono">7 d</span>', lost, 'width:418px')}</div>
    <div style="width:1170px">${panel('Prospects', chip('Top 5 of 264', 'line'), table('1.5fr 220px 130px 90px 130px', ['Site', 'Topic match', 'Traffic', 'Score', 'Status'], rows, 0))}</div>`,
  };
}

/* ---- Social media operations: a week of scheduled posts ------------------------------------- */
const CAL_CSS = `
.cal{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;width:1170px}
.day>header{display:flex;justify-content:space-between;align-items:baseline;padding:0 4px 12px;font-size:17px;color:var(--ink)}
.day>header span{font:13.5px 'Geist Mono',monospace;color:var(--mut)}
.day.today>header{color:var(--acc)}
.post{margin-bottom:12px;padding:15px 16px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.post .t{display:flex;justify-content:space-between;align-items:center;font:13.5px 'Geist Mono',monospace;color:var(--mut)}
.post p{margin:10px 0 12px;font-size:16.5px;line-height:1.35;color:var(--ink)}
.post .b{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14.5px;color:var(--mut)}
.post .b span{white-space:nowrap}
.post.draft{border-style:dashed;background:transparent}
.thumb{height:74px;margin-top:10px;border-radius:9px;background:linear-gradient(135deg,rgba(154,144,255,.32),rgba(98,82,240,.08))}
.thumb.g{background:linear-gradient(135deg,rgba(74,201,151,.28),rgba(74,201,151,.05))}
.thumb.w{background:linear-gradient(135deg,rgba(233,170,82,.28),rgba(233,170,82,.05))}
`;
function post(time, channel, text, state, tone, thumb = '', lang = 'EN') {
  return `<div class="post ${state === 'Draft' ? 'draft' : ''}"><div class="t"><span>${time}</span>${chip(channel, 'line')}</div>${thumb ? `<div class="thumb ${thumb === true ? '' : thumb}"></div>` : ''}<p>${esc(text)}</p><div class="b"><span style="display:flex;gap:8px;align-items:center">${dot(tone)}${state}</span><span class="mono" style="font-size:13px">${lang}</span></div></div>`;
}
function socialOperations() {
  const days = [
    ['Mon 14', '3 posts', [post('09:00', 'Feed', 'Weekend results round-up', 'Published', 'ok', true), post('13:30', 'Community', 'Ask us anything: support team', 'Published', 'ok', '', 'EN +2'), post('18:00', 'Stories', 'Safer gambling reminder', 'Published', 'ok', 'g', 'PT')]],
    ['Tue 15', '3 posts', [post('10:00', 'Video', 'How withdrawals are processed', 'Published', 'ok', 'w'), post('14:00', 'Community', 'Answers to questions from the week', 'Published', 'ok', '', 'ES'), post('17:00', 'Feed', 'Midweek fixtures preview', 'Published', 'ok', true, 'EN +2')]],
    ['Wed 16', '4 posts', [post('09:00', 'Feed', 'New market announcement', 'Scheduled', 'acc', true, 'EN +3'), post('12:00', 'Stories', 'Behind the scenes: trading desk', 'Approved', 'acc'), post('16:30', 'Feed', 'Payment methods update', 'Scheduled', 'acc', '', 'PT'), post('19:30', 'Community', 'Live match thread', 'Scheduled', 'acc')], true],
    ['Thu 17', '3 posts', [post('11:00', 'Video', 'Product update walkthrough', 'Needs approval', 'warn', 'w'), post('16:00', 'Feed', 'Support hours over the holiday', 'Scheduled', 'acc', '', 'EN +2'), post('19:00', 'Stories', 'Tools for setting your own limits', 'Scheduled', 'acc', 'g')]],
    ['Fri 18', '3 posts', [post('09:30', 'Feed', 'Weekend fixtures preview', 'Draft', ''), post('14:00', 'Stories', 'Safer gambling reminder', 'Scheduled', 'acc', 'g', 'ES'), post('18:00', 'Community', 'Weekend open thread', 'Draft', '')]],
  ];
  return {
    title: 'Content calendar', crumb: 'Social / <b>Week 16</b>', active: 'Social', action: 'New post', css: CAL_CSS,
    body: `<div style="display:flex;gap:8px;margin-bottom:20px;width:1170px">${chip('All channels', 'solid')}${chip('Feed')}${chip('Stories')}${chip('Community')}${chip('Video')}<span style="margin-left:auto;display:flex;gap:8px">${chip('12 accounts', 'line')}${chip('4 markets', 'line')}${chip('1 needs approval', 'warn')}</span></div>
    <div class="cal">${days.map(([name, count, posts, today]) => `<div class="day ${today ? 'today' : ''}"><header>${name}<span>${count}</span></header>${posts.join('')}</div>`).join('')}</div>`,
  };
}

/* ---- Infrastructure and process planning: target architecture and roadmap -------------------- */
const ARCH_CSS = `
.zone{position:relative;margin-bottom:34px;padding:34px 18px 18px;border:1px dashed rgba(255,255,255,.2);border-radius:16px}
.zone>label{position:absolute;left:16px;top:-11px;padding:0 10px;background:var(--panel);font:13.5px 'Geist Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
.zone:not(:last-child):after{content:'';position:absolute;left:50%;bottom:-35px;height:34px;width:2px;background:var(--acc);opacity:.7}
.zone.end:after{display:none}
.svcs{display:grid;gap:12px}
.svc{padding:14px 16px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:var(--raise)}
.svc b{display:flex;align-items:center;gap:9px;font-size:16.5px;font-weight:600;color:var(--ink);white-space:nowrap}
.svc em{display:block;margin-top:5px;font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut);white-space:nowrap}
.svc.new{border-color:var(--acc);box-shadow:0 0 0 3px rgba(154,144,255,.14)}
.changes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding-top:18px;border-top:1px solid var(--line);font-size:15.5px;line-height:1.4;color:var(--ink2)}
.changes b{display:block;margin-bottom:3px;font-weight:600;color:var(--acc)}
.step{display:grid;grid-template-columns:30px 1fr;gap:12px;padding:14px 0;border-top:1px solid var(--line);font-size:16.5px}
.step i{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;border:1.5px solid #5d6282;font:600 13px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
.step.done i{border-color:var(--ok);background:var(--ok);color:#0b0d1c}.step.now i{border-color:var(--acc);color:var(--acc)}
.step b{display:block;font-weight:500;color:var(--ink)}.step em{font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
.find{display:grid;grid-template-columns:1fr auto;align-items:center;padding:12px 0;border-top:1px solid var(--line);font-size:16.5px}
.find b{font-weight:500;color:var(--ink)}.find .num{display:inline-block;width:22px;text-align:right;font-family:'Geist Mono',monospace}
`;
function svc(name, meta, tone = 'ok', fresh = false) {
  return `<div class="svc ${fresh ? 'new' : ''}"><b>${dot(tone)}${esc(name)}</b><em>${esc(meta)}</em></div>`;
}
function infrastructurePlanning() {
  const diagram = `
    <div class="zone"><label>Edge</label><div class="svcs" style="grid-template-columns:repeat(3,1fr)">${svc('CDN and WAF', 'global · rate limits')}${svc('Load balancer', '2 regions')}${svc('Status page', 'public', 'ok')}</div></div>
    <div class="zone"><label>Application</label><div class="svcs" style="grid-template-columns:repeat(4,1fr)">${svc('Web', '3 nodes · scales')}${svc('API', '4 nodes · scales')}${svc('Workers', 'queue · 2 nodes', 'acc', true)}${svc('Back office', 'private network')}</div></div>
    <div class="zone end"><label>Data</label><div class="svcs" style="grid-template-columns:repeat(4,1fr)">${svc('Database', 'primary · backups')}${svc('Read replica', 'second region', 'acc', true)}${svc('Cache', 'in memory')}${svc('Warehouse', 'reporting')}</div></div>
    <div class="zone end" style="margin-bottom:22px"><label>Operations · across all layers</label><div class="svcs" style="grid-template-columns:repeat(3,1fr)">${svc('Monitoring', 'metrics and alerts')}${svc('Backups', 'restore tested monthly', 'acc', true)}${svc('Deploy pipeline', 'staging, then live')}</div></div>
    <div class="changes"><div><b>Workers</b>Slow jobs move off the API</div><div><b>Read replica</b>Reports stop slowing the site</div><div><b>Backups</b>Restores are tested every month</div></div>`;
  const steps = [['done', '1', 'Review of current setup', 'completed'], ['done', '2', 'Risk and bottleneck register', '14 findings'], ['now', '3', 'Target architecture', 'in review with your team'], ['', '4', 'Migration plan', 'steps and rollback'], ['', '5', 'Cutover rehearsal', 'in staging first']]
    .map(([state, number, title, meta]) => `<div class="step ${state}"><i>${state === 'done' ? '✓' : number}</i><span><b>${title}</b><em>${meta}</em></span></div>`).join('');
  const findings = [['High', 3, 'bad', 21], ['Medium', 6, 'warn', 43], ['Low', 5, '', 36]]
    .map(([level, count, tone, share]) => `<div class="find"><b>${level}</b><span>${meter(share, tone)} <span class="num">${count}</span></span></div>`).join('');
  const now = [100, 104, 109, 116, 124, 133, 141, 152, 164, 175, 188, 203];
  const planned = [100, 103, 104, 106, 107, 109, 110, 112, 113, 115, 116, 118];
  return {
    title: 'Target architecture', crumb: 'Planning / <b>Infrastructure</b>', active: 'Overview', action: 'Share plan', css: ARCH_CSS,
    body: `<div class="row">${panel('Proposed setup', `<span style="display:flex;gap:14px;align-items:center">${dot('ok')} existing ${dot('acc')} new</span>`, `<div style="padding-top:14px">${diagram}</div>`, 'width:790px')}
    <div style="width:364px;display:grid;gap:16px;align-content:start">${panel('Roadmap', '<span class="mono">step 3 of 5</span>', steps)}${panel('Monthly cost, next 12 months', '', lines([{ values: planned }, { values: now, tone: 'mut' }], 318, 130) + `<div style="display:flex;gap:14px;align-items:center;margin-top:12px;font-size:15px">${dot('acc')} with plan ${dot('')} without</div>`)}${panel('Findings by priority', '<span class="mono">14 total</span>', findings)}</div></div>`,
  };
}

/* ---- Project management: timeline, milestones and risks ------------------------------------- */
const GANTT_CSS = `
.weeks{display:grid;grid-template-columns:200px repeat(10,1fr);font:13px 'Geist Mono',monospace;color:var(--mut);margin-bottom:6px}
.g{display:grid;grid-template-columns:200px 1fr;align-items:center;min-height:64px;border-top:1px solid var(--line)}
.g>span{font-size:16.5px;color:var(--ink)}
.track{position:relative;height:32px;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(10% - 1px),rgba(255,255,255,.06) calc(10% - 1px),rgba(255,255,255,.06) 10%)}
.gb{position:absolute;top:3px;bottom:3px;border-radius:8px;background:rgba(154,144,255,.2);border:1px solid rgba(154,144,255,.5);overflow:hidden}
.gb i{display:block;height:100%;background:rgba(154,144,255,.55)}
.gb.done{background:rgba(74,201,151,.16);border-color:rgba(74,201,151,.5)}.gb.done i{background:rgba(74,201,151,.5)}
.ms{position:absolute;top:8px;width:16px;height:16px;transform:rotate(45deg);border-radius:3px;background:var(--ink)}
.today{position:absolute;top:-16px;bottom:-16px;width:2px;background:var(--bad)}
.risk{display:grid;gap:5px;padding:14px 0;border-top:1px solid var(--line);font-size:16.5px}
.risk b{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;font-weight:500;color:var(--ink)}.risk em{font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
`;
function gantt(name, from, to, progress, done = false, milestone) {
  return `<div class="g"><span>${esc(name)}</span><div class="track"><span class="gb ${done ? 'done' : ''}" style="left:${from * 10}%;width:${(to - from) * 10}%"><i style="width:${progress}%"></i></span>${milestone ? `<span class="ms" style="left:calc(${milestone * 10}% - 8px)"></span>` : ''}<span class="today" style="left:56%"></span></div></div>`;
}
function projectManagement() {
  const weeks = `<div class="weeks"><span></span>${Array.from({ length: 10 }, (_, index) => `<span>W${index + 1}</span>`).join('')}</div>`;
  const rows = [gantt('Discovery', 0, 1.6, 100, true, 1.6), gantt('Design', 1.2, 3.4, 100, true), gantt('Back-office build', 2.6, 7.2, 64), gantt('Integrations', 3.8, 7.8, 46), gantt('Data migration', 5.2, 8.2, 12), gantt('Security review', 6, 7.6, 0), gantt('Testing', 6.4, 9, 0, false, 8), gantt('Team training', 8.2, 9.4, 0), gantt('Launch preparation', 8, 10, 0, false, 10)].join('');
  const risks = [['Payment provider sandbox is late', 'Medium', 'warn', 'owner: integrations · plan B agreed'], ['Legacy export has missing fields', 'Low', 'plain', 'owner: data · workaround in place'], ['Sign-off needed from two markets', 'Medium', 'warn', 'owner: project lead · due Friday']]
    .map(([title, level, tone, meta]) => `<div class="risk"><b>${title}${chip(level, tone)}</b><em>${meta}</em></div>`).join('');
  const week = [['Demo of partner screens', 'Thursday · with operations'], ['Decision: export format', 'needed from finance'], ['Test plan review', 'Friday · with the QA lead']]
    .map(([title, meta], index) => `<div class="risk" ${index ? '' : 'style="border-top:0;padding-top:0"'}><b>${title}</b><em>${meta}</em></div>`).join('');
  return {
    title: 'Back-office replacement', crumb: 'Projects / <b>Timeline</b>', active: 'Overview', action: 'Status report', css: GANTT_CSS,
    body: `${kpis([{ label: 'Progress', value: '62%', note: 'on plan', tone: 'ok' }, { label: 'Budget used', value: '58%', note: 'within forecast', tone: 'ok' }, { label: 'Open risks', value: '3', note: 'none high' }, { label: 'Next milestone', value: 'Beta', note: 'in 9 working days' }])}
    <div class="row" style="align-items:flex-start">${panel('Timeline', `<span style="display:flex;gap:14px;align-items:center">${chip('On track', 'ok')}<span class="mono">week 6 of 10</span></span>`, weeks + rows, 'width:800px')}
    <div style="width:354px;display:grid;gap:16px;align-content:start">${panel('Risks', '<span class="mono">3 open</span>', risks)}${panel('This week', '', week)}</div></div>`,
  };
}

/* ---- Security monitoring: events, alerts and hosts ------------------------------------------ */
const SEC_CSS = `
.heat{display:grid;grid-template-columns:repeat(8,1fr);gap:7px}
.heat i{aspect-ratio:1;border-radius:7px;background:rgba(74,201,151,.3)}
.heat i.w{background:rgba(233,170,82,.75)}.heat i.b{background:var(--bad)}.heat i.d{background:rgba(74,201,151,.16)}
.call{display:flex;align-items:center;gap:12px;font-size:16.5px;color:var(--ink)}
.call i{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:var(--raise);font:600 13px 'Geist',sans-serif;font-style:normal}
.call em{display:block;font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
`;
function securityMonitoring() {
  const events = [41, 38, 44, 40, 37, 42, 46, 43, 39, 45, 48, 44, 47, 52, 49, 96, 61, 50, 46, 43, 47, 44, 41, 45];
  const cells = Array.from({ length: 56 }, (_, index) => (index === 21 ? 'b' : [9, 34, 47].includes(index) ? 'w' : index % 7 === 3 ? 'd' : '')).map(cls => `<i class="${cls}"></i>`).join('');
  const alerts = [
    [num('14:51'), strong('Sign-in from a new country'), 'Back office', chip('High', 'bad'), chip('Investigating', 'acc')],
    [num('14:20'), strong('Unusual export volume'), 'Reports service', chip('Medium', 'warn'), chip('Acknowledged', 'plain')],
    [num('13:47'), strong('Repeated failed sign-ins'), 'Partner portal', chip('Medium', 'warn'), chip('Blocked', 'ok')],
    [num('12:05'), strong('Certificate expires soon'), 'API gateway', chip('Low', 'plain'), chip('Ticket opened', 'plain')],
    [num('10:32'), strong('DNS record changed'), 'Brand domain', chip('Low', 'plain'), chip('Expected', 'ok')],
  ];
  return {
    title: 'Security overview', crumb: 'Security / <b>Live</b>', active: 'Security', action: 'Open runbook', css: SEC_CSS,
    body: `${kpis([{ label: 'Events today', value: '18,204', note: 'normal range' }, { label: 'Alerts raised', value: '14', note: '11 closed', tone: 'ok' }, { label: 'Open incidents', value: '1', note: 'owner assigned', tone: 'warn' }, { label: 'Checks passing', value: '212', note: 'of 214', tone: 'ok' }])}
    <div class="row" style="margin-bottom:16px">${panel('Events per hour', '<span class="mono badc">spike at 15:00</span>', bars(events, 720, 284, 15), 'width:766px')}${panel('Hosts', `<span style="display:flex;gap:12px;align-items:center">${dot('ok')} ok ${dot('warn')} warn ${dot('bad')} alert</span>`, `<div class="heat">${cells}</div>`, 'width:388px')}</div>
    <div class="row">${panel('Alerts', chip('5 of 14', 'line'), table('62px 1.95fr 1fr 92px 140px', ['Time', 'Rule', 'Source', 'Level', 'State'], alerts, 0), 'width:766px')}${panel('On call', '', `<div class="call"><i>DK</i><span>Primary engineer<em>until 22:00 · paged 1 time</em></span></div><div class="call" style="margin-top:16px"><i>LE</i><span>Secondary<em>backup for escalation</em></span></div>`, 'width:388px')}</div>`,
  };
}

/* ---- Hardware support: inventory and a rack ------------------------------------------------- */
const RACK_CSS = `
.rack{display:grid;gap:6px;padding:12px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:#0d1020}
.u{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:10px;height:40px;padding:0 12px;border-radius:7px;background:var(--raise);font-size:15px;color:var(--ink2)}
.u span:first-child{font:12.5px 'Geist Mono',monospace;color:var(--mut)}
.u .leds{display:flex;gap:5px}.u .leds i{width:7px;height:7px;border-radius:50%;background:var(--ok)}.u .leds i.w{background:var(--warn)}.u .leds i.o{background:#3a3f63}
.u.empty{background:transparent;border:1px dashed rgba(255,255,255,.12);color:var(--mut)}
`;
function unit(slot, name, leds) {
  if (!name) return `<div class="u empty"><span>${slot}</span>empty<span></span></div>`;
  return `<div class="u"><span>${slot}</span>${esc(name)}<span class="leds">${leds.split('').map(code => `<i class="${code === 'g' ? '' : code}"></i>`).join('')}</span></div>`;
}
function hardwareSupport() {
  const rows = [
    ['WS-0142', 'Workstation', 'Support floor', '22 months left', 'Healthy', 'ok'],
    ['WS-0143', 'Workstation', 'Support floor', '22 months left', 'Healthy', 'ok'],
    ['LT-0088', 'Laptop', 'Remote', '41 days left', 'Battery worn', 'warn'],
    ['SW-0007', 'Network switch', 'Server room A', '14 months left', 'Healthy', 'ok'],
    ['FW-0002', 'Firewall', 'Server room A', '17 months left', 'Update due', 'warn'],
    ['SV-0011', 'Server', 'Rack A · U12', '20 months left', 'Healthy', 'ok'],
    ['SV-0012', 'Server', 'Rack A · U10', '20 months left', 'Disk warning', 'bad'],
    ['AP-0021', 'Wi-Fi access point', 'Trading desk', '58 days left', 'Healthy', 'ok'],
    ['PR-0004', 'Printer', 'Finance', 'Expired', 'Replace', 'line'],
    ['SW-0008', 'Network switch', 'Trading desk', '14 months left', 'Healthy', 'ok'],
    ['LT-0091', 'Laptop', 'Remote', '31 months left', 'Healthy', 'ok'],
    ['MN-0034', 'Monitor', 'Support floor', 'Expired', 'Healthy', 'ok'],
  ].map(([tag, type, place, warranty, health, tone]) => [`<span class="num ink">${tag}</span>`, type, place, warranty, chip(health, tone)]);
  const rack = `<div class="rack">${unit('U14', 'Patch panel', 'gggo')}${unit('U13', 'Core switch', 'gggg')}${unit('U12', 'Application server 1', 'ggg')}${unit('U11', '', '')}${unit('U10', 'Application server 2', 'gwg')}${unit('U09', 'Database server', 'ggg')}${unit('U08', 'Backup storage', 'ggo')}${unit('U07', '', '')}${unit('U06', 'Firewall', 'gw')}${unit('U05', 'UPS', 'gg')}${unit('U04', 'Storage shelf 1', 'ggg')}${unit('U03', 'Storage shelf 2', 'ggg')}${unit('U02', '', '')}${unit('U01', 'Power distribution', 'gg')}</div>`;
  return {
    title: 'Equipment', crumb: 'Assets / <b>Inventory</b>', active: 'Assets', action: 'Add device', css: RACK_CSS,
    body: `${kpis([{ label: 'Devices tracked', value: '214', note: '3 offices and remote' }, { label: 'Healthy', value: '201', note: 'patched and checked', tone: 'ok' }, { label: 'Needs attention', value: '6', note: '1 urgent', tone: 'warn' }, { label: 'Warranty ending', value: '9', note: 'within 60 days', tone: 'warn' }])}
    <div class="row" style="align-items:flex-start">${panel('Inventory', chip('12 of 214', 'line'), table('110px 1.1fr 1fr 150px 136px', ['Tag', 'Device', 'Location', 'Warranty', 'Health'], rows, 6), 'width:796px')}${panel('Rack A · server room', '<span class="mono">11 of 14 U</span>', rack, 'width:358px')}</div>`,
  };
}

/* ---- AI and machine learning: model evaluation ---------------------------------------------- */
const ML_CSS = `
.cm{display:grid;grid-template-columns:104px repeat(5,1fr);gap:6px;font:13.5px 'Geist Mono',monospace;color:var(--mut);align-items:center}
.cm b{display:grid;place-items:center;height:62px;border-radius:9px;font:500 16px 'Geist Mono',monospace;color:var(--ink)}
.cm .h{text-align:center;padding-bottom:4px}
.pred{display:grid;grid-template-columns:1fr 150px 168px 150px;gap:16px;align-items:center;min-height:56px;border-top:1px solid var(--line);font-size:16.5px}
.pred q{quotes:none;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
function machineLearning() {
  const labels = ['Payments', 'Account', 'Bonus', 'Technical', 'Other'];
  const matrix = [[412, 9, 6, 3, 2], [11, 388, 4, 8, 5], [7, 5, 296, 2, 6], [4, 12, 3, 341, 9], [6, 8, 9, 11, 187]];
  const cell = (value, diagonal) => `<b style="background:rgba(${diagonal ? '154,144,255' : '245,112,124'},${diagonal ? 0.2 + value / 700 : Math.min(0.5, value / 30)})">${value}</b>`;
  const cm = `<div class="cm"><span></span>${labels.map(label => `<span class="h">${label}</span>`).join('')}${matrix.map((row, r) => `<span>${labels[r]}</span>${row.map((value, c) => cell(value, r === c)).join('')}`).join('')}</div>`;
  const precision = [88.2, 89.1, 89.8, 90.6, 91.5, 92.1, 92.4, 93.2, 93.6, 94.1];
  const recall = [84.5, 85.9, 86.4, 87.8, 88.6, 89.9, 90.3, 91.1, 91.9, 92.6];
  const preds = [['“My withdrawal has been pending for two days”', 'Payments', 97, 'Routed', 'ok'], ['“I cannot sign in after changing my phone”', 'Account', 94, 'Routed', 'ok'], ['“Which games count towards the offer?”', 'Bonus', 71, 'Sent to a person', 'warn'], ['“The live stream keeps freezing”', 'Technical', 92, 'Routed', 'ok']]
    .map(([text, label, confidence, outcome, tone]) => `<div class="pred"><q>${text}</q><span>${chip(label, 'acc')}</span><span>${meter(confidence, tone)} <span class="num" style="margin-left:8px">${confidence}%</span></span><span>${chip(outcome, tone === 'ok' ? 'plain' : 'warn')}</span></div>`).join('');
  return {
    title: 'Ticket classifier', crumb: 'Models / <b>Evaluation</b>', active: 'Overview', action: 'Compare versions', css: ML_CSS,
    body: `${kpis([{ label: 'Accuracy on test set', value: '94.1%', note: '+1.3 since last version', tone: 'ok' }, { label: 'Classified today', value: '3,482', note: 'tickets' }, { label: 'Sent to a person', value: '6.2%', note: 'below confidence limit' }, { label: 'Model version', value: 'v3.2', note: 'trained on 48k tickets' }])}
    <div class="row" style="margin-bottom:16px">${panel('Confusion matrix', '<span class="mono">rows actual · columns predicted</span>', cm, 'width:640px')}${panel('Precision and recall', `<span style="display:flex;gap:14px;align-items:center">${dot('acc')} precision ${dot('ok')} recall · 10 weeks</span>`, lines([{ values: precision }, { values: recall, tone: 'ok' }], 468, 330, { area: false }), 'width:514px')}</div>
    <div style="width:1170px">${panel('Recent predictions', chip('Confidence limit 80%', 'line'), preds)}</div>`,
  };
}

/* ---- IoT: sensors in a server room ---------------------------------------------------------- */
const IOT_CSS = `
.tile{padding:18px 20px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
.tile .lbl{display:flex;justify-content:space-between;font-size:15.5px;color:var(--mut)}
.tile b{display:block;margin:10px 0 12px;font-size:38px;line-height:1;font-weight:600;letter-spacing:-.03em;color:var(--ink)}
.tile b small{font-size:18px;font-weight:500;color:var(--mut);margin-left:6px;letter-spacing:0}
.plan{position:relative;height:600px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:36px 36px}
.rk{position:absolute;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:var(--raise);display:grid;place-items:center;font:13.5px 'Geist Mono',monospace;color:var(--mut)}
.sn{position:absolute;width:16px;height:16px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 7px rgba(74,201,151,.18)}
.sn.w{background:var(--warn);box-shadow:0 0 0 7px rgba(233,170,82,.2)}
.sn span{position:absolute;left:28px;top:-3px;white-space:nowrap;font:13.5px 'Geist Mono',monospace;color:var(--ink2)}
.door{position:absolute;left:-3px;top:430px;width:6px;height:86px;background:var(--acc);border-radius:3px}
.aisle{position:absolute;border-top:1px dashed rgba(255,255,255,.2);padding-top:9px;font:12.5px 'Geist Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--mut)}
.dev{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:13px 0;border-top:1px solid var(--line);font-size:16.5px}
.dev b{font-weight:500;color:var(--ink)}.dev em{grid-column:1/-1;font:13.5px 'Geist Mono',monospace;font-style:normal;color:var(--mut)}
`;
function tile(label, value, unitText, values, tone, state) {
  const { path } = require('./kit.cjs');
  return `<div class="tile"><div class="lbl"><span>${label}</span>${chip(state, tone)}</div><b>${value}<small>${unitText}</small></b><svg class="spark ${tone === 'warn' ? 'warn' : 'ok'}" width="236" height="40" viewBox="0 0 236 40"><path d="${path(values, 236, 40, 5)}"/></svg></div>`;
}
function iotSolutions() {
  const plan = `<div class="plan">
    <div class="rk" style="left:60px;top:48px;width:130px;height:184px">Rack A</div><div class="rk" style="left:230px;top:48px;width:130px;height:184px">Rack B</div><div class="rk" style="left:400px;top:48px;width:130px;height:184px">Rack C</div>
    <div class="rk" style="left:574px;top:48px;width:94px;height:120px">UPS</div>
    <div class="rk" style="left:230px;top:418px;width:300px;height:112px">Cooling unit</div>
    <span class="sn" style="left:84px;top:254px"><span>22.4 °C</span></span><span class="sn w" style="left:254px;top:254px"><span>26.1 °C</span></span><span class="sn" style="left:424px;top:254px"><span>22.9 °C</span></span>
    <span class="sn" style="left:582px;top:190px"><span>3.8 kW</span></span><span class="sn" style="left:560px;top:466px"><span>46% RH</span></span><span class="sn" style="left:34px;top:466px"><span>door closed</span></span>
    <span class="aisle" style="left:60px;top:326px;width:608px">Cold aisle</span>
    <span class="door"></span></div>`;
  const devices = [['Temperature probe · Rack B', 'Warm', 'warn', 'battery 81% · signal strong'], ['Temperature probe · Rack A', 'Normal', 'ok', 'battery 77% · signal strong'], ['Temperature probe · Rack C', 'Normal', 'ok', 'battery 90% · signal strong'], ['Power meter · UPS', 'Normal', 'ok', 'wired · 1 s interval'], ['Door sensor', 'Closed', 'ok', 'last opened 11:42'], ['Humidity sensor', 'Normal', 'ok', 'battery 64% · signal fair'], ['Leak sensor · Cooling unit', 'Dry', 'ok', 'wired · tested this week'], ['Smoke detector', 'Normal', 'ok', 'wired · tested this month']]
    .map(([name, state, tone, meta]) => `<div class="dev"><b>${name}</b>${chip(state, tone)}<em>${meta}</em></div>`).join('');
  return {
    title: 'Server room A', crumb: 'Devices / <b>Live</b>', active: 'Assets', action: 'Add sensor', css: IOT_CSS + SPARK_CSS,
    body: `<div class="kpis">${tile('Temperature', '22.4', '°C', [22.1, 22.3, 22.2, 22.5, 22.4, 22.8, 22.6, 22.4, 22.3, 22.4], 'ok', 'Normal')}${tile('Humidity', '46', '% RH', [44, 45, 45, 46, 47, 46, 46, 45, 46, 46], 'ok', 'Normal')}${tile('Power draw', '3.8', 'kW', [3.4, 3.5, 3.5, 3.6, 3.9, 4.1, 3.9, 3.8, 3.7, 3.8], 'ok', 'Normal')}${tile('Rack B inlet', '26.1', '°C', [23.2, 23.4, 23.9, 24.3, 24.8, 25.1, 25.4, 25.7, 25.9, 26.1], 'warn', 'Rising')}</div>
    <div class="row" style="align-items:flex-start">${panel('Floor plan', `<span style="display:flex;gap:14px;align-items:center">${dot('ok')} normal ${dot('warn')} check</span>`, plan, 'width:744px')}${panel('Devices', '<span class="mono">12 online</span>', devices, 'width:410px')}</div>`,
  };
}

/* ---- Share image for link previews ---------------------------------------------------------- */
function shareImage({ frontend }) {
  const file = name => 'file:///' + require('node:path').join(frontend, 'public/brand', name).replace(/\\/g, '/');
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..700&family=Geist+Mono:wght@400..500&display=block">
<style>*{box-sizing:border-box;margin:0}html,body{width:1200px;height:630px;overflow:hidden}
body{position:relative;background:#0b0d1c;color:#f2f2f8;font-family:'Bricolage Grotesque',sans-serif;-webkit-font-smoothing:antialiased}
body:before{content:'';position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.08) 1px,transparent 1.2px);background-size:30px 30px;mask-image:linear-gradient(120deg,transparent 30%,#000)}
.in{position:absolute;inset:0;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}
img{width:250px}
h1{font-size:84px;line-height:.98;font-weight:600;letter-spacing:-.045em;max-width:1000px;text-wrap:balance}
p{display:flex;align-items:center;gap:20px;padding-top:26px;border-top:1px solid rgba(255,255,255,.16);font-size:34px;font-weight:500;letter-spacing:-.03em}
p i{font-style:normal;color:#676c8c;font-weight:400}p b{font-weight:500;color:#9a90ff}
p u{display:block;position:relative;width:74px;height:2px;background:#9a90ff;text-decoration:none}p u:after{content:'';position:absolute;right:1px;top:50%;width:11px;height:11px;border-top:2px solid #9a90ff;border-right:2px solid #9a90ff;transform:translateY(-50%) rotate(45deg)}
p span{margin-left:auto;font:400 17px 'Geist Mono',monospace;letter-spacing:.08em;color:#8b90ad}
</style></head><body><div class="in"><img src="${file('s3olabs-wordmark.webp')}" alt=""><h1>We build and maintain the systems behind your business.</h1>
<p>Strategy <i>×</i> Software <i>×</i> Solutions <u></u> <b>Outcomes</b></p></div></body></html>`;
}

module.exports = {
  NAV, processAutomation, automatedSystems, customSystems, organizationManagement, expiredDomains, linkIntelligence, socialOperations,
  infrastructurePlanning, projectManagement, securityMonitoring, hardwareSupport, machineLearning, iotSolutions, shareImage,
};
