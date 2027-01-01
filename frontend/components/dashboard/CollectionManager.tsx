"use client";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Pagination,
  TextField,
} from "@mui/material";
import {
  FileText,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  cmsApi,
  type CollectionRecord,
  type PageResult,
} from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";
import { ImagePicker } from "./MediaLibrary";
const empty = (projects: boolean, services: boolean): CollectionRecord => ({
  id: "",
  slug: "",
  status: "DRAFT",
  category: "",
  image: "",
  ...(projects
    ? { name: "", overview: "", url: "", technologies: [] }
    : services ? { title: "", shortDescription: "", fullDescription: "" } : { title: "", excerpt: "", content: "", tags: [] }),
});
export default function CollectionManager({
  module,
  csrf,
}: {
  module: "projects" | "blog" | "services";
  csrf: string;
}) {
  const projects = module === "projects";
  const services = module === "services";
  const singular = projects ? "project" : services ? "service" : "article";
  const plural = projects ? "projects" : services ? "services" : "articles";
  const { notify, confirm } = useUi();
  const [data, setData] = useState<PageResult<CollectionRecord> | null>(null);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<CollectionRecord | null>(null);
  const [changed, setChanged] = useState(false);
  const [tags, setTags] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(
        await cmsApi<PageResult<CollectionRecord>>(
          "admin/collections/" +
            module +
            "?page=" +
            page +
            "&q=" +
            encodeURIComponent(search),
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [module, page, search]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (changed) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);
  function edit(record: CollectionRecord) {
    setItem(structuredClone(record));
    setTags((projects ? record.technologies : record.tags)?.join(", ") || "");
    setChanged(false);
    setSlugEdited(!!record.id);
  }
  function field(key: keyof CollectionRecord, value: string) {
    if (!item) return;
    if (key === "slug") setSlugEdited(true);
    setItem({ ...item, [key]: value });
    setChanged(true);
  }
  async function close() {
    if (busy) return;
    if (
      changed &&
      !(await confirm("Discard the changes to this " + singular + "?", {
        title: "Unsaved changes",
        confirmLabel: "Discard",
      }))
    )
      return;
    setItem(null);
    setChanged(false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setBusy(true);
    try {
      const body = {
        ...item,
        ...(!services ? { [projects ? "technologies" : "tags"]: tags.split(",").map(s => s.trim()).filter(Boolean) } : {}),
      };
      await cmsApi(
        "admin/collections/" + module + (item.id ? "/" + item.id : ""),
        { method: item.id ? "PUT" : "POST", body: JSON.stringify(body) },
        csrf,
      );
      notify(
        item.status === "PUBLISHED"
          ? "Published to your website."
          : "Draft saved.",
        "success",
      );
      setItem(null);
      setChanged(false);
      await load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function remove(record: CollectionRecord) {
    if (
      !(await confirm(
        "Delete “" +
          (record.name || record.title) +
          "”? This also removes it from the public website.",
      ))
    )
      return;
    setBusy(true);
    try {
      await cmsApi(
        "admin/collections/" + module + "/" + record.id,
        { method: "DELETE" },
        csrf,
      );
      notify("Deleted successfully.", "success");
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cms-panel">
      <div className="cms-toolbar">
        <div>
          <h2>
            {"All " + plural}{" "}
            <span className="cms-count">{data?.total ?? 0}</span>
          </h2>
          <p>
            {projects
              ? "Showcase your work, services and technology."
              : services ? "Published services appear on the homepage and Services pages." : "Write, organise and publish your insights."}
          </p>
        </div>
        <Button
          variant="contained"
          startIcon={<Plus size={16} />}
          onClick={() => edit(empty(projects, services))}
        >
          Add {singular}
        </Button>
      </div>
      <TextField
        size="small"
        placeholder={"Search " + plural}
        slotProps={{
          input: {
            startAdornment: <Search size={17} style={{ marginRight: 10 }} />,
          },
          htmlInput: { "aria-label": "Search records" },
        }}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        sx={{ mb: 3, width: { xs: "100%", sm: 320 } }}
      />
      {error && (
        <Alert severity="error" action={<Button onClick={load}>Retry</Button>}>
          {error}
        </Alert>
      )}
      {loading ? (
        <div className="cms-empty">
          <CircularProgress size={25} />
        </div>
      ) : !!data?.items.length ? (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>{projects ? "Project" : services ? "Service" : "Article"}</th>
                <th>Category</th>
                {!services && <th>{projects ? "Technology" : "Tags"}</th>}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((record) => (
                <tr key={record.id}>
                  <td>
                    <div className="cms-record">
                      {record.image ? (
                        <img src={record.image} alt="" />
                      ) : (
                        <span className="cms-record-icon">
                          {projects ? (
                            <FolderKanban size={18} />
                          ) : (
                            <FileText size={18} />
                          )}
                        </span>
                      )}
                      <div>
                        <strong>{record.name || record.title}</strong>
                        <small>/{record.slug}</small>
                      </div>
                    </div>
                  </td>
                  <td>{record.category || "—"}</td>
                  {!services && <td>
                    <div className="cms-tags">
                      {(projects ? record.technologies : record.tags)
                        ?.slice(0, 3)
                        .map((t) => (
                          <Chip key={t} label={t} size="small" />
                        ))}
                    </div>
                  </td>}
                  <td>
                    <Chip
                      label={
                        record.status === "PUBLISHED" ? "Published" : "Draft"
                      }
                      size="small"
                      color={
                        record.status === "PUBLISHED" ? "success" : "default"
                      }
                      variant="outlined"
                    />
                  </td>
                  <td>
                    <div className="cms-actions">
                      <IconButton
                        aria-label={"Edit " + (record.name || record.title)}
                        onClick={() => edit(record)}
                      >
                        <Pencil size={16} />
                      </IconButton>
                      <IconButton
                        color="error"
                        disabled={busy}
                        aria-label={"Delete " + (record.name || record.title)}
                        onClick={() => remove(record)}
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
      ) : (
        !error && (
          <div className="cms-empty">
            {projects ? <FolderKanban size={34} /> : <FileText size={34} />}
            <h3>
              {search
                ? "No matching records"
                : "No " + plural + " yet"}
            </h3>
            <p>
              {search
                ? "Try another search."
                : "Create your first " +
                  singular +
                  " and save it as a draft or publish it."}
            </p>
          </div>
        )
      )}
      {data && data.total > 12 && (
        <Pagination
          count={Math.ceil(data.total / 12)}
          page={page}
          onChange={(_, p) => setPage(p)}
          sx={{ mt: 3 }}
        />
      )}
      <Dialog open={!!item} onClose={close} fullWidth maxWidth="md">
        <form onSubmit={save}>
          <DialogTitle>
            {item?.id ? "Edit" : "New"} {singular}
          </DialogTitle>
          <DialogContent>
            <div className="cms-form">
              <TextField
                autoFocus
                label={projects ? "Project name" : services ? "Service title" : "Article title"}
                value={item?.name ?? item?.title ?? ""}
                required
                fullWidth
                onChange={(e) => {
                  if (!item) return;
                  const value = e.target.value;
                  setItem({
                    ...item,
                    [projects ? "name" : "title"]: value,
                    ...(!slugEdited
                      ? {
                          slug: value
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                        }
                      : {}),
                  });
                  setChanged(true);
                }}
              />
              <div className="cms-two">
                <TextField
                  label="Slug"
                  value={item?.slug || ""}
                  onChange={(e) => field("slug", e.target.value)}
                  helperText="Unique URL name, e.g. customer-portal"
                  required
                  slotProps={{
                    htmlInput: { pattern: "[a-z0-9]+(-[a-z0-9]+)*" },
                  }}
                />
                <TextField
                  label="Category"
                  value={item?.category || ""}
                  onChange={(e) => field("category", e.target.value)}
                />
              </div>
              <TextField
                label={projects ? "Overview" : services ? "Short description" : "Excerpt"}
                value={item?.overview ?? item?.shortDescription ?? item?.excerpt ?? ""}
                onChange={(e) =>
                  field(projects ? "overview" : services ? "shortDescription" : "excerpt", e.target.value)
                }
                multiline
                minRows={3}
              />
              {!projects && (
                <TextField
                  label={services ? "Full description" : "Article content"}
                  value={(services ? item?.fullDescription : item?.content) || ""}
                  onChange={(e) => field(services ? "fullDescription" : "content", e.target.value)}
                  multiline
                  minRows={8}
                  helperText="Plain text. Separate paragraphs with a blank line."
                />
              )}
              {!services && <TextField
                label={projects ? "Technologies" : "Tags"}
                value={tags}
                onChange={(e) => {
                  setTags(e.target.value);
                  setChanged(true);
                }}
                helperText="Separate items with commas."
              />}
              {projects && (
                <TextField
                  label="Project link"
                  value={item?.url || ""}
                  onChange={(e) => field("url", e.target.value)}
                  placeholder="https://example.com"
                />
              )}
              <ImagePicker
                csrf={csrf}
                value={item?.image || ""}
                onChange={(value) => field("image", value)}
                disabled={busy}
              />
              <TextField
                select
                label="Publication status"
                value={item?.status || "DRAFT"}
                onChange={(e) => field("status", e.target.value)}
                helperText="Only published records appear on the public website."
              >
                <MenuItem value="DRAFT">Draft</MenuItem>
                <MenuItem value="PUBLISHED">Published</MenuItem>
              </TextField>
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy
                ? "Saving…"
                : item?.status === "PUBLISHED"
                  ? "Save & publish"
                  : "Save draft"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </section>
  );
}
