"use client";
import { useCallback, useEffect, useState, type ReactNode, lazy, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
const PortalAdmin = lazy(() => import("./PortalAdmin"));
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
  MenuItem,
  Switch,
  TextField,
  ThemeProvider,
} from "@mui/material";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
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
  X,
} from "lucide-react";
import {
  cmsApi,
  type CollectionRecord,
  type PageResult,
  type MediaAsset,
} from "@/services/cmsApi";
import { useUi } from "@/contexts/UiProvider";
import type { SiteContent } from "@/types/content";
import CollectionManager from "./CollectionManager";
import { BrandLogo } from '@/components/shared/BrandLogo';
import Profile from './Profile';
import ContentDistribution from './ContentDistribution';
import { adminTheme as theme } from './adminTheme';
import { ImagePicker } from "./MediaLibrary";
import SiteEditor from "./SiteEditor";
import { MediaLibrary } from "./MediaLibrary";
import {
  formatDate,
  type Activity as ActivityRecord,
  activityLabel,
} from "./ContentOverview";
import "@/app/admin/admin.css";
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
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "contacts", label: "Messages", icon: Inbox },
  { id: "settings", label: "Site Settings", icon: Settings },
  { id: "activity", label: "Activity Log", icon: Activity },
  { id: "portal", label: "Client Portal", icon: Globe, group: "Portal" },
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
  activity: "The latest changes and account activity.",
  profile: "Manage your superadmin email and password.",
  analytics: "Website traffic, engagement and performance.",
  contacts: "Messages from your contact form.",
  portal: "Manage client accounts, projects, tasks, documents, and invoices.",
};
export default function AdminConsole({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const module = useSelectedLayoutSegment() ?? "dashboard";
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
      setDirty(false);
      setContent(null);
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
  }, [module, refresh]);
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
    router.push(id === "dashboard" ? "/admin" : "/admin/" + id, { scroll: false });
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
            <Link href="/" className="cms-brand-icon" aria-label="S3O Labs home">
              <BrandLogo variant="icon" decorative priority />
            </Link>
            <div>
              <BrandLogo variant="wordmark" priority /><small>ADMIN WORKSPACE</small>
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
                  href={n.id === "portal" ? "/admin/clients" : n.id === "dashboard" ? "/admin" : "/admin/" + n.id}
                  target={n.id === "portal" ? "_blank" : undefined}
                  aria-current={n.id === module ? "page" : undefined}
                  className={n.id === module ? "active" : ""}
                  onClick={(e) => {
                    if (n.id === "portal") return;
                    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                    e.preventDefault();
                    void navigate(n.id);
                  }}
                >
                  <n.icon size={18} />
                  <span>{n.label}</span>
                  {n.id === "portal" && <span style={{ fontSize: 9, background: "rgba(99,102,241,0.2)", color: "#818cf8", borderRadius: 3, padding: "1px 5px", marginLeft: 4 }}>↗</span>}
                  {n.id === module && n.id !== "portal" && <ChevronRight size={14} />}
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
              <button type="button" className="cms-profile-link" aria-label="Open profile" onClick={() => navigate('profile')}>
                <div>
                  <strong>{email.split("@")[0] || "Super Admin"}</strong>
                  <small>SUPER ADMIN</small>
                </div>
                <Avatar
                  sx={{
                    width: 34,
                    height: 34,
                    bgcolor: "#241e50",
                    color: "#c1baff",
                    fontSize: 13,
                  }}
                >
                  {email.slice(0, 2).toUpperCase() || "SA"}
                </Avatar>
              </button>
            </div>
          </header>
          <main key={module} className="cms-main" id="admin-content" tabIndex={-1}>
            <div className="cms-content">
              {children}
              {navigation.some((item) => item.id === module) && <>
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
                  "tech-stack",
                  "testimonials",
                  "faq",
                  "contact",
                  "content",
                  "projects",
                  "blog",
                  "settings",
                  "services",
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
                    <div className="cms-overview-primary">
                      <ContentDistribution sections={content.sections} />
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
                    </div>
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
                      <section className="cms-panel cms-activity-panel">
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
              {content && module === 'contact' && <section className="cms-panel"><div className="cms-toolbar"><div><h2>Contact details</h2><p>Used by the contact section and footer. Empty details are hidden.</p></div></div><div className="cms-form">{([
                ['contactEmail','Contact email'],['contactPhone','Phone number'],['contactAddress','Office address'],['responseTime','Response time']
              ] as const).map(([field,label])=><TextField key={field} label={label} value={content[field] || ''} type={field === 'contactEmail'?'email':'text'} onChange={e=>change(content=>{content[field]=e.target.value;})} fullWidth disabled={busy}/>)}</div></section>}
              {content && (module === "projects" || module === "blog" || module === "services") && (
                <>
                <CollectionManager module={module} csrf={csrf} />
                <details className="cms-panel cms-introduction-editor"><summary>Page introduction</summary><SiteEditor module={module} content={content} change={change} csrf={csrf} busy={busy} save={publish} dirty={dirty}/></details>
                </>
              )}
              {content && module === "media" && (
                <section className="cms-panel">
                  <MediaLibrary csrf={csrf} />
                </section>
              )}
              {content && module === "settings" && (
                <div className="cms-settings-grid">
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
                </div>
              )}
              {content && module === "profile" && (
                <Profile csrf={csrf} onEmailChange={setEmail} />
              )}
              {content && module === "analytics" && (
                <AnalyticsPanel />
              )}
              {content && module === "contacts" && (
                <ContactsPanel />
              )}
              {content && module === "testimonials" && (
                <>
                <TestimonialsPanel csrf={csrf} />
                <details className="cms-panel cms-introduction-editor"><summary>Section introduction</summary><SiteEditor module={module} content={content} change={change} csrf={csrf} busy={busy} save={publish} dirty={dirty}/></details>
                </>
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
              {module === "portal" && (
                <Suspense fallback={<div className="cms-loading"><CircularProgress /><p>Loading portal…</p></div>}><PortalAdmin csrf={csrf} /></Suspense>
              )}
              </>}
            </div>
          </main>
          <footer className="cms-footer">
            <span>S3O Labs content workspace</span>
            <span>
              <ShieldCheck size={13} /> Super Admin access
            </span>
          </footer>
        </div>
      </div>
    </ThemeProvider>
  );
}
interface AnalyticsSummary { totalUsers: number; totalProjects: number; totalBlogPosts: number; totalMedia: number; totalSessions: number; totalContacts: number; contentByStatus: { projects: Record<string, number>; blog: Record<string, number> }; recentActivity: Record<string, number>; }
interface ContactRecord { id: string; name: string; email: string; message: string; createdAt: string; }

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
          <div key={c.id} style={{ border: '1px solid var(--mui-palette-divider, #26304e)', borderRadius: 8, padding: 16 }}>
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
                <div style={{ width: '100%', maxWidth: 32, background: '#6050e0', borderRadius: 4, height: `${Math.max((count / maxViews) * 80, 4)}px` }} />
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

interface TestimonialRecord {
  id: string; name: string; role: string; company: string; quote: string;
  rating: number; image: string; visible: boolean; sortOrder: number;
  inviteId: string | null; createdAt: string;
  invite?: { clientName: string; clientEmail: string } | null;
}
interface InviteRecord {
  id: string; token: string; clientName: string; clientEmail: string;
  used: boolean; expiresAt: string; createdAt: string;
  testimonials: { id: string; name: string }[];
}

function TestimonialsPanel({ csrf }: { csrf: string }) {
  const { notify, confirm: confirmDialog } = useUi();
  const [items, setItems] = useState<TestimonialRecord[]>([]);
  const [invites, setInvites] = useState<InviteRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [item, setItem] = useState<TestimonialRecord | null>(null);
  const [changed, setChanged] = useState(false);
  const [tab, setTab] = useState<"testimonials" | "invites">("testimonials");
  const [inviteDialog, setInviteDialog] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteDays, setInviteDays] = useState("7");
  const [copiedId, setCopiedId] = useState("");
  const [editInvite, setEditInvite] = useState<InviteRecord | null>(null);
  const [editExpiry, setEditExpiry] = useState("");
  const empty: TestimonialRecord = { id: "", name: "", role: "", company: "", quote: "", rating: 5, image: "", visible: false, sortOrder: 0, inviteId: null, createdAt: "" };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, inv] = await Promise.all([
        cmsApi<{ items: TestimonialRecord[] }>("admin/testimonials"),
        cmsApi<{ items: InviteRecord[] }>("admin/testimonial-invites"),
      ]);
      setItems(t.items);
      setInvites(inv.items);
    } catch (e) { notify((e as Error).message, "error"); } finally { setLoading(false); }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  function edit(record: TestimonialRecord) { setItem(structuredClone(record)); setChanged(false); }
  async function close() {
    if (busy) return;
    if (changed && !(await confirmDialog("Discard changes?", { title: "Unsaved changes", confirmLabel: "Discard" }))) return;
    setItem(null); setChanged(false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    setBusy(true);
    try {
      await cmsApi("admin/testimonials" + (item.id ? "/" + item.id : ""), { method: item.id ? "PUT" : "POST", body: JSON.stringify(item) }, csrf);
      notify(item.id ? "Testimonial updated." : "Testimonial added.", "success");
      setItem(null); setChanged(false); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function remove(record: TestimonialRecord) {
    if (!(await confirmDialog('Delete testimonial from "' + record.name + '"?'))) return;
    setBusy(true);
    try {
      await cmsApi("admin/testimonials/" + record.id, { method: "DELETE" }, csrf);
      notify("Deleted.", "success"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function toggleVis(record: TestimonialRecord) {
    setBusy(true);
    try {
      await cmsApi("admin/testimonials/" + record.id + "/visibility", { method: "PUT", body: JSON.stringify({ visible: !record.visible }) }, csrf);
      notify(record.visible ? "Hidden from homepage." : "Now visible on homepage.", "success"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await cmsApi("admin/testimonial-invites", { method: "POST", body: JSON.stringify({ clientName: inviteName, clientEmail: inviteEmail, expiresInDays: Number(inviteDays) || 7 }) }, csrf);
      notify("Invite created. Copy the link and share it with your client.", "success");
      setInviteDialog(false); setInviteName(""); setInviteEmail(""); setInviteDays("7"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function deleteInvite(inv: InviteRecord) {
    if (!(await confirmDialog('Delete invite for "' + inv.clientName + '"?'))) return;
    setBusy(true);
    try {
      await cmsApi("admin/testimonial-invites/" + inv.id, { method: "DELETE" }, csrf);
      notify("Invite deleted.", "success"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  function openEditInvite(inv: InviteRecord) {
    setEditInvite(inv);
    setEditExpiry(new Date(inv.expiresAt).toISOString().slice(0, 10));
  }
  async function updateInviteExpiry(e: React.FormEvent) {
    e.preventDefault();
    if (!editInvite) return;
    setBusy(true);
    try {
      await cmsApi("admin/testimonial-invites/" + editInvite.id, { method: "PUT", body: JSON.stringify({ expiresAt: new Date(editExpiry).toISOString() }) }, csrf);
      notify("Invite expiry updated.", "success");
      setEditInvite(null); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function extendInvite(inv: InviteRecord, days: number) {
    setBusy(true);
    try {
      await cmsApi("admin/testimonial-invites/" + inv.id, { method: "PUT", body: JSON.stringify({ expiresInDays: days }) }, csrf);
      notify(`Invite extended by ${days} days.`, "success"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  async function resetInvite(inv: InviteRecord) {
    if (!(await confirmDialog("Reset this invite so the client can use it again?"))) return;
    setBusy(true);
    try {
      await cmsApi("admin/testimonial-invites/" + inv.id, { method: "PUT", body: JSON.stringify({ used: false, expiresInDays: 7 }) }, csrf);
      notify("Invite reset. The client can use the link again.", "success"); await load();
    } catch (e) { notify((e as Error).message, "error"); } finally { setBusy(false); }
  }
  function copyLink(inv: InviteRecord) {
    const url = window.location.origin + "/feedback/" + inv.token;
    navigator.clipboard.writeText(url).then(() => { setCopiedId(inv.id); setTimeout(() => setCopiedId(""), 2000); });
  }

  if (loading) return <div className="cms-loading"><CircularProgress /><p>Loading testimonials…</p></div>;

  return (
    <>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <Chip label="Testimonials" variant={tab === "testimonials" ? "filled" : "outlined"} onClick={() => setTab("testimonials")} color={tab === "testimonials" ? "primary" : "default"} />
        <Chip label="Invite Links" variant={tab === "invites" ? "filled" : "outlined"} onClick={() => setTab("invites")} color={tab === "invites" ? "primary" : "default"} />
      </div>

      {tab === "testimonials" && (
        <section className="cms-panel">
          <div className="cms-toolbar">
            <div><h2>Client testimonials <span className="cms-count">{items.length}</span></h2><p>Manage feedback from your clients. Toggle visibility to show them on the homepage.</p></div>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => edit({ ...empty, sortOrder: items.length })}>Add manually</Button>
          </div>
          {items.length ? (
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead><tr><th>Client</th><th>Company</th><th>Rating</th><th>Source</th><th>Visible</th><th>Actions</th></tr></thead>
                <tbody>
                  {items.map(t => (
                    <tr key={t.id}>
                      <td>
                        <div className="cms-record">
                          {t.image ? <img src={t.image} alt="" /> : <span className="cms-record-icon"><MessageSquareQuote size={18} /></span>}
                          <div><strong>{t.name}</strong><small style={{ display: "block", opacity: 0.6, fontSize: 11 }}>{t.role}</small></div>
                        </div>
                      </td>
                      <td>{t.company || "—"}</td>
                      <td>{"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}</td>
                      <td><Chip size="small" label={t.inviteId ? "Client submitted" : "Admin added"} variant="outlined" color={t.inviteId ? "info" : "default"} /></td>
                      <td>
                        <Switch checked={t.visible} onChange={() => toggleVis(t)} disabled={busy} size="small" />
                      </td>
                      <td>
                        <div className="cms-actions">
                          <IconButton aria-label="Edit" onClick={() => edit(t)}><Pencil size={16} /></IconButton>
                          <IconButton color="error" disabled={busy} aria-label="Delete" onClick={() => remove(t)}><Trash2 size={16} /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="cms-empty"><MessageSquareQuote size={34} /><h3>No testimonials yet</h3><p>Add one manually or send an invite link to a client.</p></div>
          )}
        </section>
      )}

      {tab === "invites" && (
        <section className="cms-panel">
          <div className="cms-toolbar">
            <div><h2>Invite links <span className="cms-count">{invites.length}</span></h2><p>Create a one-time link for clients to submit their feedback and profile photo.</p></div>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setInviteDialog(true)}>Create invite</Button>
          </div>
          {invites.length ? (
            <div className="cms-table-wrap">
              <table className="cms-table">
                <thead><tr><th>Client</th><th>Email</th><th>Status</th><th>Expires</th><th>Actions</th></tr></thead>
                <tbody>
                  {invites.map(inv => (
                    <tr key={inv.id}>
                      <td><strong>{inv.clientName}</strong></td>
                      <td>{inv.clientEmail || "—"}</td>
                      <td>
                        <Chip size="small" variant="outlined"
                          label={inv.used ? "Submitted" : new Date(inv.expiresAt) < new Date() ? "Expired" : "Pending"}
                          color={inv.used ? "success" : new Date(inv.expiresAt) < new Date() ? "error" : "warning"}
                        />
                      </td>
                      <td style={{ fontSize: 12 }}>{new Date(inv.expiresAt).toLocaleDateString()}</td>
                      <td>
                        <div className="cms-actions">
                          {!inv.used && new Date(inv.expiresAt) >= new Date() && (
                            <Button size="small" onClick={() => copyLink(inv)}>{copiedId === inv.id ? "Copied!" : "Copy link"}</Button>
                          )}
                          {!inv.used && new Date(inv.expiresAt) < new Date() && (
                            <Button size="small" color="warning" disabled={busy} onClick={() => extendInvite(inv, 7)}>Extend 7d</Button>
                          )}
                          {inv.used && (
                            <Button size="small" color="info" disabled={busy} onClick={() => resetInvite(inv)}>Reset</Button>
                          )}
                          <IconButton aria-label="Edit expiry" onClick={() => openEditInvite(inv)}><Pencil size={16} /></IconButton>
                          <IconButton color="error" disabled={busy} aria-label="Delete" onClick={() => deleteInvite(inv)}><Trash2 size={16} /></IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="cms-empty"><Link2 size={34} /><h3>No invite links yet</h3><p>Create a link to send to a client for their feedback.</p></div>
          )}
        </section>
      )}

      {/* Edit/Create Dialog */}
      <Dialog open={!!item} onClose={close} fullWidth maxWidth="sm">
        <form onSubmit={save}>
          <DialogTitle>{item?.id ? "Edit" : "Add"} testimonial</DialogTitle>
          <DialogContent>
            <div className="cms-form">
              <div className="cms-two">
                <TextField autoFocus label="Client name" value={item?.name || ""} required fullWidth onChange={e => { setItem(i => i ? { ...i, name: e.target.value } : i); setChanged(true); }} />
                <TextField label="Job title" value={item?.role || ""} fullWidth onChange={e => { setItem(i => i ? { ...i, role: e.target.value } : i); setChanged(true); }} />
              </div>
              <TextField label="Company" value={item?.company || ""} fullWidth onChange={e => { setItem(i => i ? { ...i, company: e.target.value } : i); setChanged(true); }} />
              <TextField label="Feedback" value={item?.quote || ""} required multiline minRows={4} fullWidth onChange={e => { setItem(i => i ? { ...i, quote: e.target.value } : i); setChanged(true); }} />
              <TextField select label="Rating" value={item?.rating ?? 5} onChange={e => { setItem(i => i ? { ...i, rating: Number(e.target.value) } : i); setChanged(true); }}>
                {[0, 1, 2, 3, 4, 5].map(r => <MenuItem key={r} value={r}>{r === 0 ? "No rating" : r + (r === 1 ? " star" : " stars")}</MenuItem>)}
              </TextField>
              <ImagePicker csrf={csrf} value={item?.image || ""} onChange={v => { setItem(i => i ? { ...i, image: v } : i); setChanged(true); }} disabled={busy} />
              <TextField label="Sort order" type="number" value={item?.sortOrder ?? 0} onChange={e => { setItem(i => i ? { ...i, sortOrder: Number(e.target.value) || 0 } : i); setChanged(true); }} helperText="Lower numbers appear first" />
              <FormControlLabel control={<Switch checked={item?.visible ?? false} onChange={e => { setItem(i => i ? { ...i, visible: e.target.checked } : i); setChanged(true); }} />} label="Visible on homepage" />
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={close}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Create Invite Dialog */}
      <Dialog open={inviteDialog} onClose={() => !busy && setInviteDialog(false)} fullWidth maxWidth="sm">
        <form onSubmit={createInvite}>
          <DialogTitle>Create feedback invite</DialogTitle>
          <DialogContent>
            <p style={{ fontSize: 13, opacity: 0.7, marginBottom: 16 }}>Generate a one-time link for your client. They can submit their photo and feedback through it. The link expires and can only be used once.</p>
            <div className="cms-form">
              <TextField autoFocus label="Client name" value={inviteName} required fullWidth onChange={e => setInviteName(e.target.value)} />
              <TextField label="Client email (optional)" type="email" value={inviteEmail} fullWidth onChange={e => setInviteEmail(e.target.value)} helperText="For your reference only — no email is sent automatically." />
              <TextField label="Link expires in (days)" type="number" value={inviteDays} onChange={e => setInviteDays(e.target.value)} helperText="1 to 90 days" slotProps={{ htmlInput: { min: 1, max: 90 } }} />
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => setInviteDialog(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>{busy ? "Creating…" : "Create invite"}</Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit Invite Dialog */}
      <Dialog open={!!editInvite} onClose={() => !busy && setEditInvite(null)} fullWidth maxWidth="sm">
        <form onSubmit={updateInviteExpiry}>
          <DialogTitle>Edit invite expiry</DialogTitle>
          <DialogContent>
            <div className="cms-form">
              <p style={{ fontSize: 13, opacity: 0.7 }}>Client: <strong>{editInvite?.clientName}</strong></p>
              <TextField label="Expires on" type="date" value={editExpiry} onChange={e => setEditExpiry(e.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[7, 14, 30, 60, 90].map(d => (
                  <Button key={d} size="small" variant="outlined" onClick={() => {
                    const date = new Date(Date.now() + d * 86400000);
                    setEditExpiry(date.toISOString().slice(0, 10));
                  }}>{d} days from now</Button>
                ))}
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => setEditInvite(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : "Update expiry"}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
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
