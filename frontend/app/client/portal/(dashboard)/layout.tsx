"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";
import { FolderKanban, FileText, Receipt, Activity, LogOut, Menu, X, Home, User } from "lucide-react";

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
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 flex">
      {mobile && <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setMobile(false)} />}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-gray-900 border-r border-gray-800 flex flex-col transition-transform lg:translate-x-0 ${mobile ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-5 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <Link href="/client/portal" className="text-lg font-bold text-white">S3O Labs</Link>
            <button className="lg:hidden text-gray-400" onClick={() => setMobile(false)}><X size={20} /></button>
          </div>
          <p className="text-xs text-indigo-400 mt-0.5">Client Portal</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map(n => (
            <Link key={n.href} href={n.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${pathname === n.href ? "bg-indigo-600/10 text-indigo-400" : "text-gray-400 hover:text-white hover:bg-gray-800"}`}
              onClick={() => setMobile(false)}>
              <n.icon size={18} />{n.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-indigo-600/20 flex items-center justify-center text-indigo-400 text-xs font-semibold">
              {client.name.split(" ").map(w => w[0]).join("").slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{client.name}</p>
              <p className="text-xs text-gray-500 truncate">{client.company || client.email}</p>
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-red-400 transition-colors w-full">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-gray-950/80 backdrop-blur border-b border-gray-800 px-4 py-3 flex items-center gap-3 lg:hidden">
          <button onClick={() => setMobile(true)} className="text-gray-400"><Menu size={22} /></button>
          <span className="text-sm font-medium text-white">S3O Labs Portal</span>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
