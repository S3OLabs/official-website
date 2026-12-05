import { Accordion, AccordionSummary, AccordionDetails, Button, IconButton, TextField, MenuItem, Switch, FormControlLabel, Tooltip } from '@mui/material';
import { ArrowDown, ArrowUp, ChevronDown, FileText, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { Card, Section } from '@/types/content';
export function ContentFields({ item, update, disabled }: { item: Card; update: (key: keyof Card, value: string) => void; disabled: boolean }) {
  return <div className="admin-fields">
    <TextField label="Heading" value={item.title} onChange={e=>update('title',e.target.value)} disabled={disabled} fullWidth className="admin-field-wide" size="small"/>
    <TextField label="Description" value={item.description} onChange={e=>update('description',e.target.value)} disabled={disabled} multiline minRows={3} fullWidth className="admin-field-wide" size="small"/>
    <TextField label="Image URL" placeholder="https://…" value={item.image} onChange={e=>update('image',e.target.value)} disabled={disabled} fullWidth className="admin-field-wide" helperText="Use a publicly accessible HTTPS image URL." size="small"/>
    <TextField label="Button label" value={item.button} onChange={e=>update('button',e.target.value)} disabled={disabled} fullWidth size="small"/>
    <TextField label="Button link" placeholder="#contact or https://…" value={item.href} onChange={e=>update('href',e.target.value)} disabled={disabled} fullWidth size="small"/>
  </div>;
}
export default function SectionEditor({ section, index, total, busy, update, changeCard, removeCard, addCard, remove, move }: {
  section: Section; index: number; total: number; busy: boolean;
  update: (key: keyof Section, value: string | boolean) => void;
  changeCard: (id:string,key:keyof Card,value:string)=>void;
  removeCard: (id:string)=>void; addCard:()=>void; remove:()=>void; move:(direction:number)=>void;
}) {
  return <div className="admin-editor-detail"><section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-overline">SECTION {String(index+1).padStart(2,'0')}</span><h2>{section.title || 'Untitled section'}</h2></div><div className="admin-editor-actions"><Tooltip title="Move up"><span><IconButton aria-label="Move section up" disabled={busy||index===0} onClick={()=>move(-1)}><ArrowUp size={17}/></IconButton></span></Tooltip><Tooltip title="Move down"><span><IconButton aria-label="Move section down" disabled={busy||index===total-1} onClick={()=>move(1)}><ArrowDown size={17}/></IconButton></span></Tooltip><Tooltip title="Delete section"><IconButton color="error" aria-label="Delete section" disabled={busy} onClick={remove}><Trash2 size={17}/></IconButton></Tooltip></div></div>
    <div className="admin-section-options"><TextField select label="Section layout" value={section.type} onChange={e=>update('type',e.target.value)} disabled={busy} size="small">{[['hero','Hero'],['text','Text section'],['cards','Card grid'],['cta','Call to action']].map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}</TextField><FormControlLabel control={<Switch checked={section.visible} onChange={e=>update('visible',e.target.checked)} disabled={busy} size="small"/>} label="Visible on website"/></div>
    <ContentFields item={section} update={(k,v)=>update(k,v)} disabled={busy}/>
    </section><section className="admin-panel"><div className="admin-panel-heading"><div><h2>Content cards <span className="admin-count">{section.cards.length}</span></h2><p>Update the details inside this section.</p></div><Button size="small" variant="outlined" startIcon={<Plus size={15}/>} disabled={busy} onClick={addCard}>Add card</Button></div>
    {section.cards.map(card=><Accordion key={card.id} disableGutters elevation={0} className="admin-card-accordion"><AccordionSummary expandIcon={<ChevronDown size={17}/>}><GripVertical size={16}/><span>{card.title || 'Untitled card'}</span><small>{card.image?'Has image':'Text card'}</small></AccordionSummary><AccordionDetails><ContentFields item={card} update={(k,v)=>changeCard(card.id,k,v)} disabled={busy}/><Button color="error" startIcon={<Trash2 size={15}/>} disabled={busy} onClick={()=>removeCard(card.id)}>Delete card</Button></AccordionDetails></Accordion>)}
    {!section.cards.length && <div className="admin-empty"><FileText size={26}/><p>No cards in this section yet. Add one to get started.</p></div>}
    </section></div>;
}
