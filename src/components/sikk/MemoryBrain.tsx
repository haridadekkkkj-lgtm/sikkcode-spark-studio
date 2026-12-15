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
    let rx = -0.28, ry = 0.95, width = 0, height = 0, dpr = 1;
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
      const r = rotate(p); const W = width * dpr, H = height * dpr; const scale = Math.min(W, H) * 0.42; const perspective = 1 + r.z * 0.08;
      return { x: W / 2 + r.x * scale * perspective, y: H / 2 + r.y * scale * perspective - H * 0.04, z: r.z };
    }
    // Each segment fades with depth so the front surface reads clearly and the back stays faint.
    function path(points: Point3[], color: string, alpha: number, lineWidth = 0.65) {
      if (points.length < 2) return;
      ctx.strokeStyle = color; ctx.lineWidth = lineWidth * dpr;
      let prev = project(points[0]!);
      for (let i = 1; i < points.length; i++) {
        const p = project(points[i]!);
        ctx.globalAlpha = alpha * (0.18 + 0.82 * Math.max(0, Math.min(1, (p.z + prev.z) / 2 * 0.9 + 0.55)));
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke(); prev = p;
      }
      ctx.globalAlpha = 1;
    }
    // Cerebral hemisphere: long front-to-back, flat medial wall (fissure), flatter base, temporal lobe bulge and gyri ripple.
    function cortex(side: number, u: number, v: number): Point3 {
      const lx = Math.cos(v) * Math.cos(u), ly = Math.sin(v), lz = Math.cos(v) * Math.sin(u);
      const ripple = 1 + 0.035 * Math.sin(u * 11 + v * 7 + side) * Math.sin(v * 9 - u * 3);
      const medial = lx < 0 ? 0.22 : 1;
      const temporal = Math.exp(-((lz - 0.3) ** 2 + (ly - 0.55) ** 2) / 0.07) * Math.max(0, lx);
      const frontLift = lz > 0 ? 0.92 : 1;
      return {
        x: side * (0.05 + 0.42 * (lx * medial + 0.12 * temporal) * ripple),
        y: (ly > 0 ? ly * 0.5 : ly * 0.66 * frontLift) * ripple + 0.12 * temporal - 0.05,
        z: lz * 0.92 * ripple - 0.04 * temporal,
      };
    }
    function cerebellum(u: number, v: number): Point3 {
      const r = 1 + 0.03 * Math.sin(v * 22);
      return { x: 0.36 * Math.cos(v) * Math.cos(u) * r, y: 0.42 + 0.17 * Math.sin(v) * r, z: -0.58 + 0.24 * Math.cos(v) * Math.sin(u) * r };
    }
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const dx of [-0.05, 0.05]) path([{ x: dx, y: 0.38, z: -0.32 }, { x: dx, y: 0.7, z: -0.38 }, { x: dx * 0.8, y: 1.02, z: -0.44 }], line, 0.5, 1.4);
      // Cerebellum folia: tight horizontal bands under the occipital lobe.
      for (let j = 0; j < 14; j++) {
        const v = -1.3 + j / 13 * 2.6; const points: Point3[] = [];
        for (let k = 0; k <= 60; k++) points.push(cerebellum(k / 60 * Math.PI * 2, v));
        path(points, line, 0.4, 0.55);
      }
      for (const side of [-1, 1]) {
        // Gyri and sulci: meandering contour bands across the whole hemisphere.
        for (let band = 0; band < 34; band++) {
          const base = -1.45 + band / 33 * 2.9; const points: Point3[] = [];
          for (let k = 0; k <= 140; k++) {
            const u = k / 140 * Math.PI * 2;
            const v = base + Math.sin(u * (4 + band % 5) + band * 1.3) * 0.07 + Math.sin(u * 13 + band * 0.7) * 0.025;
            points.push(cortex(side, u, v));
          }
          path(points, line, 0.55, 0.7);
        }
        // Central and lateral sulci: the two deep grooves that make it read as a brain.
        const central: Point3[] = []; const lateral: Point3[] = [];
        for (let k = 0; k <= 50; k++) { const t = k / 50; central.push(cortex(side, 0.1 + 0.25 * Math.sin(t * 9) * 0.1, -1.4 + t * 1.25)); lateral.push(cortex(side, 0.85 - t * 1.3, 0.3 - t * 0.35 + Math.sin(t * 8) * 0.03)); }
        path(central, primary, 0.5, 1.1); path(lateral, primary, 0.5, 1.1);
        for (let j = 0; j < 10; j++) {
          const u = j / 10 * Math.PI * 2; const points: Point3[] = [];
          for (let k = 0; k <= 50; k++) points.push(cortex(side, u, -Math.PI / 2 + k / 50 * Math.PI));
          path(points, faint, 0.35, 0.5);
        }
      }
      const nodes = memories.slice(0, 32).map((_, index) => project(cortex(index % 2 ? 1 : -1, index * 2.39996, -1.05 + (index % 7) / 6 * 1.6)));
      ctx.strokeStyle = secondary; ctx.lineWidth = 0.6 * dpr;
      nodes.forEach((p, i) => { const q = nodes[i + 1]; if (!q) return; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 - 14 * dpr, q.x, q.y); ctx.stroke(); });
      nodes.forEach((p) => { ctx.beginPath(); ctx.arc(p.x, p.y, 2.4 * dpr, 0, Math.PI * 2); ctx.fillStyle = secondary; ctx.globalAlpha = p.z > -0.2 ? 0.95 : 0.35; ctx.fill(); });
      ctx.globalAlpha = 1;
      const active = connectorNames.filter(([id]) => connectors[id].enabled);
      active.forEach(([, name], index) => {
        const angle = -Math.PI / 2 + index / Math.max(1, active.length) * Math.PI * 2;
        const start = { x: Math.cos(angle) * 1.25, y: Math.sin(angle) * 0.95, z: 0.2 };
        const end = cortex(Math.cos(angle) > 0 ? 1 : -1, angle, Math.sin(angle) * 0.8);
        const points: Point3[] = [];
        for (let k = 0; k <= 40; k++) { const t = k / 40; points.push({ x: start.x * (1 - t) + end.x * t, y: start.y * (1 - t) + end.y * t + Math.sin(t * Math.PI) * 0.12, z: start.z * (1 - t) + end.z * t }); }
        path(points, primary, 0.55, 0.8);
        const p = project(start); ctx.beginPath(); ctx.arc(p.x, p.y, 2.6 * dpr, 0, Math.PI * 2); ctx.fillStyle = primary; ctx.fill();
        ctx.font = `${11 * dpr}px Geist, sans-serif`; ctx.fillStyle = line; ctx.textAlign = p.x < width * dpr / 2 ? "right" : "left";
        ctx.fillText(name, p.x + (p.x < width * dpr / 2 ? -8 : 8) * dpr, p.y + 4 * dpr);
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
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-5xl gap-0 overflow-hidden rounded-2xl border-border bg-panel p-0"><div className="border-b border-border px-5 py-4 pr-12"><DialogTitle className="flex items-center gap-2 text-base font-medium"><Brain size={18} strokeWidth={1.5} />Memória</DialogTitle><DialogDescription className="mt-1 text-xs text-muted-foreground">Um cérebro local para as preferências que você pede para guardar.</DialogDescription></div><div className="grid max-h-[78dvh] min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)] lg:overflow-hidden"><section className="relative min-h-[340px] border-b border-border bg-deep lg:min-h-0 lg:border-b-0 lg:border-r"><BrainCanvas memories={memories} connectors={connectors} reset={reset} /><div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-3"><div className="text-xs text-subtle">Arraste para girar<br />{memories.length} {memories.length === 1 ? "memória" : "memórias"}</div><button aria-label="Restaurar rotação" onClick={() => setReset((n) => n + 1)} className="pointer-events-auto grid h-8 w-8 place-items-center rounded-lg border border-border bg-panel text-muted-foreground hover:text-foreground"><RotateCcw size={15} strokeWidth={1.5} /></button></div></section><section className="flex min-h-0 flex-col p-4 lg:overflow-y-auto"><div className="mb-4"><label className="text-xs text-muted-foreground" htmlFor="new-memory">Guardar uma preferência</label><textarea id="new-memory" rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex: prefiro respostas diretas e em português" className="mt-2 w-full resize-none rounded-lg border border-border bg-deep px-3 py-2 text-sm leading-6 outline-hidden placeholder:text-subtle focus:border-white/20" /><button onClick={add} disabled={!draft.trim()} className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground disabled:opacity-40"><Plus size={14} strokeWidth={1.5} />Guardar memória</button></div><div className="mb-2 border-t border-border pt-4 text-xs text-subtle">Memórias salvas</div>{memories.length === 0 ? <p className="text-sm leading-6 text-muted-foreground">Nada guardado ainda. Você também pode escrever “lembre disto” numa conversa.</p> : <ul className="space-y-2">{memories.map((memory) => <li key={memory.id} className="flex items-start gap-2 rounded-lg border border-border bg-panel-2/40 p-3"><span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{memory.text}</span><button aria-label={`Apagar memória ${memory.text}`} onClick={() => setMemories(memories.filter((item) => item.id !== memory.id))} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-subtle hover:bg-white/5 hover:text-foreground"><Trash2 size={14} strokeWidth={1.5} /></button></li>)}</ul>}</section></div></DialogContent></Dialog>;
}
