"use client";
import { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Chip,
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
export const blankCard = (): Card => ({
  id: crypto.randomUUID(),
  title: "",
  description: "",
  image: "",
  button: "",
  href: "",
});
export const sectionMatches = (section: Section, module: string) =>
  module === "content" ||
  (module === "testimonials"
    ? section.type === "testimonials"
    : section.module
      ? section.module === module
      : module === "hero"
        ? section.type === "hero"
        : module === "about"
          ? section.id === "about" ||
            (section.type === "text" &&
              !["contact", "tech-stack"].includes(section.id))
          : module === "services"
            ? section.id === "services"
            : module === "tech-stack"
              ? section.id === "tech-stack" || section.id === "techstack"
              : module === "faq"
                ? section.id === "faq" || section.type === "faq"
                : module === "contact"
                  ? section.id === "contact" || section.type === "cta"
                  : false);
function Fields({
  item,
  update,
  csrf,
  busy,
}: {
  item: Card;
  update: (key: keyof Card, value: string) => void;
  csrf: string;
  busy: boolean;
}) {
  return (
    <div className="cms-form">
      <TextField
        label="Heading"
        value={item.title}
        onChange={(e) => update("title", e.target.value)}
        fullWidth
        disabled={busy}
      />
      <TextField
        label="Description"
        value={item.description}
        onChange={(e) => update("description", e.target.value)}
        multiline
        minRows={3}
        disabled={busy}
      />
      <ImagePicker
        csrf={csrf}
        value={item.image}
        onChange={(url) => update("image", url)}
        disabled={busy}
      />
      <div className="cms-two">
        <TextField
          label="Button label"
          value={item.button}
          onChange={(e) => update("button", e.target.value)}
          disabled={busy}
        />
        <TextField
          label="Button link"
          value={item.href}
          onChange={(e) => update("href", e.target.value)}
          disabled={busy}
          helperText="An HTTPS URL, page path or #section."
        />
      </div>
    </div>
  );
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
  const section =
    list.find((s) => s.id === selected) ||
    (list.length === 1 ? list[0] : undefined);
  function add() {
    const type =
      module === "testimonials"
        ? "testimonials"
        : module === "hero"
          ? "hero"
          : ["services", "tech-stack"].includes(module)
            ? "cards"
            : module === "contact"
              ? "cta"
              : "text";
    const item: Section = {
      ...blankCard(),
      id:
        ["services", "tech-stack", "contact", "testimonials"].includes(
          module,
        ) && !list.length
          ? module
          : crypto.randomUUID(),
      type,
      ...(module !== "content" ? { module } : {}),
      visible: true,
      cards: [],
      title:
        module === "testimonials"
          ? "Good software. Better partnerships."
          : module === "tech-stack"
            ? "Our technology stack"
            : "New section",
    };
    change((c) => c.sections.push(item));
    setSelected(item.id);
  }
  function update(key: keyof Section, value: string | boolean) {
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
  function move(id: string, offset: number) {
    change((c) => {
      const index = c.sections.findIndex((s) => s.id === id);
      if (index + offset < 0 || index + offset >= c.sections.length) return;
      [c.sections[index], c.sections[index + offset]] = [
        c.sections[index + offset],
        c.sections[index],
      ];
    });
  }
  return (
    <div className="cms-editor">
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
          <Button
            variant="outlined"
            startIcon={<Plus size={16} />}
            onClick={add}
            disabled={busy}
          >
            Add section
          </Button>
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
                  <th>Layout</th>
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
                      <small>{s.cards.length} cards</small>
                    </td>
                    <td>{s.type}</td>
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
                          aria-label={"Move up " + s.title}
                          disabled={busy || content.sections[0].id === s.id}
                          onClick={() => move(s.id, -1)}
                        >
                          <ArrowUp size={16} />
                        </IconButton>
                        <IconButton
                          aria-label={"Move down " + s.title}
                          disabled={
                            busy || content.sections.at(-1)?.id === s.id
                          }
                          onClick={() => move(s.id, 1)}
                        >
                          <ArrowDown size={16} />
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
          {module === "content" && (
            <TextField
              select
              label="Layout"
              value={section.type}
              onChange={(e) => update("type", e.target.value)}
              sx={{ mb: 3, minWidth: 200 }}
            >
              {["hero", "text", "cards", "cta", "testimonials", "techstack", "faq"].map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </TextField>
          )}
          <Fields
            item={section}
            csrf={csrf}
            busy={busy}
            update={(k, v) => update(k, v)}
          />
          <div className="cms-toolbar cms-card-heading">
            <div>
              <h3>
                {section.type === "testimonials"
                  ? "Client testimonials"
                  : "Content cards"}
              </h3>
              <p>
                {section.type === "testimonials"
                  ? "Add quotes, client details and ratings. Reorder them to choose how they appear."
                  : module === "hero"
                    ? "Floating cards alongside your hero."
                    : "Services, highlights and supporting content."}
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
                      title:
                        section.type === "testimonials"
                          ? "New client"
                          : "New card",
                      ...(section.type === "testimonials"
                        ? { role: "", company: "", rating: 0, isSample: true }
                        : {}),
                    }),
                )
              }
            >
              {section.type === "testimonials" ? "Add testimonial" : "Add card"}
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
                    : "Delete card"}
                </Button>
              </AccordionDetails>
            </Accordion>
          ))}
          {!section.cards.length && (
            <p className="cms-subtle">No cards added yet.</p>
          )}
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
