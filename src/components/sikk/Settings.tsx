import { useState } from "react";
import { ArrowRight, Boxes, Check, KeyRound, LoaderCircle, Pencil, Plus, Search, Trash2, Upload, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PROVIDERS, fileToDataUrl, listModels, type Model, type Profile } from "@/lib/sikk";
import { AiAvatar, UserAvatar } from "./Avatar";

export type Tab = "models" | "market" | "profile";
const TABS = [
  { id: "models" as const, label: "Modelos", icon: KeyRound },
  { id: "market" as const, label: "Marketplace", icon: Boxes },
  { id: "profile" as const, label: "Perfil", icon: UserRound },
];
type Draft = { baseUrl: string; apiKey: string };

const inputCls = "mt-1.5 h-9 w-full rounded-lg border border-border bg-deep px-3 text-sm text-foreground outline-hidden transition-colors placeholder:text-subtle focus:border-white/20";
const btnCls = "inline-flex h-8 items-center justify-center gap-2 rounded-lg border border-border bg-panel-2 px-3 text-xs text-foreground transition-colors hover:bg-white/5 disabled:opacity-40";
const primaryCls = "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40";

function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block text-xs text-muted-foreground">{label}<input {...p} className={inputCls} /></label>;
}

export function Settings(p: {
  open: boolean; tab: Tab; setTab: (t: Tab) => void; onOpenChange: (o: boolean) => void;
  models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void;
  profile: Profile; setProfile: (p: Profile) => void;
}) {
  const [draft, setDraft] = useState<Draft>({ baseUrl: "", apiKey: "" });
  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="flex h-[min(640px,90dvh)] max-w-3xl gap-0 overflow-hidden rounded-2xl border-border bg-panel p-0 sm:rounded-2xl">
        <nav className="hidden w-48 shrink-0 flex-col gap-1 border-r border-border p-3 sm:flex">
          <DialogTitle className="px-2 pb-3 pt-1 text-sm font-medium">Configurações</DialogTitle>
          <DialogDescription className="sr-only">Modelos, marketplace e perfil</DialogDescription>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => p.setTab(t.id)}
              className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors ${p.tab === t.id ? "bg-panel-2 text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:text-foreground"}`}>
              <t.icon size={16} strokeWidth={1.5} />{t.label}
            </button>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex gap-1 overflow-x-auto border-b border-border p-2 pr-12 sm:hidden">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => p.setTab(t.id)} className={`h-8 shrink-0 rounded-md px-3 text-xs ${p.tab === t.id ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}>{t.label}</button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {p.tab === "models" && <ModelsTab {...p} draft={draft} setDraft={setDraft} />}
            {p.tab === "market" && <MarketTab setDraft={setDraft} setTab={p.setTab} />}
            {p.tab === "profile" && <ProfileTab {...p} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Header({ title, desc }: { title: string; desc: string }) {
  return <div className="mb-6"><h2 className="text-base font-medium text-foreground">{title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{desc}</p></div>;
}

function ModelsTab({ models, setModels, onPick, draft, setDraft }: {
  models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void;
  draft: Draft; setDraft: (draft: Draft) => void;
}) {
  const [found, setFound] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState("");
  const ok = draft.baseUrl.trim() && draft.apiKey.trim();

  async function search() {
    setLoading(true); setError(""); setFound([]);
    try { setFound(await listModels(draft.baseUrl.trim(), draft.apiKey.trim())); }
    catch (e) { setError(e instanceof Error ? e.message : "Não consegui buscar os modelos."); }
    finally { setLoading(false); }
  }

  function add(model: string) {
    const id = crypto.randomUUID();
    setModels([...models, { id, name: model, baseUrl: draft.baseUrl.trim(), apiKey: draft.apiKey.trim(), model }]);
    onPick(id); setEditing("");
  }

  return (
    <>
      <Header title="Modelos" desc="Busque os modelos da sua API e clique nos que quer usar. As chaves ficam só neste navegador." />
      {models.length > 0 && (
        <div className="mb-6 divide-y divide-border overflow-hidden rounded-xl border border-border">
          {models.map((m) => (
            <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:px-4">
              <div className="min-w-0">
                <div className="truncate text-sm text-foreground">{m.name}</div>
                <div className="mt-0.5 truncate font-mono text-xs text-subtle">{m.baseUrl.replace(/^https?:\/\//, "")}</div>
              </div>
              <div className="flex gap-1">
                <button aria-label={`Editar ${m.name}`} onClick={() => { setEditing(m.id); setDraft({ baseUrl: m.baseUrl, apiKey: m.apiKey }); setFound([]); setError(""); }} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Pencil size={16} strokeWidth={1.5} /></button>
                <button aria-label={`Remover ${m.name}`} onClick={() => setModels(models.filter((x) => x.id !== m.id))} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Trash2 size={16} strokeWidth={1.5} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="rounded-xl border border-border bg-panel-2/40 p-4">
        <div className="mb-4 text-sm text-foreground">{editing ? "Editar conexão" : "Nova conexão"}</div>
        <div className="grid gap-4">
          <Field label="Base URL da API" placeholder="https://api.deepseek.com/v1" value={draft.baseUrl} onChange={(e) => { setDraft({ ...draft, baseUrl: e.target.value }); setFound([]); setError(""); }} />
          <Field label="Chave de API" type="password" placeholder="sk-…" value={draft.apiKey} onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          {editing ? <button className={btnCls} onClick={() => { setEditing(""); setDraft({ baseUrl: "", apiKey: "" }); setFound([]); }}>Cancelar</button> : <span />}
          <button disabled={!ok || loading} className={primaryCls} onClick={search}>
            {loading ? <LoaderCircle size={16} strokeWidth={1.5} className="animate-spin" /> : <Search size={16} strokeWidth={1.5} />}{loading ? "Buscando" : "Buscar modelos"}
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm leading-6 text-destructive">{error}</p>}
        {found.length > 0 && (
          <div className="mt-4 border-t border-border pt-4">
            <div className="mb-2 text-xs text-muted-foreground">Clique para adicionar · {found.length} encontrados</div>
            <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-deep">
              {found.map((model) => {
                const added = models.some((m) => m.model === model && m.baseUrl.replace(/\/+$/, "") === draft.baseUrl.trim().replace(/\/+$/, ""));
                return (
                  <button key={model} disabled={added} onClick={() => add(model)} className="flex min-h-10 w-full items-center gap-3 px-3 py-2 text-left font-mono text-xs text-foreground transition-colors hover:bg-white/5 disabled:cursor-default disabled:text-subtle">
                    <span className="min-w-0 flex-1 break-all">{model}</span>{added ? <><Check size={14} strokeWidth={1.5} />Adicionado</> : <Plus size={14} strokeWidth={1.5} />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function MarketTab({ setDraft, setTab }: { setDraft: (draft: Draft) => void; setTab: (tab: Tab) => void }) {
  return (
    <>
      <Header title="Marketplace" desc="Escolha um provedor para preencher a URL. A lista de modelos sempre vem da sua própria API." />
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {PROVIDERS.map((provider) => (
          <div key={provider.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
            <div className="min-w-0"><div className="text-sm text-foreground">{provider.name}</div><div className="mt-0.5 truncate font-mono text-xs text-subtle">{provider.baseUrl.replace(/^https:\/\//, "")}</div></div>
            <button className={btnCls} onClick={() => { setDraft({ baseUrl: provider.baseUrl, apiKey: "" }); setTab("models"); }}>Configurar<ArrowRight size={14} strokeWidth={1.5} /></button>
          </div>
        ))}
      </div>
    </>
  );
}

function ImagePicker({ label, value, onChange, preview }: { label: string; value: string; onChange: (v: string) => void; preview: React.ReactNode }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <div className="flex items-center gap-4">
      {preview}
      <div className="min-w-0">
        <div className="text-sm text-foreground">{label}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className={`${btnCls} cursor-pointer`}><Upload size={14} strokeWidth={1.5} />{loading ? "Lendo…" : "Enviar imagem"}<input aria-label={`Imagem: ${label}`} type="file" accept="image/*" disabled={loading} className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
            setLoading(true); setError("");
            try { onChange(await fileToDataUrl(f, 256)); }
            catch (err) { setError(err instanceof Error ? err.message : "Não consegui abrir a imagem."); }
            finally { setLoading(false); }
          }} /></label>
          {value && <button className={btnCls} onClick={() => onChange("")}>Remover</button>}
        </div>
        {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
      </div>
    </div>
  );
}

function ProfileTab({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  return (
    <>
      <Header title="Perfil" desc="Como você aparece no chat e como o agente fala com você" />
      <div className="space-y-6">
        <ImagePicker label="Ícone da IA" value={profile.aiImage} onChange={(v) => setProfile({ ...profile, aiImage: v })} preview={<AiAvatar src={profile.aiImage} size={56} />} />
        <ImagePicker label="Seu ícone" value={profile.userImage} onChange={(v) => setProfile({ ...profile, userImage: v })} preview={<UserAvatar src={profile.userImage} name={profile.userName} size={56} />} />
        <div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
          <Field label="Seu nome" value={profile.userName} onChange={(e) => setProfile({ ...profile, userName: e.target.value })} />
          <Field label="Como a IA te chama" value={profile.aiCallsUser} onChange={(e) => setProfile({ ...profile, aiCallsUser: e.target.value })} />
        </div>
        <label className="block border-t border-border pt-6 text-xs text-muted-foreground">Instruções para a IA
          <textarea rows={6} value={profile.instructions ?? ""} onChange={(e) => setProfile({ ...profile, instructions: e.target.value })}
            placeholder="Responda em português, use TypeScript, explique pouco e mostre o código"
            className="mt-1.5 w-full resize-y rounded-lg border border-border bg-deep px-3 py-2 text-sm leading-6 text-foreground outline-hidden transition-colors placeholder:text-subtle focus:border-white/20" />
          <span className="mt-1.5 block text-subtle">Enviadas em toda conversa, junto com o modo escolhido</span>
        </label>
      </div>
    </>
  );
}
