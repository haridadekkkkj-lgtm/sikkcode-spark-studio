import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "SikkCode v1" }, { name: "description", content: "Agente de desenvolvimento de IA com seus próprios modelos." }] }),
  component: App,
});

type Model = { id: string; name: string; baseUrl: string; apiKey: string; model: string };
type Msg = { role: "user" | "assistant"; content: string };
type Profile = { aiIcon: string; userIcon: string; userName: string; aiCallsUser: string };
const PRESETS = [
  { name: "OpenAI GPT-4o", baseUrl: "https://api.openai.com/v1", model: "gpt-4o" },
  { name: "DeepSeek Chat", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
  { name: "Groq Llama", baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
];
const MODES = ["Build", "Plan", "Custom"];

function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  useEffect(() => { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); }, [key]);
  const set = (n: T) => { setV(n); localStorage.setItem(key, JSON.stringify(n)); };
  return [v, set] as const;
}

function App() {
  const [models, setModels] = useStored<Model[]>("sk.models", []);
  const [profile, setProfile] = useStored<Profile>("sk.profile", { aiIcon: "◆", userIcon: "◯", userName: "Dev", aiCallsUser: "chefe" });
  const [sel, setSel] = useStored<string>("sk.sel", "");
  const [mode, setMode] = useState("Build");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<null | "models" | "profile" | "market">(null);
  const [att, setAtt] = useState<{ name: string; text: string }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const current = models.find((m) => m.id === sel) ?? models[0];

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send() {
    const text = input.trim();
    if (!text && !att.length) return;
    const full = text + att.map((a) => `\n\n\`\`\`${a.name}\n${a.text}\n\`\`\``).join("");
    const next: Msg[] = [...msgs, { role: "user", content: full }];
    setMsgs([...next, { role: "assistant", content: "" }]); setInput(""); setAtt([]);
    if (!current) { setMsgs([...next, { role: "assistant", content: "Nenhum modelo configurado. Abra **Modelos** e adicione seu Nome, Base URL e API Key." }]); return; }
    setBusy(true);
    const sys = `Você é SikkCode v1, um agente de desenvolvimento de IA no modo ${mode}. Chame o usuário (${profile.userName}) de "${profile.aiCallsUser}". Responda com código em blocos markdown com linguagem e nome de arquivo quando possível.`;
    try {
      const r = await fetch(current.baseUrl.replace(/\/$/, "") + "/chat/completions", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${current.apiKey}` },
        body: JSON.stringify({ model: current.model, stream: true, messages: [{ role: "system", content: sys }, ...next] }),
      });
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
      const rd = r.body.getReader(); const dec = new TextDecoder(); let buf = "", acc = "";
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() ?? "";
        for (const l of lines) {
          const d = l.replace(/^data: ?/, "").trim();
          if (!d || d === "[DONE]" || !l.startsWith("data")) continue;
          try { acc += JSON.parse(d).choices?.[0]?.delta?.content ?? ""; } catch { /* partial */ }
        }
        setMsgs([...next, { role: "assistant", content: acc }]);
      }
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: `⚠ Erro ao chamar o modelo: ${e instanceof Error ? e.message : e}` }]);
    } finally { setBusy(false); }
  }

  const started = msgs.length > 0;
  const lastAi = [...msgs].reverse().find((m) => m.role === "assistant");
  const artifacts = lastAi ? parseBlocks(lastAi.content).filter((b) => b.type === "code") as CodeBlock[] : [];

  const prompt = (
    <div className="w-full max-w-3xl">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <select value={mode} onChange={(e) => setMode(e.target.value)} className="rounded-md border border-border bg-panel px-2 py-1.5 text-foreground outline-hidden">
          {MODES.map((m) => <option key={m}>{m}</option>)}
        </select>
        <select value={current?.id ?? ""} onChange={(e) => e.target.value === "__add" ? setModal("models") : setSel(e.target.value)} className="max-w-48 rounded-md border border-border bg-panel px-2 py-1.5 text-foreground outline-hidden">
          {models.length === 0 && <option value="">Sem modelos</option>}
          {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          <option value="__add">+ Adicionar modelo…</option>
        </select>
        <Btn onClick={() => setModal("market")}>Marketplace</Btn>
        <Btn onClick={() => setModal("models")}>Modelos</Btn>
        <Btn onClick={() => setModal("profile")}>Perfil</Btn>
      </div>
      <div className="rounded-2xl border border-border bg-panel p-3 transition focus-within:border-white/20">
        {att.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{att.map((a, i) => (
          <span key={i} className="rounded bg-panel-2 px-2 py-0.5 text-xs text-muted-foreground">{a.name} <button onClick={() => setAtt(att.filter((_, j) => j !== i))}>×</button></span>))}</div>}
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={started ? 2 : 3}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!busy) send(); } }}
          placeholder="Pergunte qualquer coisa, cole códigos, ou / para comandos..."
          className="w-full resize-none bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground" />
        <div className="flex items-center justify-between">
          <div className="flex gap-1 text-muted-foreground">
            <IconBtn label="Anexar arquivo" onClick={() => fileRef.current?.click()}>📎</IconBtn>
            <IconBtn label="Inserir bloco de código" onClick={() => setInput(input + "\n```\n\n```")}>{"</>"}</IconBtn>
            <IconBtn label="Comandos" onClick={() => setInput("/")}>/</IconBtn>
            <IconBtn label="Nova conversa" onClick={() => setMsgs([])}>＋</IconBtn>
            <input ref={fileRef} type="file" multiple hidden onChange={async (e) => {
              const fs = Array.from(e.target.files ?? []);
              const read = await Promise.all(fs.map(async (f) => ({ name: f.name, text: (await f.text()).slice(0, 50000) })));
              setAtt([...att, ...read]); e.target.value = "";
            }} />
          </div>
          <button aria-label="Enviar" disabled={busy} onClick={send} className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40">↑</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col bg-deep text-foreground">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">SikkCode <span className="text-muted-foreground">v1</span></div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className={`h-2 w-2 rounded-full ${current ? "bg-online shadow-[0_0_8px_var(--online)]" : "bg-muted-foreground"}`} />
          {current ? current.name : "offline"}
        </div>
      </header>
      {!started ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 fade-in">
          <div className="text-center">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">SikkCode <span className="text-muted-foreground">v1</span></h1>
            <p className="mt-2 text-sm text-muted-foreground">Olá, {profile.aiCallsUser}. O que vamos construir hoje?</p>
          </div>
          {prompt}
        </main>
      ) : (
        <div className="flex min-h-0 flex-1">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="mx-auto flex max-w-3xl flex-col gap-6">
                {msgs.map((m, i) => (
                  <div key={i} className="flex gap-3 fade-in">
                    <Avatar v={m.role === "user" ? profile.userIcon : profile.aiIcon} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 text-xs text-muted-foreground">{m.role === "user" ? profile.userName : "SikkCode"}</div>
                      {m.content ? <Rich text={m.content} /> : <span className="animate-pulse text-muted-foreground">pensando…</span>}
                    </div>
                  </div>
                ))}
                <div ref={end} />
              </div>
            </div>
            <div className="flex justify-center border-t border-border p-3">{prompt}</div>
          </div>
          {artifacts.length > 1 && <Artifacts items={artifacts} />}
        </div>
      )}
      {modal === "models" && <ModelsModal models={models} setModels={setModels} onClose={() => setModal(null)} onPick={setSel} />}
      {modal === "market" && <Modal title="Marketplace de predefinições" onClose={() => setModal(null)}>
        <div className="grid gap-2">{PRESETS.map((p) => (
          <div key={p.name} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-panel-2 p-3">
            <div className="min-w-0"><div className="text-sm">{p.name}</div><div className="truncate text-xs text-muted-foreground">{p.baseUrl} · {p.model}</div></div>
            <Btn onClick={() => { const id = crypto.randomUUID(); setModels([...models, { ...p, id, apiKey: "" }]); setSel(id); setModal("models"); }}>Baixar</Btn>
          </div>))}</div>
      </Modal>}
      {modal === "profile" && <Modal title="Perfil e aparência" onClose={() => setModal(null)}>
        {([["aiIcon", "Ícone da IA (emoji ou URL de imagem)"], ["userIcon", "Seu ícone (emoji ou URL de imagem)"], ["userName", "Seu nome"], ["aiCallsUser", "Como a IA te chama"]] as const).map(([k, l]) => (
          <Field key={k} label={l} value={profile[k]} onChange={(v) => setProfile({ ...profile, [k]: v })} />))}
      </Modal>}
    </div>
  );
}

function Avatar({ v }: { v: string }) {
  return <div className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-panel-2 text-xs">
    {/^https?:|^data:/.test(v) ? <img src={v} alt="" className="h-full w-full object-cover" /> : v}</div>;
}
function Btn(p: { onClick: () => void; children: React.ReactNode }) {
  return <button onClick={p.onClick} className="rounded-md border border-border bg-panel px-2.5 py-1.5 text-xs text-muted-foreground transition hover:bg-panel-2 hover:text-foreground">{p.children}</button>;
}
function IconBtn(p: { onClick: () => void; children: React.ReactNode; label: string }) {
  return <button aria-label={p.label} title={p.label} onClick={p.onClick} className="grid h-8 min-w-8 place-items-center rounded-md px-1 text-xs transition hover:bg-panel-2 hover:text-foreground">{p.children}</button>;
}
function Field(p: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return <label className="mb-3 block text-xs text-muted-foreground">{p.label}
    <input type={p.type ?? "text"} value={p.value} onChange={(e) => p.onChange(e.target.value)} className="mt-1 w-full rounded-md border border-border bg-deep px-3 py-2 text-sm text-foreground outline-hidden focus:border-white/25" /></label>;
}
function Modal(p: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm fade-in" onClick={p.onClose}>
    <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-panel p-5" onClick={(e) => e.stopPropagation()}>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{p.title}</h2><button aria-label="Fechar" onClick={p.onClose} className="text-muted-foreground hover:text-foreground">✕</button></div>
      {p.children}</div></div>;
}

function ModelsModal({ models, setModels, onClose, onPick }: { models: Model[]; setModels: (m: Model[]) => void; onClose: () => void; onPick: (id: string) => void }) {
  const blank = { id: "", name: "", baseUrl: "", apiKey: "", model: "" };
  const [f, setF] = useState<Model>(blank);
  const ok = f.name && f.baseUrl && f.apiKey;
  return <Modal title="Modelos (BYOK)" onClose={onClose}>
    <div className="mb-4 grid gap-2">{models.map((m) => (
      <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-panel-2 px-3 py-2 text-sm">
        <div className="min-w-0"><div className="truncate">{m.name}</div><div className="truncate text-xs text-muted-foreground">{m.baseUrl} {m.apiKey ? "· chave ✓" : "· sem chave"}</div></div>
        <div className="flex shrink-0 gap-1"><Btn onClick={() => setF(m)}>Editar</Btn><Btn onClick={() => setModels(models.filter((x) => x.id !== m.id))}>Remover</Btn></div>
      </div>))}</div>
    <Field label="Nome do Modelo *" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
    <Field label="Base URL da API *" value={f.baseUrl} onChange={(v) => setF({ ...f, baseUrl: v })} />
    <Field label="Chave de API (API Key) *" type="password" value={f.apiKey} onChange={(v) => setF({ ...f, apiKey: v })} />
    <Field label="ID do modelo na API (ex: gpt-4o)" value={f.model} onChange={(v) => setF({ ...f, model: v })} />
    <p className="mb-3 text-xs text-muted-foreground">As chaves ficam salvas só neste navegador e são enviadas direto ao provedor.</p>
    <button disabled={!ok} onClick={() => {
      const m = { ...f, model: f.model || f.name, id: f.id || crypto.randomUUID() };
      setModels(f.id ? models.map((x) => (x.id === f.id ? m : x)) : [...models, m]); onPick(m.id); setF(blank);
    }} className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-40">{f.id ? "Salvar alterações" : "Adicionar modelo"}</button>
  </Modal>;
}

type CodeBlock = { type: "code"; lang: string; code: string };
type Block = { type: "text"; text: string } | CodeBlock;
function parseBlocks(s: string): Block[] {
  const out: Block[] = []; const re = /```([^\n`]*)\n?([\s\S]*?)(```|$)/g; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ type: "text", text: s.slice(last, m.index) });
    out.push({ type: "code", lang: (m[1] ?? "").trim() || "code", code: (m[2] ?? "").replace(/\n$/, "") });
    last = re.lastIndex; if (m[0] === "") break;
  }
  if (last < s.length) out.push({ type: "text", text: s.slice(last) });
  return out;
}
function inline(t: string) {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("`") ? <code key={i} className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.85em]">{p.slice(1, -1)}</code>
    : p.startsWith("**") ? <strong key={i} className="text-foreground">{p.slice(2, -2)}</strong> : p);
}
function Rich({ text }: { text: string }) {
  return <div className="space-y-3 text-sm leading-relaxed text-foreground/90">{parseBlocks(text).map((b, i) =>
    b.type === "code" ? <Code key={i} b={b} /> : <div key={i} className="whitespace-pre-wrap break-words">{inline(b.text.trim())}</div>)}</div>;
}
function Copy({ text }: { text: string }) {
  const [c, setC] = useState(false);
  return <button onClick={() => { navigator.clipboard.writeText(text); setC(true); setTimeout(() => setC(false), 1200); }} className="text-xs text-muted-foreground hover:text-foreground">{c ? "Copiado ✓" : "Copiar"}</button>;
}
function Code({ b }: { b: CodeBlock }) {
  return <div className="overflow-hidden rounded-xl border border-border bg-panel">
    <div className="flex items-center justify-between border-b border-border bg-panel-2 px-3 py-1.5 text-xs text-muted-foreground"><span>{b.lang}</span><Copy text={b.code} /></div>
    <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed"><code>{b.code}</code></pre></div>;
}
function Artifacts({ items }: { items: CodeBlock[] }) {
  const [t, setT] = useState(0); const cur = items[Math.min(t, items.length - 1)] ?? items[0]!;
  return <aside className="hidden w-[42%] min-w-0 flex-col border-l border-border bg-panel lg:flex">
    <div className="flex overflow-x-auto border-b border-border">{items.map((a, i) => (
      <button key={i} onClick={() => setT(i)} className={`shrink-0 border-r border-border px-3 py-2 text-xs ${i === t ? "bg-deep text-foreground" : "text-muted-foreground hover:text-foreground"}`}>{a.lang} {i + 1}</button>))}</div>
    <div className="flex justify-end px-3 py-1.5"><Copy text={cur.code} /></div>
    <pre className="flex-1 overflow-auto px-3 pb-3 font-mono text-xs leading-relaxed"><code>{cur.code}</code></pre>
  </aside>;
}
