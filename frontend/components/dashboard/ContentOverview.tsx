import { ArrowUpRight, Check, CircleCheck, FileText, ImageIcon, Layers, Paintbrush, Plus, Rocket } from 'lucide-react';
import { Button } from '@mui/material';
import type { SiteContent } from '@/types/content';

export type Activity = { id: string; action: string; createdAt: string; result?: string };
export const activityLabel = (action: string) => ({ CONTENT_PUBLISHED: 'Website content published', LOGIN: 'Account signed in' }[action] || action.replaceAll('_', ' ').toLowerCase());
export const formatDate = (date: string) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date(date));
const colors = ['#2563eb', '#60a5fa', '#1e3a5f', '#dbeafe'];
const layouts = ['hero', 'cards', 'text', 'cta'] as const;

function Ring({ value, label }: { value: number; label: string }) {
  return <div className="admin-ring" role="img" aria-label={label}><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="16" fill="none" stroke="#dbeafe" strokeWidth="5" /><circle cx="21" cy="21" r="16" fill="none" stroke="#2563eb" strokeWidth="5" strokeDasharray={`${value} 100.53`} transform="rotate(-90 21 21)" strokeLinecap="round" /></svg><span>{value}%</span></div>;
}

export function ActivityList({ logs, limit }: { logs: Activity[]; limit?: number }) {
  if (!logs.length) return <p className="admin-empty">No activity recorded yet.</p>;
  return <div className="admin-activity-list">{logs.slice(0, limit).map(log => <div className="admin-activity-row" key={log.id}><span className={`admin-event-icon ${log.action === 'LOGIN' ? 'soft' : ''}`}>{log.action === 'LOGIN' ? <CircleCheck size={16} /> : <Rocket size={16} />}</span><div><strong>{activityLabel(log.action)}</strong><time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time></div><Check size={13} className="admin-event-check" /></div>)}</div>;
}

export default function ContentOverview({ content, logs, dirty, edit, openBrand, openActivity, add }: {
  content: SiteContent; logs: Activity[]; dirty: boolean; edit: (id: string) => void; openBrand: () => void; openActivity: () => void; add: () => void;
}) {
  const sections = content.sections;
  const cards = sections.flatMap(s => s.cards);
  const blocks = [...sections, ...cards];
  const images = blocks.filter(b => b.image).length;
  const visible = sections.filter(s => s.visible).length;
  const percent = sections.length ? Math.round(visible / sections.length * 100) : 0;
  const metrics = [
    { label: 'Website sections', value: sections.length, note: `${visible} visible on your website`, percent, ring: 'Percentage of sections visible' },
    { label: 'Content cards', value: cards.length, note: 'Across all sections', percent: cards.length ? Math.round(cards.filter(c => c.description).length / cards.length * 100) : 0, ring: 'Percentage of cards with descriptions' },
    { label: 'Image references', value: images, note: 'Section & card image URLs', percent: blocks.length ? Math.round(images / blocks.length * 100) : 0, ring: 'Percentage of content blocks with images' },
  ];
  const max = Math.max(4, ...sections.map(s => Math.max(s.cards.length, [s, ...s.cards].filter(c => c.image).length)));
  let angle = 0;
  const slices = layouts.map((type, i) => {
    const count = sections.filter(s => s.type === type).length;
    const start = angle; angle += sections.length ? count / sections.length * 360 : 0;
    return { type, count, color: colors[i], gradient: `${colors[i]} ${start}deg ${angle}deg` };
  });
  return <div className="admin-overview">
    <section className="admin-panel admin-metrics" aria-label="Website summary">{metrics.map(m => <div className="admin-metric" key={m.label}><div><span>{m.label}</span><strong>{m.value.toString().padStart(2, '0')}</strong><small>{m.note}</small></div><Ring value={m.percent} label={m.ring + ': ' + m.percent + '%'} /></div>)}</section>
    <section className="admin-panel admin-site-status"><div className="admin-panel-heading"><h2>Website status</h2><span className={`admin-status-dot ${dirty ? 'pending' : ''}`} /></div><div className="admin-status-body"><span className="admin-status-icon"><Rocket size={24} /></span><div><strong>{dirty ? 'Changes in progress' : 'Published & ready'}</strong><p>{dirty ? 'Publish to update your website' : 'Your latest content is live'}</p></div></div></section>
    <section className="admin-panel admin-content-chart"><div className="admin-panel-heading"><div><h2>Content overview</h2><p>Cards and image references by section</p></div><span className="admin-small-tag">{dirty ? 'Working copy' : 'Published content'}</span></div><div className="admin-legend"><span><i style={{background: colors[0]}} />Content cards</span><span><i style={{background: colors[1]}} />Images</span></div>
      {sections.length ? <div className="admin-chart-scroll"><div className="admin-bar-chart" style={{minWidth: Math.max(320, sections.length * 105)}}><div className="admin-chart-axis">{[max, Math.round(max * .75), Math.round(max * .5), Math.round(max * .25), 0].map((n,i) => <span key={i}>{n}</span>)}</div><div className="admin-chart-plot"><div className="admin-gridlines">{[0,1,2,3,4].map(i => <i key={i}/>)}</div><div className="admin-bar-groups">{sections.map(s => { const imageCount=[s,...s.cards].filter(c=>c.image).length; return <button key={s.id} className="admin-bar-group" onClick={()=>edit(s.id)} aria-label={`Edit ${s.title}: ${s.cards.length} cards, ${imageCount} images`}><div className="admin-bar-pair"><span className="admin-bar" style={{height:`${s.cards.length/max*100}%`}}><b>{s.cards.length}</b></span><span className="admin-bar light" style={{height:`${imageCount/max*100}%`}}><b>{imageCount}</b></span></div><span className="admin-bar-label">{s.type === 'hero' ? 'Hero' : s.id === 'services' ? 'Services' : s.type === 'cta' ? 'Call to action' : s.title}</span></button>; })}</div></div></div></div> : <p className="admin-empty">Add a section to start building your website.</p>}
      <div className="admin-chart-footer"><span><span className="admin-status-dot" /> Connected to your website content</span><span>Select a bar to edit <ArrowUpRight size={13}/></span></div>
    </section>
    <div className="admin-right-widgets"><section className="admin-panel"><div className="admin-panel-heading"><h2>Recent activity</h2><button className="admin-text-action" onClick={openActivity}>View all <ArrowUpRight size={13}/></button></div><ActivityList logs={logs} limit={3}/></section>
      <section className="admin-panel admin-visibility"><div className="admin-panel-heading"><h2>Section visibility</h2><CircleCheck size={15}/></div><div className="admin-gauge"><svg viewBox="0 0 200 110" role="img" aria-label={`${percent}% of sections visible`}><path d="M 20 95 A 75 75 0 0 1 180 95" pathLength="100" fill="none" stroke="#dbeafe" strokeWidth="22" strokeLinecap="round"/><path d="M 20 95 A 75 75 0 0 1 180 95" pathLength="100" fill="none" stroke="#2563eb" strokeWidth="22" strokeDasharray={`${percent} 100`} strokeLinecap={percent ? 'round' : 'butt'}/></svg><strong>{percent}<small>%</small></strong></div><p>{visible} of {sections.length} sections visible</p></section>
    </div>
    <div className="admin-bottom-widgets"><section className="admin-panel"><div className="admin-panel-heading"><h2>Website sections</h2><button className="admin-text-action" onClick={add}><Plus size={14}/> Add new</button></div><div className="admin-section-list">{sections.slice(0,4).map(s=><button key={s.id} onClick={()=>edit(s.id)}><span className="admin-section-icon">{s.type==='cards'?<Layers size={18}/>:<FileText size={18}/>}</span><div><strong>{s.title}</strong><small>{s.type} · {s.cards.length} cards</small></div><span className={`admin-visibility-tag ${!s.visible?'hidden':''}`}>{s.visible?'Visible':'Hidden'}</span></button>)}</div>{!sections.length && <p className="admin-empty">No sections yet.</p>}</section>
      <section className="admin-panel"><div className="admin-panel-heading"><h2>Quick actions</h2><span className="admin-small-tag">Workspace</span></div><div className="admin-quick-actions"><button onClick={add}><span><Plus size={20}/></span><div><strong>Add a new section</strong><small>Give your next idea a space</small></div><ArrowUpRight size={16}/></button><button onClick={openBrand}><span><Paintbrush size={20}/></span><div><strong>Brand & footer</strong><small>Make every detail your own</small></div><ArrowUpRight size={16}/></button><a href="/" target="_blank" rel="noreferrer"><span><ImageIcon size={20}/></span><div><strong>Preview your website</strong><small>See the published experience</small></div><ArrowUpRight size={16}/></a></div></section></div>
    <section className="admin-panel admin-layouts"><div className="admin-panel-heading"><h2>Layout distribution</h2><Layers size={15}/></div><div className="admin-donut" role="img" aria-label={slices.map(s=>`${s.type}: ${s.count}`).join(', ')} style={{background: sections.length ? `conic-gradient(${slices.filter(s=>s.count).map(s=>s.gradient).join(',')})` : '#dbeafe'}}><div><strong>{sections.length}</strong><small>sections</small></div></div><div className="admin-layout-legend">{slices.map(s=><span key={s.type}><i style={{background:s.color}}/>{s.type}<b>{s.count}</b></span>)}</div></section>
  </div>;
}
