"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Avatar,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Slider,
  Switch,
  TextField,
  ThemeProvider,
  createTheme,
} from "@mui/material";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Box,
  BriefcaseBusiness,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  Link2,
  LogOut,
  Mail,
  Menu,
  Monitor,
  MessageSquareQuote,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  Users,
  HelpCircle,
  Wand2,
  X,
} from "lucide-react";
import {
  cmsApi,
  type CollectionRecord,
  type PageResult,
  type MediaAsset,
} from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";
import type { MotionSettings, SiteContent } from "@/types/content";
import CollectionManager from "./CollectionManager";
import { ImagePicker } from "./MediaLibrary";
import SiteEditor from "./SiteEditor";
import { MediaLibrary } from "./MediaLibrary";
import {
  formatDate,
  type Activity as ActivityRecord,
  activityLabel,
} from "./ContentOverview";
import "@/app/admin/admin.css";
const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#3b82f6", contrastText: "#0f1219" },
    secondary: { main: "#60a5fa" },
    background: { default: "#0f1219", paper: "#161b26" },
    text: { primary: "#f1f3f8", secondary: "#94a3b8" },
    divider: "#252d3b",
    success: { main: "#34d399" },
    error: { main: "#f87171" },
  },
  typography: {
    fontFamily: "var(--font-dm), sans-serif",
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiTextField: { defaultProps: { size: "small" } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: "#111827" } },
    },
    MuiDialog: { styleOverrides: { paper: { backgroundImage: "none" } } },
  },
});
const navigation = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    group: "Overview",
  },
  { id: "hero", label: "Hero", icon: Monitor, group: "Website" },
  { id: "about", label: "About", icon: UserRound },
  { id: "services", label: "Services", icon: BriefcaseBusiness },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "blog", label: "Blog", icon: FileText },
  { id: "tech-stack", label: "Tech Stack", icon: Code2 },
  { id: "testimonials", label: "Testimonials", icon: MessageSquareQuote },
  { id: "faq", label: "FAQ", icon: HelpCircle },
  { id: "team", label: "Leadership", icon: Users, group: "People" },
  { id: "contact", label: "Contact", icon: Mail },
  { id: "content", label: "All Sections", icon: Layers },
  { id: "media", label: "Uploads", icon: ImageIcon, group: "Manage" },
  { id: "users", label: "Users", icon: Users },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "contacts", label: "Messages", icon: Inbox },
  { id: "settings", label: "Site Settings", icon: Settings },
  { id: "motion", label: "Animation", icon: Wand2 },
  { id: "activity", label: "Activity Log", icon: Activity },
];
const descriptions: Record<string, string> = {
  dashboard: "A clear view of your website and everything behind it.",
  hero: "Make your first impression count.",
  about: "Tell the story behind your company.",
  services: "Manage the services your company offers.",
  projects: "Bring your best work into the spotlight.",
  blog: "Share your knowledge, ideas and updates.",
  "tech-stack": "Show the technologies behind your work.",
  testimonials: "Manage client quotes, profiles and feedback.",
  faq: "Manage frequently asked questions and answers.",
  team: "Manage your leadership team members.",
  contact: "Help visitors start a conversation.",
  content: "Manage every section of your homepage.",
  media: "One home for all your website images.",
  settings: "Manage your brand and site identity.",
  motion: "Control how lively your website's animations feel.",
  activity: "The latest changes and account activity.",
  users: "Manage accounts, roles and permissions.",
  analytics: "Website traffic, engagement and performance.",
  contacts: "Messages from your contact form.",
};
const DEFAULT_MOTION: MotionSettings = {
  speed: 1,
  intensity: 1,
  autoplay: true,
};
export default function AdminConsole({
  module = "dashboard",
}: {
  module?: string;
}) {
  const router = useRouter();
  const { notify, confirm } = useUi();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [csrf, setCsrf] = useState("");
  const [email, setEmail] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mobile, setMobile] = useState(false);
  const [logs, setLogs] = useState<ActivityRecord[]>([]);
  const [updated, setUpdated] = useState("");
  const [stats, setStats] = useState<{
    projects: number;
    blog: number;
    media: number;
  } | null>(null);
  const title = navigation.find((n) => n.id === module)?.label || "Dashboard";
  const refresh = useCallback(async () => {
    const [log, p, b, m] = await Promise.all([
      cmsApi<ActivityRecord[]>("admin/activity"),
      cmsApi<PageResult<CollectionRecord>>("admin/collections/projects"),
      cmsApi<PageResult<CollectionRecord>>("admin/collections/blog"),
      cmsApi<PageResult<MediaAsset>>("admin/media"),
    ]);
    setLogs(log);
    setStats({ projects: p.total, blog: b.total, media: m.total });
  }, []);
  useEffect(() => {
    let active = true;
    (async () => {
      setError("");
      const me = await cmsApi<{ email: string; csrfToken: string }>("auth/me");
      const page = await cmsApi<{ seo: SiteContent; updatedAt: string }>(
        "admin/content",
      );
      if (!active) return;
      setEmail(me.email);
      setCsrf(me.csrfToken);
      setContent(page.seo);
      setUpdated(page.updatedAt);
      await refresh();
    })().catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [refresh]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
  function change(fn: (c: SiteContent) => void) {
    if (!content || busy) return;
    const copy = structuredClone(content);
    fn(copy);
    setContent(copy);
    setDirty(true);
  }
  async function navigate(id: string) {
    if (id === module) {
      setMobile(false);
      return;
    }
    if (
      dirty &&
      !(await confirm("Discard your unpublished changes before leaving?", {
        title: "Unsaved changes",
        confirmLabel: "Discard",
      }))
    )
      return;
    router.push(id === "dashboard" ? "/admin" : "/admin/" + id);
    setMobile(false);
  }
  async function publish() {
    if (!content || busy) return;
    setBusy(true);
    try {
      const result = await cmsApi<{ updatedAt: string }>(
        "admin/content",
        { method: "PUT", body: JSON.stringify(content) },
        csrf,
      );
      setDirty(false);
      setUpdated(result.updatedAt);
      notify("Published. Your website is up to date.", "success");
      await refresh();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    if (
      dirty &&
      !(await confirm("Discard your unpublished changes and sign out?", {
        title: "Unsaved changes",
        confirmLabel: "Sign out",
      }))
    )
      return;
    try {
      await cmsApi("auth/logout", { method: "POST" }, csrf);
      notify("Signed out successfully.", "success");
      router.replace("/login");
      router.refresh();
    } catch (e) {
      notify((e as Error).message, "error");
    }
  }
  return (
    <ThemeProvider theme={theme}>
      <div className="cms-shell">
        {mobile && (
          <button
            className="cms-backdrop"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
        )}
        <aside
          className={"cms-sidebar " + (mobile ? "is-open" : "")}
          aria-label="Admin navigation"
        >
          <div className="cms-brand">
            <span className="cms-brand-icon">
              <Box size={23} />
            </span>
            <div>
              S3O Labs<small>ADMIN WORKSPACE</small>
            </div>
            <IconButton
              className="cms-mobile-close"
              aria-label="Close navigation"
              onClick={() => setMobile(false)}
            >
              <X size={18} />
            </IconButton>
          </div>
          <div className="cms-nav">
            {navigation.map((n) => (
              <div key={n.id}>
                {n.group && <p className="cms-nav-group">{n.group}</p>}
                <a
                  href={n.id === "dashboard" ? "/admin" : "/admin/" + n.id}
                  aria-current={n.id === module ? "page" : undefined}
                  className={n.id === module ? "active" : ""}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                    e.preventDefault();
                    void navigate(n.id);
                  }}
                >
                  <n.icon size={18} />
                  <span>{n.label}</span>
                  {n.id === module && <ChevronRight size={14} />}
                </a>
              </div>
            ))}
          </div>
          <div className="cms-sidebar-bottom">
            <div className="cms-workspace-status">
              <span /> Website connected
              <small>Content changes are yours to publish.</small>
            </div>
            <button onClick={logout}>
              <LogOut size={17} />
              Sign out
            </button>
          </div>
        </aside>
        <div className="cms-workspace">
          <header className="cms-topbar">
            <div>
              <IconButton
                className="cms-mobile-menu"
                aria-label="Open navigation"
                onClick={() => setMobile(true)}
              >
                <Menu size={20} />
              </IconButton>
              <span className="cms-breadcrumb">
                Workspace <ChevronRight size={13} />
              </span>
              <strong>{title}</strong>
            </div>
            <div className="cms-account">
              <Link href="/" target="_blank" className="cms-preview-link">
                <ExternalLink size={15} />
                View website
              </Link>
              <span className="cms-topbar-divider" />
              <div>
                <strong>{email.split("@")[0] || "Super Admin"}</strong>
                <small>SUPER ADMIN</small>
              </div>
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  bgcolor: "#1e3a5f",
                  color: "#93c5fd",
                  fontSize: 13,
                }}
              >
                {email.slice(0, 2).toUpperCase() || "SA"}
              </Avatar>
            </div>
          </header>
          <main className="cms-main">
            <div className="cms-page-heading">
              <div>
                <span className="cms-eyebrow">
                  S3O Labs / {title.toUpperCase()}
                </span>
                <h1>{module === "dashboard" ? "Welcome back." : title}</h1>
                <p>{descriptions[module]}</p>
              </div>
              {content &&
              [
                "hero",
                "about",
                "services",
                "tech-stack",
                "testimonials",
                "faq",
                "contact",
                "content",
                "settings",
                "motion",
              ].includes(module) ? (
                <Button
                  variant="contained"
                  startIcon={<Save size={16} />}
                  disabled={!dirty || busy}
                  onClick={publish}
                >
                  {busy ? "Publishing…" : "Publish changes"}
                </Button>
              ) : (
                <Button
                  component={Link}
                  href={
                    module === "blog"
                      ? "/blog"
                      : module === "projects"
                        ? "/projects"
                        : "/"
                  }
                  target="_blank"
                  variant="outlined"
                  startIcon={<ExternalLink size={15} />}
                >
                  Preview website
                </Button>
              )}
            </div>
            {error && (
              <Alert
                severity="error"
                sx={{ mb: 3 }}
                action={
                  <Button onClick={() => location.reload()}>Retry</Button>
                }
              >
                {error}
              </Alert>
            )}
            {!content && !error && (
              <div className="cms-loading">
                <CircularProgress />
                <p>Loading your workspace…</p>
              </div>
            )}
            {content && module === "dashboard" && (
              <>
                <div className="cms-stats">
                  {[
                    {
                      label: "Website sections",
                      value: content.sections.length,
                      note:
                        content.sections.filter((s) => s.visible).length +
                        " visible on your website",
                      icon: Layers,
                      target: "content",
                    },
                    {
                      label: "Projects",
                      value: stats?.projects,
                      note: "Portfolio entries",
                      icon: FolderKanban,
                      target: "projects",
                    },
                    {
                      label: "Articles",
                      value: stats?.blog,
                      note: "Drafts and published posts",
                      icon: FileText,
                      target: "blog",
                    },
                    {
                      label: "Uploaded images",
                      value: stats?.media,
                      note: "Available in your library",
                      icon: ImageIcon,
                      target: "media",
                    },
                  ].map((s) => (
                    <button
                      className="cms-stat"
                      key={s.label}
                      onClick={() => navigate(s.target)}
                    >
                      <div>
                        <span>{s.label}</span>
                        <s.icon size={19} />
                      </div>
                      <strong>{s.value ?? "—"}</strong>
                      <small>{s.note}</small>
                    </button>
                  ))}
                </div>
                <div className="cms-overview-grid">
                  <section className="cms-panel cms-quick-panel">
                    <div className="cms-toolbar">
                      <div>
                        <h2>Your website, at a glance</h2>
                        <p>Everything you need to keep your content moving.</p>
                      </div>
                      <Globe size={21} />
                    </div>
                    <div className="cms-module-grid">
                      {navigation
                        .filter((n) =>
                          [
                            "hero",
                            "about",
                            "services",
                            "projects",
                            "blog",
                            "tech-stack",
                          ].includes(n.id),
                        )
                        .map((n) => (
                          <button key={n.id} onClick={() => navigate(n.id)}>
                            <span className="cms-module-icon">
                              <n.icon size={22} />
                            </span>
                            <strong>{n.label}</strong>
                            <p>{descriptions[n.id]}</p>
                            <span className="cms-module-action">
                              Manage content <ArrowUpRight size={15} />
                            </span>
                          </button>
                        ))}
                    </div>
                  </section>
                  <div className="cms-overview-aside">
                    <section className="cms-panel cms-publish-card">
                      <span className="cms-circle-icon">
                        <ShieldCheck size={25} />
                      </span>
                      <Chip
                        size="small"
                        label="Published"
                        color="success"
                        variant="outlined"
                      />
                      <h2>Your website is live</h2>
                      <p>
                        {updated
                          ? "Last published " + formatDate(updated)
                          : "Your saved content is available to visitors."}
                      </p>
                      <Button
                        component={Link}
                        href="/"
                        target="_blank"
                        variant="outlined"
                        fullWidth
                        endIcon={<ArrowUpRight size={16} />}
                      >
                        Visit website
                      </Button>
                    </section>
                    <section className="cms-panel">
                      <div className="cms-toolbar">
                        <h2>Recent activity</h2>
                        <IconButton
                          aria-label="View all activity"
                          onClick={() => navigate("activity")}
                        >
                          <ArrowUpRight size={17} />
                        </IconButton>
                      </div>
                      <ActivityFeed logs={logs.slice(0, 4)} />
                    </section>
                  </div>
                </div>
                <section className="cms-panel">
                  <div className="cms-toolbar">
                    <div>
                      <h2>Homepage sections</h2>
                      <p>Manage the structure of your live homepage.</p>
                    </div>
                    <Button onClick={() => navigate("content")}>
                      Manage sections <ChevronRight size={15} />
                    </Button>
                  </div>
                  <div className="cms-table-wrap">
                    <table className="cms-table">
                      <thead>
                        <tr>
                          <th>Section</th>
                          <th>Layout</th>
                          <th>Cards</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {content.sections.map((s) => (
                          <tr key={s.id}>
                            <td>{s.title}</td>
                            <td>{s.type}</td>
                            <td>{s.cards.length}</td>
                            <td>
                              <Chip
                                size="small"
                                label={s.visible ? "Visible" : "Hidden"}
                                variant="outlined"
                                color={s.visible ? "success" : "default"}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
            {content &&
              [
                "hero",
                "about",
                "services",
                "tech-stack",
                "testimonials",
                "faq",
                "contact",
                "content",
              ].includes(module) && (
                <SiteEditor
                  module={module}
                  content={content}
                  change={change}
                  csrf={csrf}
                  busy={busy}
                  save={publish}
                  dirty={dirty}
                />
              )}
            {content && (module === "projects" || module === "blog" || module === "services") && (
              <CollectionManager module={module} csrf={csrf} />
            )}
            {content && module === "media" && (
              <section className="cms-panel">
                <MediaLibrary csrf={csrf} />
              </section>
            )}
            {content && module === "settings" && (
              <>
              <section className="cms-panel cms-settings">
                <div className="cms-toolbar">
                  <div>
                    <h2>Site identity</h2>
                    <p>
                      Your brand name and footer appear across the public
                      website.
                    </p>
                  </div>
                  <Sparkles size={22} />
                </div>
                <div className="cms-form">
                  <TextField
                    label="Brand name"
                    value={content.brand}
                    onChange={(e) =>
                      change((c) => {
                        c.brand = e.target.value;
                      })
                    }
                    disabled={busy}
                  />
                  <TextField
                    label="Footer text"
                    value={content.footer}
                    onChange={(e) =>
                      change((c) => {
                        c.footer = e.target.value;
                      })
                    }
                    multiline
                    minRows={2}
                    disabled={busy}
                  />
                  <TextField
                    label="Contact email"
                    type="email"
                    value={content.contactEmail || ""}
                    onChange={(e) =>
                      change((c) => {
                        c.contactEmail = e.target.value;
                      })
                    }
                    disabled={busy}
                    helperText="Displayed in your footer and contact section"
                  />
                </div>
              </section>
              <section className="cms-panel cms-settings">
                <div className="cms-toolbar">
                  <div>
                    <h2>Social links</h2>
                    <p>Add your social profiles to the website footer.</p>
                  </div>
                  <Link2 size={22} />
                </div>
                <div className="cms-form">
                  <TextField
                    label="Twitter / X"
                    value={content.social?.twitter || ""}
                    onChange={(e) =>
                      change((c) => {
                        c.social = { ...c.social, twitter: e.target.value };
                      })
                    }
                    placeholder="https://twitter.com/yourhandle"
                    disabled={busy}
                  />
                  <TextField
                    label="GitHub"
                    value={content.social?.github || ""}
                    onChange={(e) =>
                      change((c) => {
                        c.social = { ...c.social, github: e.target.value };
                      })
                    }
                    placeholder="https://github.com/yourhandle"
                    disabled={busy}
                  />
                  <TextField
                    label="LinkedIn"
                    value={content.social?.linkedin || ""}
                    onChange={(e) =>
                      change((c) => {
                        c.social = { ...c.social, linkedin: e.target.value };
                      })
                    }
                    placeholder="https://linkedin.com/in/yourhandle"
                    disabled={busy}
                  />
                  <div className="cms-save-bar">
                    <span>
                      {dirty ? "Unpublished changes" : "All changes published"}
                    </span>
                    <Button
                      variant="contained"
                      disabled={busy || !dirty}
                      onClick={publish}
                    >
                      Publish changes
                    </Button>
                  </div>
                </div>
              </section>
              </>
            )}
            {content && module === "motion" && (
              <section className="cms-panel cms-settings">
                <div className="cms-toolbar">
                  <div>
                    <h2>Animation controls</h2>
                    <p>
                      Tune how fast and how strongly every animated element on
                      your website moves — the hero sculpture, floating
                      cards, scroll reveals, card tilt, and the testimonials
                      and technology rows.
                    </p>
                  </div>
                  <Wand2 size={22} />
                </div>
                <div className="cms-form">
                  <div>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={
                            (content.motion ?? DEFAULT_MOTION).autoplay
                          }
                          disabled={busy}
                          onChange={(e) =>
                            change((c) => {
                              c.motion = {
                                ...(c.motion ?? DEFAULT_MOTION),
                                autoplay: e.target.checked,
                              };
                            })
                          }
                        />
                      }
                      label="Autoplay animations for new visitors"
                    />
                    <p className="text-[var(--muted)] leading-relaxed">
                      Visitors can always pause or resume motion themselves;
                      this only sets the default they see first.
                    </p>
                  </div>
                  <div>
                    <label>
                      Speed —{" "}
                      {(content.motion ?? DEFAULT_MOTION).speed.toFixed(1)}x
                    </label>
                    <Slider
                      value={(content.motion ?? DEFAULT_MOTION).speed}
                      min={0.5}
                      max={2}
                      step={0.1}
                      marks={[
                        { value: 0.5, label: "Slower" },
                        { value: 1, label: "Default" },
                        { value: 2, label: "Faster" },
                      ]}
                      disabled={busy}
                      onChange={(_, value) =>
                        change((c) => {
                          c.motion = {
                            ...(c.motion ?? DEFAULT_MOTION),
                            speed: Math.round((value as number) * 10) / 10,
                          };
                        })
                      }
                    />
                  </div>
                  <div>
                    <label>
                      Intensity —{" "}
                      {(content.motion ?? DEFAULT_MOTION).intensity.toFixed(1)}
                      x
                    </label>
                    <Slider
                      value={(content.motion ?? DEFAULT_MOTION).intensity}
                      min={0.5}
                      max={2}
                      step={0.1}
                      marks={[
                        { value: 0.5, label: "Subtle" },
                        { value: 1, label: "Default" },
                        { value: 2, label: "Dramatic" },
                      ]}
                      disabled={busy}
                      onChange={(_, value) =>
                        change((c) => {
                          c.motion = {
                            ...(c.motion ?? DEFAULT_MOTION),
                            intensity: Math.round((value as number) * 10) / 10,
                          };
                        })
                      }
                    />
                  </div>
                  <div className="cms-save-bar">
                    <span>
                      {dirty ? "Unpublished changes" : "All changes published"}
                    </span>
                    <Button
                      variant="contained"
                      disabled={busy || !dirty}
                      onClick={publish}
                    >
                      Publish changes
                    </Button>
                  </div>
                </div>
              </section>
            )}
            {content && module === "users" && (
              <UsersPanel csrf={csrf} notify={notify} />
            )}
            {content && module === "analytics" && (
              <AnalyticsPanel />
            )}
            {content && module === "contacts" && (
              <ContactsPanel />
            )}
            {content && module === "team" && (
              <TeamPanel csrf={csrf} />
            )}
            {content && module === "activity" && (
              <section className="cms-panel">
                <div className="cms-toolbar">
                  <div>
                    <h2>Activity log</h2>
                    <p>The 20 most recent account and content events.</p>
                  </div>
                  <Button
                    onClick={() =>
                      refresh().catch((e) => notify(e.message, "error"))
                    }
                  >
                    Refresh
                  </Button>
                </div>
                <ActivityFeed logs={logs} />
              </section>
            )}
            <div className="cms-footer">
              <span>S3O Labs content workspace</span>
              <span>
                <ShieldCheck size={13} /> Super Admin access
              </span>
            </div>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
interface UserRecord { id: string; email: string; accountStatus: string; emailVerified: boolean; roles: string[]; createdAt: string; lastLoginAt: string | null; }
interface AnalyticsSummary { totalUsers: number; totalProjects: number; totalBlogPosts: number; totalMedia: number; totalSessions: number; totalContacts: number; contentByStatus: { projects: Record<string, number>; blog: Record<string, number> }; recentActivity: Record<string, number>; }
interface ContactRecord { id: string; name: string; email: string; message: string; createdAt: string; }

function UsersPanel({ csrf, notify }: { csrf: string; notify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void }) {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await cmsApi<{ items: UserRecord[] }>('admin/users');
      setUsers(data.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  async function changeStatus(id: string, status: string) {
    try {
      await cmsApi('admin/users/' + id + '/status', { method: 'PUT', body: JSON.stringify({ status }) }, csrf);
      notify('Status updated.', 'success');
      setUsers(u => u.map(x => x.id === id ? { ...x, accountStatus: status } : x));
    } catch (e) { notify((e as Error).message, 'error'); }
  }
  async function toggleRole(id: string, role: string, has: boolean) {
    try {
      await cmsApi('admin/users/' + id + '/role', { method: 'PUT', body: JSON.stringify({ role, action: has ? 'remove' : 'add' }) }, csrf);
      notify('Role updated.', 'success');
      setUsers(u => u.map(x => x.id === id ? { ...x, roles: has ? x.roles.filter(r => r !== role) : [...x.roles, role] } : x));
    } catch (e) { notify((e as Error).message, 'error'); }
  }
  async function deleteUser(id: string, email: string) {
    if (!confirm(`Permanently delete ${email}? This cannot be undone.`)) return;
    try {
      await cmsApi('admin/users/' + id, { method: 'DELETE' }, csrf);
      notify('User deleted.', 'success');
      setUsers(u => u.filter(x => x.id !== id));
    } catch (e) { notify((e as Error).message, 'error'); }
  }
  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading users…</p></div>;
  if (error) return <Alert severity="error">{error}</Alert>;
  const statusColors: Record<string, 'success' | 'error' | 'warning' | 'default'> = { ACTIVE: 'success', SUSPENDED: 'error', PENDING: 'warning' };
  return (
    <section className="cms-panel">
      <div className="cms-toolbar">
        <div><h2>All users</h2><p>{users.length} registered account{users.length !== 1 ? 's' : ''}</p></div>
        <Button onClick={load}>Refresh</Button>
      </div>
      <div className="cms-table-wrap">
        <table className="cms-table">
          <thead><tr><th>Email</th><th>Status</th><th>Roles</th><th>Joined</th><th>Last login</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>
                  <Chip size="small" label={u.accountStatus} variant="outlined"
                    color={statusColors[u.accountStatus] || 'default'}
                    onClick={() => changeStatus(u.id, u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}
                    sx={{ cursor: 'pointer' }}
                  />
                </td>
                <td style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                  {(u.roles?.length ? u.roles : ['USER']).map(r => (
                    <Chip key={r} size="small" label={r} variant="outlined" color={r === 'SUPER_ADMIN' ? 'primary' : 'default'} />
                  ))}
                  {!u.roles?.includes('SUPER_ADMIN') && (
                    <Chip size="small" label="+ Admin" variant="outlined" sx={{ opacity: 0.5, cursor: 'pointer' }}
                      onClick={() => toggleRole(u.id, 'SUPER_ADMIN', false)}
                    />
                  )}
                  {u.roles?.includes('SUPER_ADMIN') && (
                    <Chip size="small" label="- Admin" variant="outlined" sx={{ opacity: 0.5, cursor: 'pointer' }}
                      onClick={() => toggleRole(u.id, 'SUPER_ADMIN', true)}
                    />
                  )}
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td>{u.lastLoginAt ? formatDate(u.lastLoginAt) : '—'}</td>
                <td>
                  <Chip size="small" label="Delete" variant="outlined" color="error"
                    sx={{ cursor: 'pointer' }}
                    onClick={() => deleteUser(u.id, u.email)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ContactsPanel() {
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await cmsApi<{ items: ContactRecord[] }>('admin/contacts');
      setContacts(data.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading messages…</p></div>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!contacts.length) return <section className="cms-panel"><p className="cms-subtle">No messages yet.</p></section>;
  return (
    <section className="cms-panel">
      <div className="cms-toolbar">
        <div><h2>Contact messages</h2><p>{contacts.length} submission{contacts.length !== 1 ? 's' : ''}</p></div>
        <Button onClick={load}>Refresh</Button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {contacts.map(c => (
          <div key={c.id} style={{ border: '1px solid var(--mui-palette-divider, #252d3b)', borderRadius: 8, padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div>
                <strong style={{ fontSize: 14 }}>{c.name}</strong>
                <span style={{ marginLeft: 8, fontSize: 12, opacity: 0.6 }}>{c.email}</span>
              </div>
              <time style={{ fontSize: 11, opacity: 0.5 }}>{formatDate(c.createdAt)}</time>
            </div>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, opacity: 0.8, whiteSpace: 'pre-wrap' }}>{c.message}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function AnalyticsPanel() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const d = await cmsApi<AnalyticsSummary>('admin/analytics');
        setData(d);
      } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
    })();
  }, []);
  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading analytics…</p></div>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return null;
  const days = Object.entries(data.recentActivity || {}).sort(([a], [b]) => a.localeCompare(b));
  const maxViews = Math.max(...days.map(([, v]) => v), 1);
  return (
    <>
      <div className="cms-stats">
        <div className="cms-stat">
          <div><span>Users</span><Users size={19} /></div>
          <strong>{data.totalUsers?.toLocaleString() ?? '—'}</strong>
          <small>Registered accounts</small>
        </div>
        <div className="cms-stat">
          <div><span>Projects</span><FolderKanban size={19} /></div>
          <strong>{data.totalProjects?.toLocaleString() ?? '—'}</strong>
          <small>Portfolio entries</small>
        </div>
        <div className="cms-stat">
          <div><span>Articles</span><FileText size={19} /></div>
          <strong>{data.totalBlogPosts?.toLocaleString() ?? '—'}</strong>
          <small>Blog posts</small>
        </div>
        <div className="cms-stat">
          <div><span>Contacts</span><Mail size={19} /></div>
          <strong>{data.totalContacts?.toLocaleString() ?? '—'}</strong>
          <small>Form submissions</small>
        </div>
      </div>
      {days.length > 0 && (
        <section className="cms-panel">
          <div className="cms-toolbar"><div><h2>Activity over time</h2><p>Last {days.length} days</p></div></div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120, padding: '16px 0' }}>
            {days.map(([date, count]) => (
              <div key={date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <span style={{ fontSize: 10, color: 'var(--mui-palette-text-secondary)' }}>{count}</span>
                <div style={{ width: '100%', maxWidth: 32, background: '#3b82f6', borderRadius: 4, height: `${Math.max((count / maxViews) * 80, 4)}px` }} />
                <span style={{ fontSize: 9, color: 'var(--mui-palette-text-secondary)' }}>{date.slice(5)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="cms-panel">
        <div className="cms-toolbar"><div><h2>Active sessions</h2><p>Currently active user sessions</p></div></div>
        <div className="cms-stats" style={{ marginTop: 8 }}>
          <div className="cms-stat">
            <div><span>Active sessions</span><ShieldCheck size={19} /></div>
            <strong>{data.totalSessions?.toLocaleString() ?? '—'}</strong>
            <small>Right now</small>
          </div>
          <div className="cms-stat">
            <div><span>Media files</span><ImageIcon size={19} /></div>
            <strong>{data.totalMedia?.toLocaleString() ?? '—'}</strong>
            <small>Uploaded assets</small>
          </div>
        </div>
      </section>
    </>
  );
}

interface TeamRecord { id: string; name: string; role: string; image: string; sortOrder: number; visible: boolean; createdAt: string; }

function TeamPanel({ csrf }: { csrf: string }) {
  const { notify, confirm: confirmDialog } = useUi();
  const [items, setItems] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [item, setItem] = useState<TeamRecord | null>(null);
  const [changed, setChanged] = useState(false);
  const emptyMember: TeamRecord = { id: '', name: '', role: '', image: '', sortOrder: 0, visible: true, createdAt: '' };
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await cmsApi<{ items: TeamRecord[] }>('admin/team');
      setItems(data.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  function edit(record: TeamRecord) { setItem(structuredClone(record)); setChanged(false); }
  async function close() {
    if (busy) return;
    if (changed && !(await confirmDialog('Discard changes to this team member?', { title: 'Unsaved changes', confirmLabel: 'Discard' }))) return;
    setItem(null); setChanged(false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setBusy(true);
    try {
      await cmsApi('admin/team' + (item.id ? '/' + item.id : ''), { method: item.id ? 'PUT' : 'POST', body: JSON.stringify(item) }, csrf);
      notify(item.id ? 'Team member updated.' : 'Team member added.', 'success');
      setItem(null); setChanged(false); await load();
    } catch (e) { notify((e as Error).message, 'error'); } finally { setBusy(false); }
  }
  async function remove(record: TeamRecord) {
    if (!(await confirmDialog('Delete "' + record.name + '" from the leadership team?'))) return;
    setBusy(true);
    try {
      await cmsApi('admin/team/' + record.id, { method: 'DELETE' }, csrf);
      notify('Deleted.', 'success'); await load();
    } catch (e) { notify((e as Error).message, 'error'); } finally { setBusy(false); }
  }
  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading team…</p></div>;
  if (error) return <Alert severity="error">{error}</Alert>;
  return (
    <section className="cms-panel">
      <div className="cms-toolbar">
        <div><h2>Leadership team <span className="cms-count">{items.length}</span></h2><p>Add, edit, or reorder your leadership team members.</p></div>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => edit({ ...emptyMember, sortOrder: items.length })}>Add member</Button>
      </div>
      {items.length ? (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead><tr><th>Member</th><th>Role</th><th>Order</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(m => (
                <tr key={m.id}>
                  <td>
                    <div className="cms-record">
                      {m.image ? <img src={m.image} alt="" /> : <span className="cms-record-icon"><Users size={18} /></span>}
                      <div><strong>{m.name}</strong></div>
                    </div>
                  </td>
                  <td>{m.role}</td>
                  <td>{m.sortOrder}</td>
                  <td><Chip size="small" label={m.visible ? 'Visible' : 'Hidden'} variant="outlined" color={m.visible ? 'success' : 'default'} /></td>
                  <td>
                    <div className="cms-actions">
                      <IconButton aria-label={'Edit ' + m.name} onClick={() => edit(m)}><Pencil size={16} /></IconButton>
                      <IconButton color="error" disabled={busy} aria-label={'Delete ' + m.name} onClick={() => remove(m)}><Trash2 size={16} /></IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="cms-empty"><Users size={34} /><h3>No team members yet</h3><p>Add your first leadership team member.</p></div>
      )}
      <Dialog open={!!item} onClose={close} fullWidth maxWidth="sm">
        <form onSubmit={save}>
          <DialogTitle>{item?.id ? 'Edit' : 'Add'} team member</DialogTitle>
          <DialogContent>
            <div className="cms-form">
              <TextField autoFocus label="Full name" value={item?.name || ''} required fullWidth onChange={e => { setItem(i => i ? { ...i, name: e.target.value } : i); setChanged(true); }} />
              <TextField label="Role / title" value={item?.role || ''} fullWidth onChange={e => { setItem(i => i ? { ...i, role: e.target.value } : i); setChanged(true); }} placeholder="e.g. CEO & Co-Founder" />
              <ImagePicker csrf={csrf} value={item?.image || ''} onChange={v => { setItem(i => i ? { ...i, image: v } : i); setChanged(true); }} disabled={busy} />
              <TextField label="Sort order" type="number" value={item?.sortOrder ?? 0} onChange={e => { setItem(i => i ? { ...i, sortOrder: Number(e.target.value) || 0 } : i); setChanged(true); }} helperText="Lower numbers appear first" />
              <FormControlLabel control={<Switch checked={item?.visible ?? true} onChange={e => { setItem(i => i ? { ...i, visible: e.target.checked } : i); setChanged(true); }} />} label="Visible on website" />
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={close}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </section>
  );
}

function ActivityFeed({ logs }: { logs: ActivityRecord[] }) {
  return (
    <div className="cms-activity">
      {logs.length ? (
        logs.map((log) => (
          <div key={log.id}>
            <span className="cms-activity-icon">
              <Activity size={15} />
            </span>
            <div>
              <strong>{activityLabel(log.action)}</strong>
              <time dateTime={log.createdAt}>{formatDate(log.createdAt)}</time>
            </div>
            <span className="cms-event-dot" />
          </div>
        ))
      ) : (
        <p className="cms-subtle">No activity yet.</p>
      )}
    </div>
  );
}
