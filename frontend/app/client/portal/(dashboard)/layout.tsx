"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, Home, LogOut, Menu, X, Plus, Bell, Settings } from "lucide-react";

type ClientInfo = { id: string; name: string; email: string; company: string; mustChangePassword: boolean };

const nav = [
  { href: "/client/portal", label: "Dashboard", icon: Home },
  { href: "/client/portal/projects", label: "Projects", icon: FolderKanban },
];

export default function PortalLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [client, setClient] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    portalApi<ClientInfo>("me").then(c => {
      if (c.mustChangePassword) { router.replace("/client/portal/change-password"); return; }
      setClient(c);
    }).catch(() => router.replace("/client/portal/login")).finally(() => setLoading(false));
  }, [router]);

  async function logout() {
    await portalApi("logout", { method: "POST" }).catch(() => {});
    router.replace("/client/portal/login");
  }

  if (loading || !client) return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-[#0065ff] border-t-transparent rounded-full" />
    </div>
  );

  const initials = client.name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#b6c2cf] flex" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {mobile && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setMobile(false)} />}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[240px] bg-[#161b22] border-r border-[#21262d] flex flex-col transition-transform lg:translate-x-0 shrink-0 ${mobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="p-4 border-b border-[#21262d]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-[#0065ff] to-[#904ee2] flex items-center justify-center text-white text-xs font-bold">S3O</div>
              <div><p className="text-[14px] font-bold text-[#e6edf3]">S3O Labs</p><p className="text-[11px] text-[#7d8590]">Client Portal</p></div>
            </div>
            <button className="lg:hidden text-[#484f58] hover:text-[#e6edf3]" onClick={() => setMobile(false)}><X size={18} /></button>
          </div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {nav.map(n => {
            const active = pathname === n.href || (n.href !== "/client/portal" && pathname.startsWith(n.href));
            return (
              <Link key={n.href} href={n.href}
                className={`flex items-center gap-2.5 px-3 py-[8px] rounded-[4px] text-[13px] transition-colors ${active ? "bg-[#0065ff]/15 text-[#4493f8]" : "text-[#b6c2cf] hover:bg-[#21262d]"}`}
                onClick={() => setMobile(false)}>
                <n.icon size={16} className="shrink-0" /><span>{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[#21262d]">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#0065ff] to-[#904ee2] flex items-center justify-center text-white text-[11px] font-semibold shrink-0">{initials}</div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-[#e6edf3] truncate">{client.name}</p>
              <p className="text-[11px] text-[#484f58] truncate">{client.company || client.email}</p>
            </div>
          </div>
          <button onClick={logout} className="w-full flex items-center gap-2.5 px-3 py-[7px] rounded-[4px] text-[13px] text-[#7d8590] hover:bg-[#21262d] hover:text-[#e5493a] transition-colors">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[48px] border-b border-[#21262d] bg-[#161b22] flex items-center px-4 gap-3 lg:px-6 shrink-0">
          <button onClick={() => setMobile(true)} className="lg:hidden text-[#484f58] hover:text-[#e6edf3]"><Menu size={20} /></button>
          <span className="text-[14px] font-semibold text-[#e6edf3] lg:hidden">S3O Labs Portal</span>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
