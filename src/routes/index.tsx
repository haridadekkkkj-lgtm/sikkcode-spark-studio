import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Boxes, Brain, Check, ChevronDown, Code2, Download, ImagePlus, KeyRound, MessageSquare, PanelLeft, PanelRight, Paperclip, Plug, Plus, Settings as SettingsIcon, Square, Terminal as TerminalIcon, Trash2, X } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DEFAULT_AUTO_JB, DEFAULT_PREFERENCES, DEFAULT_PROFILE, MODES, buildSystemPrompt, chatsInSpace, contrastForeground, extractUrls, hexToOklch, isSiteRequest, latestArtifacts, parseBlocks, readWebsite, siteContext, streamChat, useStored, wantsWebSearch, type AutoJb, type Chat, type CodeBlock, type Img, type MediaResult, type MemoryEntry, type Model, type Msg, type Preferences, type Profile } from "@/lib/sikk";
import { STARTER_MODELS } from "@/lib/starter";
import { DEFAULT_CONNECTORS, collectMedia, searchWeb, wantsImagesForSite, wantsMedia, type Connectors } from "@/lib/connectors";
import { AiAvatar, Kbd, UserAvatar } from "@/components/sikk/Avatar";
import { Rich } from "@/components/sikk/Rich";
import { Artifacts } from "@/components/sikk/Artifacts";
import { Settings, type Tab } from "@/components/sikk/Settings";
import { Splash } from "@/components/sikk/Splash";
import { Activity } from "@/components/sikk/Activity";
import { MediaCards } from "@/components/sikk/MediaCards";
import { MemoryBrain } from "@/components/sikk/MemoryBrain";
import { Button } from "@/components/ui/button";
import { readAttachment } from "@/lib/attachments";
import { generateImage } from "@/lib/images";
import { AutoJbControl } from "@/components/sikk/AutoJbControl";
import { editWorkspaceFile } from "@/lib/terminal";
import { WorkspaceEditor } from "@/components/sikk/WorkspaceEditor";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SikkCode v1 — seu agente de desenvolvimento" },
    { name: "description", content: "Converse, gere e visualize sites com seus próprios modelos de IA e chaves de API." },
    { property: "og:title", content: "SikkCode v1 — seu agente de desenvolvimento" },
    { property: "og:description", content: "Converse, gere e visualize sites com seus próprios modelos de IA e chaves de API." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: App,
});

const menuCls = "min-w-56 rounded-md border-border bg-panel p-1 text-foreground";
const chipCls = "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground";
const iconBtn = "grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground";

function App() {
  const [models, setModels] = useStored<Model[]>("sk.models", []);
  const [profile, setProfile] = useStored<Profile>("sk.profile2", DEFAULT_PROFILE);
  const [preferences, setPreferences] = useStored<Preferences>("sk.preferences", DEFAULT_PREFERENCES);
  const [autoJb, setAutoJb] = useStored<AutoJb>("sk.autojb", DEFAULT_AUTO_JB);
  const [connectors, setConnectors] = useStored<Connectors>("sk.connectors.v2", DEFAULT_CONNECTORS);
  const [sel, setSel] = useStored<string>("sk.sel", "silk-default");
  const [chats, setChats] = useStored<Chat[]>("sk.chats", []);
  const [memories, setMemories] = useStored<MemoryEntry[]>("sk.memories", []);
  const [chatId, setChatId] = useState<string>("");
  const [space, setSpace] = useState<"dev" | "real">("dev");
  const real = space === "real";
  const [mode, setMode] = useState("Build");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [settings, setSettings] = useState<{ open: boolean; tab: Tab }>({ open: false, tab: "models" });
  const [files, setFiles] = useState<{ name: string; text: string }[]>([]);
  const [imgs, setImgs] = useState<Img[]>([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [attaching, setAttaching] = useState(0);
  const [side, setSide] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [brain, setBrain] = useState(false);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<"chat" | "site" | "image">("chat");
  const [art, setArt] = useState({ open: true, i: 0 });
  const [editor, setEditor] = useState(true);
  const [terminal, setTerminal] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const availableModels = useMemo(() => [...STARTER_MODELS, ...models.filter((model) => model.transport !== "starter")], [models]);
  const current = availableModels.find((m) => m.id === sel) ?? availableModels[0];
  const updateModels = (next: Model[]) => setModels(next.filter((model) => model.transport !== "starter"));
  const visibleChats = chatsInSpace(chats, space);
  const chat = visibleChats.find((c) => c.id === chatId);
  const msgs = chat?.msgs ?? [];
  const artifacts = useMemo(() => latestArtifacts(msgs.filter((m) => m.role === "assistant").flatMap((m) => parseBlocks(m.content).filter((b): b is CodeBlock => b.type === "code" && b.lang.toLowerCase() !== "sikk-questions"))), [msgs]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs]);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary", hexToOklch(preferences.primary));
    root.style.setProperty("--primary-foreground", contrastForeground(preferences.primary));
    root.style.setProperty("--secondary", hexToOklch(preferences.secondary));
    root.style.setProperty("--secondary-foreground", contrastForeground(preferences.secondary));
    root.style.setProperty("--panel-2", hexToOklch(preferences.secondary));
    root.style.setProperty("--radius", `${preferences.borderRadius ?? 6}px`);
  }, [preferences.primary, preferences.secondary, preferences.borderRadius]);
  // O painel de artefatos cobre a tela inteira abaixo de lg; no celular ele começa fechado.
  useEffect(() => { if (window.innerWidth < 1024) { setArt((a) => ({ ...a, open: false })); setEditor(false); } }, []);
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 640);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  // A caixa cresce com o texto digitado para nenhuma linha ficar escondida.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    const hasChat = msgs.length > 0;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(Math.max(ta.scrollHeight, hasChat ? 48 : narrow ? 56 : 96), 240)}px`;
  }, [input, msgs.length, narrow]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); newChat(); }
      if ((e.metaKey || e.ctrlKey) && e.key === ",") { e.preventDefault(); setSettings({ open: true, tab: "models" }); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [space, busy]);

  function newChat(target: "dev" | "real" = space) {
    if (busy) return;
    setSpace(target); setChatId(""); setInput(""); setFiles([]); setImgs([]); setAttachmentError(""); setSide(false); setArt((a) => ({ ...a, open: false }));
    if (window.innerWidth >= 768) taRef.current?.focus(); else taRef.current?.blur();
  }
  function saveFile(file: string, code: string) {
    if (busy) throw new Error("Aguarde a resposta terminar antes de editar.");
    const id = chatId || crypto.randomUUID();
    const base: Chat = chat ?? { id, space: "dev", title: "Meu projeto", updated: Date.now(), msgs: [] };
    const next = editWorkspaceFile(base, file, code);
    setChatId(id); setChats(old => [next, ...old.filter(c => c.id !== id)]);
    const index = artifacts.findIndex(item => item.file === file);
    setArt(old => ({ ...old, i: index < 0 ? artifacts.length : index }));
  }
  const openSettings = (tab: Tab) => { setSide(false); setSettings({ open: true, tab }); };

  async function attach(incoming: File[]) {
    if (!incoming.length) return;
    setAttaching((n) => n + 1); setAttachmentError("");
    try {
      const results = await Promise.allSettled(incoming.map(readAttachment));
      const errors: string[] = [];
      for (const result of results) {
        if (result.status === "rejected") { errors.push(result.reason instanceof Error ? result.reason.message : "Não consegui ler o anexo."); continue; }
        const value = result.value;
        if (value.kind === "image") setImgs((old) => [...old, value.image]);
        else setFiles((old) => [...old, value.file]);
      }
      setAttachmentError(errors.join("\n"));
    } finally { setAttaching((n) => n - 1); }
  }

  async function send() {
    const text = input.trim();
    const activeMode = real ? "Na Real" : mode;
    if ((!text && !files.length && !imgs.length) || busy || attaching) return;
    if (activeMode === "Imagem" && imgs.length) { setAttachmentError("O modo Imagem cria imagens a partir de texto; edição de imagens não é suportada por este botão."); return; }
    const full = text + files.map((a) => `\n\n\`\`\`${a.name}\n${a.text}\n\`\`\``).join("");
    const userMsg: Msg = { role: "user", content: full, images: imgs.length ? imgs : undefined };
    const id = chatId || crypto.randomUUID();
    const history = [...msgs, userMsg];
    let media: MediaResult[] = [];
    let latestText = "";
    let reasoning = "";
    const write = (content: string, images?: Img[], mediaItems?: MediaResult[]) => setChats((cs) => {
      const assistant: Msg = { role: "assistant", content, ...(reasoning ? { reasoning } : {}), ...(images?.length ? { images } : {}), ...(mediaItems?.length ? { media: mediaItems } : {}) };
      const c: Chat = { id, space, title: (cs.find((x) => x.id === id)?.title ?? text.slice(0, 48)) || "Imagem", updated: Date.now(), msgs: [...history, assistant] };
      return [c, ...cs.filter((x) => x.id !== id)];
    });
    setChatId(id); setInput(""); setFiles([]); setImgs([]); write("");
    if (!current) { write("Nenhum modelo configurado. Abra **Configurações → Modelos** e adicione o nome, a Base URL e a chave de API"); return; }
    if (!current.apiKey && current.transport !== "starter") { write(`O modelo **${current.name}** ainda não tem chave de API. Adicione em **Configurações → Modelos**`); return; }
    if (!current.model) { write(`Escolha um modelo em **Configurações → Modelos → Buscar modelos**. O SikkCode não escolhe um ID por você.`); return; }
    if (/\b(lembre|guarde|memorize|anote)\b[^\n]{0,24}\b(dist[oó]|isso|esta|este)\b/i.test(text)) {
      const saved = text.replace(/^\s*\b(lembre|guarde|memorize|anote)\b[^\n]{0,24}\b(dist[oó]|isso|esta|este)\b[:,]?\s*/i, "").trim() || text;
      setMemories((old) => [...old, { id: crypto.randomUUID(), text: saved, created: Date.now() }]);
    }
    setBusy(true); setStep(0);
    abort.current = new AbortController();
    const sig = abort.current.signal;
    let contentForApi = full;
    const site = isSiteRequest(text);
    setKind(activeMode === "Imagem" ? "image" : site ? "site" : "chat");
    try {
      if (activeMode === "Imagem") {
        const imageModel = availableModels.find((model) => model.id === preferences.imageModelId);
        if (!imageModel || imageModel.transport === "starter") {
          write("Escolha um modelo próprio compatível em **Configurações → Modelos → Usar para imagens**. A conta iniciante não gera imagens e o SikkCode não troca o modelo por você.");
          return;
        }
        setPhase("Gerando imagem…");
        const images = await generateImage(imageModel, full, sig);
        write("", images);
        return;
      }
      const urls = extractUrls(text);
      if (urls.length) {
        setPhase(urls.length === 1 ? "Lendo o link…" : `Lendo ${urls.length} links…`);
        const pages = await Promise.allSettled(urls.map((url) => readWebsite(url, sig)));
        pages.forEach((page, i) => {
          const url = urls[i];
          if (!url) return;
          contentForApi += page.status === "fulfilled" ? siteContext(url, page.value) : `\n\nNão foi possível ler ${url}: ${page.reason instanceof Error ? page.reason.message : "erro desconhecido"}`;
        });
        setPhase("");
      }
      if (wantsMedia(text) || (site && wantsImagesForSite(text))) {
        setPhase("Buscando referências nos conectores…");
        const collected = await collectMedia(full, connectors, sig, site && !wantsMedia(text));
        media = collected.results;
        contentForApi += collected.context;
        if (collected.errors.length) contentForApi += `\n\nFalhas nos conectores: ${collected.errors.join(" ")}`;
        setPhase("");
      }
      if (preferences.webSearch && wantsWebSearch(text)) {
        setPhase("Pesquisando na web…");
        try { contentForApi += await searchWeb(text, sig); } catch { /* a pesquisa não é obrigatória */ }
        setPhase("");
      }
      setStep(1);
      const apiHistory = [...msgs, { ...userMsg, content: contentForApi }];
      const apiMsgs = [{ role: "system", content: buildSystemPrompt(activeMode, profile, preferences, memories, autoJb) }, ...apiHistory.map((m) => m.images?.length
        ? { role: m.role, content: [{ type: "text", text: m.content || "Analise a imagem" }, ...m.images.map((im) => ({ type: "image_url", image_url: { url: im.url } }))] }
        : { role: m.role, content: m.content })];
      await streamChat(current, apiMsgs, (t) => { latestText = t; setStep((s) => (t.includes("```") ? Math.max(s, 3) : Math.max(s, 2))); write(t, undefined, media); }, sig, (value) => { reasoning = value; write(latestText, undefined, media); });
    }
    catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) write(`Não foi possível falar com ${current.name}. ${e instanceof Error ? e.message : ""}`); }
    finally { setBusy(false); setPhase(""); setStep(0); abort.current = null; }
  }

  const started = msgs.length > 0;

  const prompt = (
    <div className="w-full max-w-3xl" onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }} onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); void attach(Array.from(e.dataTransfer.files)); } }}>
      <div className="composer rounded-md border border-border bg-panel transition-colors focus-within:border-primary/40">
        {(files.length > 0 || imgs.length > 0) && (
          <div className="flex flex-wrap gap-2 px-3 pt-3">
            {imgs.map((im, i) => (
              <div key={i} className="relative h-14 w-14 overflow-hidden rounded-md border border-border">
                <img src={im.url} alt={im.name} className="h-full w-full object-cover" />
                <button aria-label="Remover imagem" onClick={() => setImgs(imgs.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-md bg-deep/80 text-foreground"><X size={12} strokeWidth={1.5} /></button>
              </div>
            ))}
            {files.map((a, i) => (
              <span key={i} className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-panel-2 pl-2.5 pr-1 font-mono text-xs text-muted-foreground">
                <Code2 size={14} strokeWidth={1.5} />{a.name}
                <button aria-label={`Remover ${a.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="grid h-6 w-6 place-items-center rounded hover:text-foreground"><X size={12} strokeWidth={1.5} /></button>
              </span>
            ))}
          </div>
        )}
        <textarea ref={taRef} value={input} onChange={(e) => setInput(e.target.value)} rows={started ? 1 : 3}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          aria-label="Mensagem"
          onPaste={(e) => {
            const pasted = Array.from(e.clipboardData.files);
            if (pasted.length) { e.preventDefault(); void attach(pasted); }
          }}
          placeholder={narrow ? "O que vamos fazer?" : "O que vamos fazer? Descreva seu pedido ou cole código"}
          className="block max-h-60 min-h-12 w-full resize-none bg-transparent px-4 pt-3 text-sm leading-6 text-foreground outline-hidden placeholder:text-subtle" />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-2">
          <div className="flex min-w-0 items-center gap-0.5">
            <DropdownMenu>
              <DropdownMenuTrigger className={chipCls} disabled={real || busy}>{real ? "Na Real" : mode}<ChevronDown size={14} strokeWidth={1.5} /></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className={menuCls}>
                {MODES.map((m) => (
                  <DropdownMenuItem key={m.id} onSelect={() => setMode(m.id)} className="flex items-start gap-2 rounded-md px-2 py-2">
                    <span className="mt-0.5 w-4">{mode === m.id && <Check size={14} strokeWidth={1.5} />}</span>
                    <span><span className="block text-sm">{m.id}</span><span className="block text-xs text-muted-foreground">{m.hint}</span></span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger className={`${chipCls} min-w-0`}>
                <span className="max-w-24 truncate sm:max-w-36">{current?.name ?? "Sem modelo"}</span><ChevronDown size={14} strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className={menuCls}>
                {availableModels.map((m) => (
                  <DropdownMenuItem key={m.id} onSelect={() => setSel(m.id)} className="flex items-center gap-2 rounded-md px-2 py-2">
                    <span className="w-4">{current?.id === m.id && <Check size={14} strokeWidth={1.5} />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm">{m.name}</span><span className="block truncate font-mono text-xs text-muted-foreground">{m.model}</span></span>
                  </DropdownMenuItem>
                ))}
                {models.length > 0 && <DropdownMenuSeparator className="bg-border" />}
                <DropdownMenuItem onSelect={() => openSettings("models")} className="gap-2 rounded-md px-2 py-2 text-sm"><KeyRound size={16} strokeWidth={1.5} />Adicionar modelo</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => openSettings("market")} className="gap-2 rounded-md px-2 py-2 text-sm"><Boxes size={16} strokeWidth={1.5} />Marketplace</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <AutoJbControl value={autoJb} onChange={setAutoJb} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <Button variant="ghost" size="icon" aria-label="Anexar arquivo" title="Anexar arquivo" className={iconBtn} disabled={attaching > 0} onClick={() => fileRef.current?.click()}><Paperclip size={16} strokeWidth={1.5} /></Button>
            <Button variant="ghost" size="icon" aria-label="Adicionar imagem" title="Adicionar imagem" className={iconBtn} disabled={attaching > 0} onClick={() => imgRef.current?.click()}><ImagePlus size={16} strokeWidth={1.5} /></Button>
            {busy
              ? <button aria-label="Parar" onClick={() => abort.current?.abort()} className="ml-1 grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground"><Square size={12} strokeWidth={1.5} fill="currentColor" /></button>
              : <Button size="icon" aria-label="Enviar" onClick={send} disabled={attaching > 0 || (!input.trim() && !files.length && !imgs.length)} className="ml-1 grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-30"><ArrowUp size={16} strokeWidth={1.5} /></Button>}
            <input ref={fileRef} aria-label="Arquivo para anexar" type="file" multiple className="sr-only" onChange={(e) => {
              const incoming = Array.from(e.target.files ?? []); e.target.value = ""; void attach(incoming);
            }} />
            <input ref={imgRef} aria-label="Imagem para anexar" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
              const incoming = Array.from(e.target.files ?? []); e.target.value = ""; void attach(incoming);
            }} />
          </div>
        </div>
      </div>
      {attaching > 0 && <p role="status" className="mt-2 text-xs text-muted-foreground">Lendo anexos…</p>}
      {attachmentError && <p role="alert" className="mt-2 whitespace-pre-wrap text-sm text-destructive">{attachmentError}</p>}
      <div className="mt-2 hidden items-center justify-center gap-4 text-xs text-subtle sm:flex">
        <span className="flex items-center gap-1.5"><Kbd>↵</Kbd> enviar</span>
        <span className="flex items-center gap-1.5"><Kbd>⇧</Kbd><Kbd>↵</Kbd> nova linha</span>
        <span className="flex items-center gap-1.5"><Kbd>Ctrl</Kbd><Kbd>K</Kbd> nova conversa</span>
      </div>
    </div>
  );

  const sidebar = (
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-52 shrink-0 flex-col border-r border-border bg-panel transition-transform duration-200 md:static md:translate-x-0 ${side ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-12 items-center justify-between border-b border-border px-4">
        <span className="text-sm font-medium tracking-tight text-foreground">SikkCode <span className="font-mono text-xs text-subtle">v1</span></span>
        <button aria-label="Fechar menu" onClick={() => setSide(false)} className={`${iconBtn} md:hidden`}><X size={16} strokeWidth={1.5} /></button>
      </div>
      <div className="px-3 pt-3">
        <button onClick={() => newChat()} disabled={busy} className="flex h-9 w-full items-center justify-between rounded-md border border-border bg-panel-2 px-3 text-sm text-foreground transition-colors hover:bg-white/5">
          <span className="flex items-center gap-2"><Plus size={16} strokeWidth={1.5} />Nova conversa</span><span className="flex gap-0.5"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
        </button>
      </div>
      <div className="mt-5 px-4 text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">Workspace</div>
      <nav aria-label="Áreas do SikkCode" className="mt-2 space-y-1 border-b border-border px-2 pb-3">
        <button aria-pressed={!real} disabled={busy} onClick={() => newChat("dev")} className={`workspace-nav flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm transition-colors ${!real ? "bg-panel-2 text-foreground" : "text-muted-foreground hover:bg-accent"}`}><Code2 size={16} strokeWidth={1.5} />Workspace</button>
        <button aria-pressed={real} disabled={busy} onClick={() => newChat("real")} className={`workspace-nav flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm transition-colors ${real ? "bg-panel-2 text-foreground" : "text-muted-foreground hover:bg-white/5"}`}><MessageSquare size={16} strokeWidth={1.5} />Na Real</button>
        <button onClick={() => { setSpace("dev"); setSide(false); setEditor(true); setTerminal(true); }} className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-accent"><TerminalIcon size={16} />Terminal</button>
        <button onClick={() => { setSide(false); setBrain(true); }} className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-accent"><Brain size={16} strokeWidth={1.5} />Memória</button>
      </nav>
      <div className="mt-4 px-4 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">{real ? "Conversas · Na Real" : "Projetos e conversas"}</div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {visibleChats.length === 0 && <p className="px-2 text-xs text-subtle">Nenhuma conversa ainda</p>}
        {visibleChats.map((c) => (
          <div key={c.id} className={`group flex h-8 items-center rounded-md pr-1 transition-colors ${c.id === chatId ? "bg-panel-2" : "hover:bg-white/5"}`}>
            <button disabled={busy} onClick={() => { taRef.current?.blur(); setChatId(c.id); setSide(false); setArt((a) => ({ ...a, open: false })); }} className={`flex min-w-0 flex-1 items-center gap-2 px-2 text-left text-sm ${c.id === chatId ? "text-foreground" : "text-muted-foreground"}`}>
              <MessageSquare size={16} strokeWidth={1.5} className="shrink-0" /><span className="truncate">{c.title}</span>
            </button>
            <button aria-label={`Apagar ${c.title}`} onClick={() => { setChats(chats.filter((x) => x.id !== c.id)); if (c.id === chatId) setChatId(""); }} className="grid h-6 w-6 shrink-0 place-items-center rounded text-subtle opacity-100 hover:text-foreground md:opacity-0 md:group-hover:opacity-100"><Trash2 size={14} strokeWidth={1.5} /></button>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <div className="mb-2 grid gap-1">
          <div className="px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">Conexões</div>
          <button onClick={() => openSettings("connectors")} className="flex h-9 flex-1 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"><Plug size={14} strokeWidth={1.5} />Conectores</button>
        </div>
        <button onClick={() => openSettings("models")} className="mb-3 flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground"><SettingsIcon size={16} strokeWidth={1.5} />Configurações</button>
        <div className="flex h-11 items-center gap-2.5 border-t border-border px-2 pt-2">
          <UserAvatar src={profile.userImage} name={profile.userName} />
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{profile.userName}</span>
          <button aria-label="Abrir perfil" title="Abrir perfil" onClick={() => openSettings("profile")} className={iconBtn}><SettingsIcon size={16} strokeWidth={1.5} /></button>
        </div>
      </div>
    </aside>
  );

  return (
    <div data-density={preferences.density ?? "compact"} className="sikk-workspace flex h-dvh overflow-hidden bg-deep text-foreground">
      <Splash />
      {sidebar}
      {side && <div className="fixed inset-0 z-30 bg-background/80 md:hidden" onClick={() => setSide(false)} />}
      {!real && editor && <WorkspaceEditor items={artifacts} active={art.i} onPick={(i) => setArt((old) => ({ ...old, i }))} onClose={() => setEditor(false)} preferences={preferences} terminal={terminal} setTerminal={setTerminal} onSave={saveFile} />}
      <div className={`flex min-w-0 flex-1 flex-col ${!real && editor ? "lg:w-[360px] lg:max-w-[400px] lg:shrink-0 lg:border-l lg:border-border" : ""}`}>
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
          <div className="flex min-w-0 items-center gap-2">
            <button aria-label="Abrir menu" onClick={() => setSide(true)} className={`${iconBtn} md:hidden`}><PanelLeft size={16} strokeWidth={1.5} /></button>
            <span className="hidden text-xs text-subtle sm:inline">SikkCode /</span><span className="flex h-12 min-w-0 items-center gap-2 border-b-2 border-primary px-2 text-xs text-foreground"><MessageSquare size={14} strokeWidth={1.5} /><span className="truncate">{chat?.title ?? (real ? "Na Real" : "Nova conversa")}</span></span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button aria-label="Abrir configurações" title="Configurações" onClick={() => openSettings("models")} className={iconBtn}><SettingsIcon size={16} strokeWidth={1.5} /></button>
            {!real && <button aria-label="Abrir editor" title="Editor de arquivos" onClick={() => setEditor(!editor)} className={iconBtn}><Code2 size={16} strokeWidth={1.5} /></button>}
            {artifacts.length > 0 && <button aria-label="Mostrar artefatos" title="Código e preview" onClick={() => setArt((a) => ({ ...a, open: !a.open }))} className={iconBtn}><PanelRight size={16} strokeWidth={1.5} /></button>}
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          {!started ? (
            <main className={`flex flex-1 flex-col items-center px-4 pb-4 ${!real && editor ? "justify-end" : "justify-center"}`}>
              <div className="mb-6 w-full max-w-3xl text-left">
                <h1 className="text-lg font-medium tracking-tight">{real ? "Na Real" : "Assistente"}</h1>
                <p className="mt-3 text-sm text-muted-foreground">{real ? "Menos enrolação. Uma resposta que dá para usar." : "Descreva o que quer criar. Converse, gere código e acompanhe o preview."}</p>
              </div>
              {real && <div className="mb-6 grid w-full max-w-3xl gap-2 sm:grid-cols-3">
                {[["Sair da procrastinação", "Como parar de procrastinar e começar hoje?"], ["Aprender programação", "Como aprender programação sem colecionar cursos?"], ["Tirar uma ideia do papel", "Como tirar minha ideia de app do papel sem complicar tudo?"]] .map(([label, question]) => <button key={label} onClick={() => { setInput(question ?? ""); taRef.current?.focus(); }} className="rounded-md border border-border bg-panel px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:text-foreground">{label}</button>)}
              </div>}
              {prompt}
              {real && <p className="mt-3 max-w-xl text-center text-xs leading-5 text-subtle">Humor original, analogias simples e passos práticos. Sem vínculo com o canal Bem fácil, na real.</p>}
              {models.length === 0 && (
                <button onClick={() => openSettings("market")} className="mt-6 inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground">
                  <Boxes size={14} strokeWidth={1.5} />Silk Gateway · modelo padrão
                </button>
              )}
            </main>
          ) : (
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                <div className="mx-auto flex max-w-3xl flex-col gap-8 py-8">
                  {msgs.map((m, i) => (
                    <div key={i} className="flex gap-3 sm:gap-4 fade-in">
                      {m.role === "user" ? <UserAvatar src={profile.userImage} name={profile.userName} /> : <AiAvatar src={profile.aiImage} />}
                      <div className="min-w-0 flex-1 pt-0.5">
                        <div className="mb-1 text-xs text-subtle">{m.role === "user" ? profile.userName : real ? "Na Real" : "SikkCode"}</div>
                        {m.images && <div className="mb-2 flex flex-wrap gap-2">{m.images.map((im, j) => <img key={j} src={im.url} alt={im.name} className="max-h-72 max-w-full rounded-md border border-border object-contain" />)}</div>}
                        {m.role === "assistant" && m.images?.map((im, j) => <Button key={j} variant="ghost" size="sm" asChild><a href={im.url} download={im.name} target="_blank" rel="noopener noreferrer"><Download />Baixar imagem</a></Button>)}
                        {m.media?.length ? <MediaCards items={m.media} /> : null}
                        {busy && i === msgs.length - 1 && m.role === "assistant" ? <Activity active={step} site={kind === "site"} image={kind === "image"} /> : null}
                        {m.content || m.reasoning ? <Rich text={m.content} reasoning={m.reasoning} onOpen={(code) => { setEditor(false); setArt({ open: true, i: Math.max(0, artifacts.findIndex((a) => a.code === code)) }); }} onAnswer={(_q, answer) => { setInput((old) => (old.trim() ? `${old}\n${answer}` : answer)); taRef.current?.focus(); }} />
                          : !m.images?.length && !m.media?.length && <span className="font-mono text-xs text-subtle">{phase || "gerando resposta…"}</span>}
                      </div>
                    </div>
                  ))}
                  <div ref={end} />
                </div>
              </div>
              <div className="flex justify-center px-4 pb-4">{prompt}</div>
            </div>
          )}
          {art.open && artifacts.length > 0 && !editor && <Artifacts items={artifacts} active={art.i} setActive={(i) => setArt({ open: true, i })} onClose={() => setArt((a) => ({ ...a, open: false }))} />}
        </div>
      </div>
      <MemoryBrain open={brain} onOpenChange={setBrain} memories={memories} setMemories={setMemories} connectors={connectors} />
      <Settings open={settings.open} tab={settings.tab} setTab={(t) => setSettings({ open: true, tab: t })} onOpenChange={(o) => setSettings((s) => ({ ...s, open: o }))}
        models={availableModels} setModels={updateModels} onPick={setSel} profile={profile} setProfile={setProfile}
        preferences={preferences} setPreferences={setPreferences} connectors={connectors} setConnectors={setConnectors}
        chats={chats} setChats={setChats} memories={memories} setMemories={setMemories} onBrain={() => { setSettings((s) => ({ ...s, open: false })); setBrain(true); }} />
    </div>
  );
}
