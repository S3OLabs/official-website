"use client";
import { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Chip,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormControlLabel,
  IconButton,
  MenuItem,
  Switch,
  TextField,
} from "@mui/material";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { Card, Section, SiteContent } from "@/types/content";
import { ImagePicker } from "./MediaLibrary";
import { useUi } from "@/contexts/UiProvider";
import TestimonialFields from "./TestimonialFields";
import { SITE_AREAS, sectionArea, areaDefinition, sectionMatches } from "@/lib/siteSections";
import { MAX_AUDIENCES, headlineOptions, withHeadlineOptions } from "@/lib/headline";
export { sectionMatches } from "@/lib/siteSections";
export const blankCard = (): Card => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  image: "",
  button: "",
  href: "",
});
/* The Hero heading can name several audiences, which the website shows one at a time. They are kept
   in the heading itself, in square brackets. This lists them as rows to add, remove and reorder, so
   nobody has to type the brackets. */
function HeadlineAudiences({ title, onChange, busy }: { title: string; onChange: (title: string) => void; busy: boolean }) {
 const written = headlineOptions(title);
 const [draft, setDraft] = useState<string[]>(written || []);
 if (!written) return <div className="cms-toolbar cms-card-heading"><div><h3>Audiences in the heading</h3><p>The square brackets in the heading are not one complete list, so the audiences cannot be listed here. Write the list as [first | second], or take the brackets out.</p></div></div>;
 /* The rows keep what is being typed (a trailing space, say) for as long as they still describe the heading. */
 const inStep = written.length === draft.length && written.every((option, index) => option === draft[index].replace(/\s+/g, ' ').trim());
 const list = inStep ? draft : written;
 const apply = (next: string[]) => { setDraft(next); onChange(withHeadlineOptions(title, next)); };
 const move = (from: number, to: number) => { const next = [...list]; next.splice(to, 0, next.splice(from, 1)[0]); apply(next); };
 const named = list.filter(option => option.trim()).length;
 const note = !list.length ? 'The heading does not name an audience yet. Add one and it goes at the end of the heading.'
  : named < 2 ? 'With one audience the heading stays still. Add another and the website shows them one at a time.'
  : 'The website shows these one at a time, in this order. The last one is also used in the page title.';
 return <>
  <div className="cms-toolbar cms-card-heading"><div><h3>Audiences in the heading</h3><p>{note}{list.length >= MAX_AUDIENCES ? ' The heading holds ' + MAX_AUDIENCES + ' at most.' : ''}</p></div><Button startIcon={<Plus size={16}/>} disabled={busy || list.length >= MAX_AUDIENCES} onClick={()=>apply([...list,''])}>Add audience</Button></div>
  {list.map((option,index)=><div className="cms-toolbar" key={index}>
   <TextField label={'Audience '+(index+1)} value={option} onChange={e=>apply(list.map((value,i)=>i===index?e.target.value.replace(/[[\]|]/g,''):value))} fullWidth disabled={busy}/>
   <IconButton aria-label={'Move audience '+(index+1)+' up'} disabled={busy || index===0} onClick={()=>move(index,index-1)}><ArrowUp size={16}/></IconButton>
   <IconButton aria-label={'Move audience '+(index+1)+' down'} disabled={busy || index===list.length-1} onClick={()=>move(index,index+1)}><ArrowDown size={16}/></IconButton>
   <IconButton aria-label={'Remove audience '+(index+1)} disabled={busy} onClick={()=>apply(list.filter((_,i)=>i!==index))}><Trash2 size={16}/></IconButton>
  </div>)}
 </>;
}
function heroHeadingHelp(title: string) {
 const audiences = headlineOptions(title);
 if (!audiences) return 'Square brackets hold the list of audiences, for example: the systems behind [iGaming companies | marketing agencies | your business].';
 return audiences.length ? 'The part in square brackets is the list of audiences. Add, remove or reorder them just below.' : 'To name one or more audiences at the end of this heading, add them just below.';
}
function Fields({ item, update, csrf, busy, rootSection, cardArea, updateSection }: {
 item: Card; update: (key: keyof Card, value: string) => void; csrf: string; busy: boolean;
 rootSection?: Section; cardArea?: string; updateSection?: (key: keyof Section, value: string | boolean | string[]) => void;
}) {
 const area = rootSection ? sectionArea(rootSection) : cardArea || '';
 const buttons = !!rootSection && ['hero','cta','about-cta','faq'].includes(area);
 return <div className="cms-form">
  {(!rootSection || area !== 'statistics') && <TextField label={rootSection ? 'Heading' : area === 'faq' ? 'Question' : area === 'statistics' ? 'Value' : area === 'tech-stack' ? 'Technology name' : 'Card heading'} value={item.title} onChange={e=>update('title',e.target.value)} fullWidth disabled={busy} helperText={rootSection && area === 'hero' ? heroHeadingHelp(item.title) : undefined}/>}
  {rootSection && area === 'hero' && <HeadlineAudiences title={item.title} onChange={title=>update('title',title)} busy={busy}/>}
  {((rootSection && area !== 'statistics') || (!rootSection && area !== 'tech-stack')) && <TextField label={rootSection ? 'Description' : area === 'faq' ? 'Answer' : area === 'statistics' ? 'Label' : 'Card description'} value={item.description} onChange={e=>update('description',e.target.value)} multiline minRows={area === 'statistics' ? 1 : 3} disabled={busy} fullWidth/>}
  {rootSection && ['hero','about'].includes(area) && <ImagePicker csrf={csrf} value={item.image} onChange={url=>update('image',url)} disabled={busy}/>}
  {buttons && <div className="cms-two"><TextField label="Button label" value={item.button} onChange={e=>update('button',e.target.value)} disabled={busy}/><TextField label="Button link" value={item.href} onChange={e=>update('href',e.target.value)} disabled={busy} helperText="An HTTPS URL, page path or #section."/></div>}
  {rootSection && updateSection && ['hero','cta','about-cta'].includes(area) && <div className="cms-two"><TextField label="Secondary button label" value={rootSection.secondaryButton || ''} onChange={e=>updateSection('secondaryButton',e.target.value)} disabled={busy}/><TextField label="Secondary button link" value={rootSection.secondaryHref || ''} onChange={e=>updateSection('secondaryHref',e.target.value)} disabled={busy}/></div>}
  {rootSection && updateSection && area === 'hero' && <>
   <div className="cms-toolbar cms-card-heading"><div><h3>Background videos</h3><p>MP4 or WebM URLs. The Hero image is used when the list is empty or autoplay is off.</p></div><Button startIcon={<Plus size={16}/>} disabled={busy || (rootSection.videos?.length || 0) >= 8} onClick={()=>updateSection('videos',[...(rootSection.videos || []),''])}>Add video</Button></div>
   {(rootSection.videos || []).map((video,index)=><div className="cms-toolbar" key={index}><TextField label={'Video URL '+(index+1)} value={video} onChange={e=>updateSection('videos',rootSection.videos!.map((value,i)=>i===index?e.target.value:value))} fullWidth disabled={busy} helperText="/videos/file.mp4 or an HTTPS video URL"/><IconButton aria-label={'Remove video '+(index+1)} disabled={busy} onClick={()=>updateSection('videos',rootSection.videos!.filter((_,i)=>i!==index))}><Trash2 size={16}/></IconButton></div>)}
   <FormControlLabel control={<Switch checked={rootSection.autoplay !== false} onChange={e=>updateSection('autoplay',e.target.checked)} disabled={busy}/>} label="Autoplay background videos"/>
  </>}
 </div>;
}
export default function SiteEditor({
  module,
  content,
  change,
  csrf,
  busy,
  save,
  dirty,
}: {
  module: string;
  content: SiteContent;
  change: (fn: (c: SiteContent) => void) => void;
  csrf: string;
  busy: boolean;
  save: () => void;
  dirty: boolean;
}) {
  const { confirm } = useUi();
  const [selected, setSelected] = useState<string | null>(null);
  const list = content.sections.filter((s) => sectionMatches(s, module));
  const section = list.find((s) => s.id === selected) || list[0];
  const [adding, setAdding] = useState(false);
  const [newArea, setNewArea] = useState('');
  const available = SITE_AREAS.filter(area => !content.sections.some(section => sectionArea(section) === area.id) && sectionMatches({id:area.id,module:area.id,type:area.type} as Section,module));
  function add() { if (available.length) { setNewArea(available[0].id); setAdding(true); } }
  function createSection() {
    const choice = available.find(area => area.id === newArea); if (!choice) return;
    const item: Section = {...blankCard(),id:choice.id,module:choice.id,type:choice.type,visible:true,cards:[],title:choice.label};
    change(content=>content.sections.push(item));setSelected(item.id);setAdding(false);
  }
  function update(key: keyof Section, value: string | boolean | string[]) {
    if (!section) return;
    change((c) => {
      const s = c.sections.find((s) => s.id === section.id)!;
      Object.assign(s, { [key]: value });
    });
  }
  async function remove(id: string) {
    if (
      await confirm(
        "Delete this section and its cards? Publish changes to update the website.",
      )
    ) {
      change((c) => {
        c.sections = c.sections.filter((s) => s.id !== id);
      });
      setSelected(null);
    }
  }
  return (
    <div className="cms-editor">
      <Dialog open={adding} onClose={()=>setAdding(false)} fullWidth maxWidth="sm"><DialogTitle>Add website section</DialogTitle><DialogContent><TextField select label="Website area" value={newArea} onChange={e=>setNewArea(e.target.value)} fullWidth sx={{mt:1}}>{available.map(area=><MenuItem key={area.id} value={area.id}>{area.label}</MenuItem>)}</TextField></DialogContent><DialogActions><Button onClick={()=>setAdding(false)}>Cancel</Button><Button variant="contained" disabled={busy || !newArea} onClick={createSection}>Add section</Button></DialogActions></Dialog>
      <section className="cms-panel">
        <div className="cms-toolbar">
          <div>
            <h2>
              {module === "hero"
                ? "Hero section"
                : module === "content"
                  ? "Website sections"
                  : module === "tech-stack"
                    ? "Technology stack"
                    : module.charAt(0).toUpperCase() +
                      module.slice(1) +
                      " content"}
            </h2>
            <p>Edit your content, images and display order.</p>
          </div>
          {!!available.length && <Button
            variant="outlined"
            startIcon={<Plus size={16} />}
            onClick={add}
            disabled={busy || !available.length}
          >
            Add section
          </Button>}
        </div>
        {!list.length ? (
          <div className="cms-empty">
            <h3>No content yet</h3>
            <p>Add a section to start building this part of your website.</p>
          </div>
        ) : (
          <div className="cms-table-wrap">
            <table className="cms-table">
              <thead>
                <tr>
                  <th>Heading</th>
                  <th>Website area</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr
                    key={s.id}
                    className={s.id === section?.id ? "cms-selected-row" : ""}
                  >
                    <td>
                      <strong>{s.title || "Untitled section"}</strong>
                      {areaDefinition(s)?.cards && <small>{s.cards.length} items</small>}
                    </td>
                    <td>{areaDefinition(s)?.label || s.module || s.id}</td>
                    <td>
                      <Chip
                        size="small"
                        label={s.visible ? "Visible" : "Hidden"}
                        variant="outlined"
                        color={s.visible ? "success" : "default"}
                      />
                    </td>
                    <td>
                      <div className="cms-actions">
                        <IconButton
                          aria-label={"Edit " + s.title}
                          onClick={() => setSelected(s.id)}
                        >
                          <Pencil size={16} />
                        </IconButton>
                        <IconButton
                          color="error"
                          aria-label={"Delete " + s.title}
                          disabled={busy}
                          onClick={() => remove(s.id)}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {section && (
        <section className="cms-panel">
          <div className="cms-toolbar">
            <div>
              <h2>Edit section</h2>
              <p>{section.title || "Untitled section"}</p>
            </div>
            <FormControlLabel
              control={
                <Switch
                  checked={section.visible}
                  onChange={(e) => update("visible", e.target.checked)}
                  disabled={busy}
                />
              }
              label="Visible"
            />
          </div>
          <Fields
            item={section}
            rootSection={section}
            updateSection={update}
            csrf={csrf}
            busy={busy}
            update={(k, v) => update(k, v)}
          />
          {areaDefinition(section)?.cards && <>
          <div className="cms-toolbar cms-card-heading">
            <div>
              <h3>
                {section.type === "testimonials"
                  ? "Client testimonials"
                  : sectionArea(section) === "statistics" ? "Company figures" : sectionArea(section) === "faq" ? "Questions and answers" : sectionArea(section) === "tech-stack" ? "Technologies" : sectionArea(section) === "process" ? "Process steps" : "Content items"}
              </h3>
              <p>
                {section.type === "testimonials"
                  ? "Add quotes, client details and ratings. Reorder them to choose how they appear."
                  : sectionArea(section) === "statistics" ? "Use verified company figures before enabling this section." : "Items shown in this website area."}
              </p>
            </div>
            <Button
              startIcon={<Plus size={16} />}
              disabled={busy}
              onClick={() =>
                change((c) =>
                  c.sections
                    .find((s) => s.id === section.id)!
                    .cards.push({
                      ...blankCard(),
                      title: "",
                      ...(section.type === "testimonials"
                        ? { role: "", company: "", rating: 0, isSample: true }
                        : {}),
                    }),
                )
              }
            >
              {section.type === "testimonials" ? "Add testimonial" : sectionArea(section) === "statistics" ? "Add figure" : sectionArea(section) === "faq" ? "Add question" : sectionArea(section) === "tech-stack" ? "Add technology" : sectionArea(section) === "process" ? "Add step" : "Add item"}
            </Button>
          </div>
          {section.cards.map((card, cardIndex) => (
            <Accordion
              key={card.id}
              disableGutters
              elevation={0}
              sx={{
                mb: 1,
                border: "1px solid",
                borderColor: "divider",
                "&:before": { display: "none" },
              }}
            >
              <AccordionSummary expandIcon={<ChevronDown size={18} />}>
                <strong>{card.title || "Untitled card"}</strong>
              </AccordionSummary>
              <AccordionDetails>
                {section.type !== "testimonials" && <div className="cms-toolbar"><span className="cms-subtle">Item {cardIndex+1}</span><div className="cms-actions">{[-1,1].map(direction=><IconButton key={direction} aria-label={direction<0?"Move item up":"Move item down"} disabled={busy || (direction<0?cardIndex===0:cardIndex===section.cards.length-1)} onClick={()=>change(content=>{const cards=content.sections.find(item=>item.id===section.id)!.cards;[cards[cardIndex],cards[cardIndex+direction]]=[cards[cardIndex+direction],cards[cardIndex]];})}>{direction<0?<ArrowUp size={16}/>:<ArrowDown size={16}/>}</IconButton>)}</div></div>}
                {section.type === "testimonials" && (
                  <div className="cms-toolbar">
                    <Chip
                      size="small"
                      label={
                        card.isSample ? "Sample testimonial" : "Client feedback"
                      }
                      variant="outlined"
                    />
                    <div className="cms-actions">
                      {[-1, 1].map((direction) => (
                        <IconButton
                          key={direction}
                          aria-label={
                            direction < 0
                              ? "Move testimonial up"
                              : "Move testimonial down"
                          }
                          disabled={
                            busy ||
                            (direction < 0
                              ? cardIndex === 0
                              : cardIndex === section.cards.length - 1)
                          }
                          onClick={() =>
                            change((c) => {
                              const cards = c.sections.find(
                                (s) => s.id === section.id,
                              )!.cards;
                              [cards[cardIndex], cards[cardIndex + direction]] =
                                [
                                  cards[cardIndex + direction],
                                  cards[cardIndex],
                                ];
                            })
                          }
                        >
                          {direction < 0 ? (
                            <ArrowUp size={16} />
                          ) : (
                            <ArrowDown size={16} />
                          )}
                        </IconButton>
                      ))}
                    </div>
                  </div>
                )}
                {section.type === "testimonials" ? (
                  <TestimonialFields
                    item={card}
                    csrf={csrf}
                    busy={busy}
                    update={(key, value) =>
                      change((c) =>
                        Object.assign(
                          c.sections
                            .find((s) => s.id === section.id)!
                            .cards.find((item) => item.id === card.id)!,
                          { [key]: value },
                        ),
                      )
                    }
                  />
                ) : (
                  <Fields
                    item={card}
                    cardArea={sectionArea(section)}
                    csrf={csrf}
                    busy={busy}
                    update={(key, value) =>
                      change((c) =>
                        Object.assign(
                          c.sections
                            .find((s) => s.id === section.id)!
                            .cards.find((i) => i.id === card.id)!,
                          { [key]: value },
                        ),
                      )
                    }
                  />
                )}
                <Button
                  color="error"
                  disabled={busy}
                  startIcon={<Trash2 size={16} />}
                  sx={{ mt: 2 }}
                  onClick={async () => {
                    if (
                      await confirm(
                        section.type === "testimonials"
                          ? "Delete this testimonial? Publish changes to update the website."
                          : "Delete this card? Publish changes to update the website.",
                      )
                    )
                      change((c) => {
                        const s = c.sections.find((s) => s.id === section.id)!;
                        s.cards = s.cards.filter((i) => i.id !== card.id);
                      });
                  }}
                >
                  {section.type === "testimonials"
                    ? "Delete testimonial"
                    : "Delete item"}
                </Button>
              </AccordionDetails>
            </Accordion>
          ))}
          {!section.cards.length && (
            <p className="cms-subtle">No items yet. This area stays hidden until an item is added.</p>
          )}
          </>}
        </section>
      )}
      <div className="cms-save-bar">
        <span>
          {dirty
            ? "You have unpublished changes."
            : "All changes are published."}
        </span>
        <Button variant="contained" disabled={busy || !dirty} onClick={save}>
          {busy ? "Publishing…" : "Publish changes"}
        </Button>
      </div>
    </div>
  );
}
