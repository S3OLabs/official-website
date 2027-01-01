"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { portalApi } from "@/services/portalApi";

function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let animId: number;
    let w = 0, h = 0;

    const nodes: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    const COUNT = 60;
    const MAX_DIST = 150;

    function resize() {
      w = canvas!.width = window.innerWidth;
      h = canvas!.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < COUNT; i++) {
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        r: Math.random() * 2 + 1,
      });
    }

    function draw() {
      ctx!.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0) n.x = w;
        if (n.x > w) n.x = 0;
        if (n.y < 0) n.y = h;
        if (n.y > h) n.y = 0;
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MAX_DIST) {
            const alpha = (1 - dist / MAX_DIST) * 0.15;
            ctx!.beginPath();
            ctx!.moveTo(nodes[i].x, nodes[i].y);
            ctx!.lineTo(nodes[j].x, nodes[j].y);
            ctx!.strokeStyle = `rgba(99, 102, 241, ${alpha})`;
            ctx!.lineWidth = 0.8;
            ctx!.stroke();
          }
        }
      }
      for (const n of nodes) {
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx!.fillStyle = "rgba(99, 102, 241, 0.4)";
        ctx!.fill();
      }
      animId = requestAnimationFrame(draw);
    }
    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 z-0" />;
}

export default function PortalLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await portalApi<{ mustChangePassword: boolean }>("login", {
        method: "POST", body: JSON.stringify({ email, password }),
      });
      router.push(res.mustChangePassword ? "/client/portal/change-password" : "/client/portal");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0d1117] flex items-center justify-center p-6 relative overflow-hidden">
      <AnimatedBackground />
      {/* Gradient overlays */}
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-indigo-950/30 via-transparent to-gray-950/80 pointer-events-none" />
      <div className="fixed top-[-40%] left-[-20%] w-[60%] h-[60%] bg-[#0065ff]/8 rounded-full blur-3xl pointer-events-none z-0" />
      <div className="fixed bottom-[-30%] right-[-15%] w-[50%] h-[50%] bg-purple-600/6 rounded-full blur-3xl pointer-events-none z-0" />

      <div className="w-full max-w-sm relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0065ff]/10 border border-indigo-500/20 mb-4 backdrop-blur-sm">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#4493f8]">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#e6edf3] mb-1">Client Portal</h1>
          <p className="text-[#7d8590] text-sm">Sign in to access your projects</p>
        </div>
        <form onSubmit={submit} className="bg-[#161b22]/70 backdrop-blur-xl border border-[#21262d]/80 rounded-2xl p-6 space-y-4 shadow-2xl shadow-indigo-500/5">
          {error && <p className="text-[#e5493a] text-sm bg-[#e5493a]/15 rounded-lg p-3">{error}</p>}
          <div>
            <label className="block text-sm font-medium text-[#b6c2cf] mb-1.5">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" className="w-full bg-[#21262d]/60 backdrop-blur border border-[#30363d]/80 rounded-lg px-3.5 py-2.5 text-[#e6edf3] placeholder-[#484f58] focus:ring-2 focus:ring-[#0065ff] focus:border-transparent outline-none transition-all" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#b6c2cf] mb-1.5">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" className="w-full bg-[#21262d]/60 backdrop-blur border border-[#30363d]/80 rounded-lg px-3.5 py-2.5 text-[#e6edf3] placeholder-[#484f58] focus:ring-2 focus:ring-[#0065ff] focus:border-transparent outline-none transition-all" />
          </div>
          <button type="submit" disabled={busy} className="w-full bg-[#0065ff] hover:bg-[#0054d4] disabled:bg-[#0065ff]/50 text-[#e6edf3] font-medium py-2.5 rounded-lg transition-all hover:shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98]">
            {busy ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                Signing in…
              </span>
            ) : "Sign in"}
          </button>
        </form>
        <p className="text-center text-gray-600 text-xs mt-6">Powered by S3O Labs</p>
      </div>
    </div>
  );
}
