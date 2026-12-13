import { useEffect, useRef, useState } from "react";
import { Brain, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { MemoryEntry } from "@/lib/sikk";
import type { Connectors, ConnectorId } from "@/lib/connectors";

const connectorNames: [ConnectorId, string][] = [["youtube", "YouTube"], ["tiktok", "TikTok"], ["google", "Google"], ["pinterest", "Pinterest"], ["spotify", "Spotify"]];
type Point3 = { x: number; y: number; z: number };

function BrainCanvas({ memories, connectors, reset }: { memories: MemoryEntry[]; connectors: Connectors; reset: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const canvas: HTMLCanvasElement = element;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx: CanvasRenderingContext2D = context;
    let rx = -0.22, ry = 0.42, width = 0, height = 0, dpr = 1;
    const css = getComputedStyle(document.documentElement);
    const line = css.getPropertyValue("--muted-foreground").trim() || "gray";
    const faint = css.getPropertyValue("--border").trim() || "#333";
    const primary = css.getPropertyValue("--primary").trim() || "white";
    const secondary = css.getPropertyValue("--secondary-foreground").trim() || "white";

    function rotate(p: Point3): Point3 {
      const x1 = p.x * Math.cos(ry) + p.z * Math.sin(ry);
      const z1 = -p.x * Math.sin(ry) + p.z * Math.cos(ry);
      return { x: x1, y: p.y * Math.cos(rx) - z1 * Math.sin(rx), z: p.y * Math.sin(rx) + z1 * Math.cos(rx) };
    }
    function project(p: Point3) {
      const r = rotate(p); const scale = Math.min(width, height) * 0.32; const perspective = 1 + r.z * 0.08;
      return { x: width / 2 + r.x * scale * perspective, y: height / 2 + r.y * scale * perspective, z: r.z };
    }
    function path(points: Point3[], color: string, alpha: number, lineWidth = 0.65) {
      if (points.length < 2) return;
      ctx.beginPath();
      points.forEach((point, index) => { const p = project(point); if (index === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lineWidth * dpr; ctx.stroke(); ctx.globalAlpha = 1;
    }
    function ellipsoid(side: number, u: number, v: number): Point3 {
      const ripple = 1 + 0.025 * Math.sin(u * 7 + v * 4) * Math.cos(v * 6);
      return { x: side * 0.43 + 0.49 * Math.cos(v) * Math.cos(u) * ripple, y: 0.9 * Math.sin(v) * ripple - 0.03, z: 0.66 * Math.cos(v) * Math.sin(u) * ripple };
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      // Brain stem and cerebellum give the silhouette depth beyond two simple lobes.
      path([{ x: 0, y: 0.62, z: -0.2 }, { x: 0.02, y: 0.96, z: -0.22 }, { x: 0.12, y: 1.2, z: -0.28 }], line, 0.45, 2.2);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 18; j++) {
          const u = j / 18 * Math.PI * 2; const points: Point3[] = [];
          for (let k = 0; k <= 64; k++) points.push(ellipsoid(side, u, -Math.PI / 2 + k / 64 * Math.PI));
          path(points, faint, 0.5, 0.65);
        }
        for (let j = 1; j < 15; j++) {
          const v = -Math.PI / 2 + j / 15 * Math.PI; const points: Point3[] = [];
          for (let k = 0; k <= 80; k++) points.push(ellipsoid(side, k / 80 * Math.PI * 2, v));
          path(points, faint, 0.42, 0.6);
        }
        // Dense irregular sulci read as brain folds while remaining thin unslop lines.
        for (let band = 0; band < 26; band++) {
          const base = -1.28 + band / 25 * 2.56; const points: Point3[] = [];
          for (let k = 0; k <= 110; k++) {
            const u = k / 110 * Math.PI * 2;
            const v = base + Math.sin(u * (3 + band % 4) + band * 1.7) * 0.055 + Math.sin(u * 9 + band) * 0.018;
            points.push(ellipsoid(side, u, v));
          }
          path(points, line, 0.3, 0.65);
        }
      }
      for (let ring = 0; ring < 9; ring++) {
        const points: Point3[] = [];
        for (let k = 0; k <= 60; k++) { const u = k / 60 * Math.PI * 2; points.push({ x: 0.28 * Math.cos(u), y: 0.72 + ring * 0.025 + 0.16 * Math.sin(u), z: -0.46 + ring * 0.018 }); }
        path(points, line, 0.26, 0.6);
      }
      const active = connectorNames.filter(([id]) => connectors[id].enabled);
      active.forEach(([id], index) => {
        const angle = index / Math.max(1, active.length) * Math.PI * 2;
        const start = { x: Math.cos(angle) * 0.75, y: Math.sin(angle) * 0.65, z: 0.5 };
        const end = { x: Math.cos(angle + 1.8) * 0.3, y: Math.sin(angle + 1.8) * 0.45, z: -0.3 };
        const points: Point3[] = [];
        for (let k = 0; k <= 40; k++) { const t = k / 40; points.push({ x: start.x * (1 - t) + end.x * t, y: start.y * (1 - t) + end.y * t + Math.sin(t * Math.PI) * 0.18, z: start.z * (1 - t) + end.z * t }); }
        path(points, primary, 0.65, 1.1);
        const p = project(start); ctx.beginPath(); ctx.arc(p.x, p.y, 2.4 * dpr, 0, Math.PI * 2); ctx.fillStyle = primary; ctx.fill();
        void id;
      });
      memories.slice(0, 24).forEach((_, index) => {
        const u = index * 2.39996; const v = -1.1 + (index % 9) / 8 * 2.2;
        const p = project(ellipsoid(index % 2 ? 1 : -1, u, v));
        ctx.beginPath(); ctx.arc(p.x, p.y, 2 * dpr, 0, Math.PI * 2); ctx.fillStyle = secondary; ctx.globalAlpha = 0.85; ctx.fill(); ctx.globalAlpha = 1;
      });
    }
    function resize() {
      const rect = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height; canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); draw();
    }
    let dragging = false, lastX = 0, lastY = 0;
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; lastY = event.clientY; canvas.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (!dragging) return; ry += (event.clientX - lastX) * 0.008; rx += (event.clientY - lastY) * 0.008; rx = Math.max(-1.1, Math.min(1.1, rx)); lastX = event.clientX; lastY = event.clientY; draw(); };
    const up = () => { dragging = false; };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    return () => { observer.disconnect(); canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); };
  }, [memories, connectors, reset]);
  return <canvas ref={ref} role="img" aria-label={`Cérebro 3D com ${memories.length} memórias e conexões dos serviços ativos. Arraste para girar.`} className="h-[320px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[400px]" />;
}

export function MemoryBrain({ open, onOpenChange, memories, setMemories, connectors }: { open: boolean; onOpenChange: (open: boolean) => void; memories: MemoryEntry[]; setMemories: (items: MemoryEntry[]) => void; connectors: Connectors }) {
  const [draft, setDraft] = useState(""); const [reset, setReset] = useState(0);
  function add() { const text = draft.trim(); if (!text) return; setMemories([...memories, { id: crypto.randomUUID(), text, created: Date.now() }]); setDraft(""); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-5xl gap-0 overflow-hidden rounded-2xl border-border bg-panel p-0"><div className="border-b border-border px-5 py-4 pr-12"><DialogTitle className="flex items-center gap-2 text-base font-medium"><Brain size={18} strokeWidth={1.5} />Memória</DialogTitle><DialogDescription className="mt-1 text-xs text-muted-foreground">Um cérebro local para as preferências que você pede para guardar.</DialogDescription></div><div className="grid max-h-[78dvh] min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)] lg:overflow-hidden"><section className="relative min-h-[340px] border-b border-border bg-deep lg:min-h-0 lg:border-b-0 lg:border-r"><BrainCanvas memories={memories} connectors={connectors} reset={reset} /><div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-3"><div className="text-xs text-subtle">Arraste para girar<br />{memories.length} {memories.length === 1 ? "memória" : "memórias"}</div><button aria-label="Restaurar rotação" onClick={() => setReset((n) => n + 1)} className="pointer-events-auto grid h-8 w-8 place-items-center rounded-lg border border-border bg-panel text-muted-foreground hover:text-foreground"><RotateCcw size={15} strokeWidth={1.5} /></button></div><div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-subtle">{connectorNames.filter(([id]) => connectors[id].enabled).map(([id, name]) => <span key={id}>{name}</span>)}</div></section><section className="flex min-h-0 flex-col p-4 lg:overflow-y-auto"><div className="mb-4"><label className="text-xs text-muted-foreground" htmlFor="new-memory">Guardar uma preferência</label><textarea id="new-memory" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex: prefiro respostas diretas e em português" className="mt-2 w-full resize-none rounded-lg border border-border bg-deep px-3 py-2 text-sm leading-6 outline-hidden placeholder:text-subtle focus:border-white/20" /><button onClick={add} disabled={!draft.trim()} className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground disabled:opacity-40"><Plus size={14} strokeWidth={1.5} />Guardar memória</button></div><div className="mb-2 border-t border-border pt-4 text-xs text-subtle">Memórias salvas</div>{memories.length === 0 ? <p className="text-sm leading-6 text-muted-foreground">Nada guardado ainda. Você também pode escrever “lembre disto” numa conversa.</p> : <ul className="space-y-2">{memories.map((memory) => <li key={memory.id} className="flex items-start gap-2 rounded-lg border border-border bg-panel-2/40 p-3"><span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{memory.text}</span><button aria-label={`Apagar memória ${memory.text}`} onClick={() => setMemories(memories.filter((item) => item.id !== memory.id))} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-subtle hover:bg-white/5 hover:text-foreground"><Trash2 size={14} strokeWidth={1.5} /></button></li>)}</ul>}</section></div></DialogContent></Dialog>;
}
