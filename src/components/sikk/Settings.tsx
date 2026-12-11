import { useRef, useState } from "react";
import { Boxes, Download, KeyRound, Pencil, Plus, Trash2, Upload, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PRESETS, fileToDataUrl, type Model, type Profile } from "@/lib/sikk";
import { AiAvatar, UserAvatar } from "./Avatar";

export type Tab = "models" | "market" | "profile";
const TABS = [
  { id: "models" as const, label: "Modelos", icon: KeyRound },
  { id: "market" as const, label: "Marketplace", icon: Boxes },
  { id: "profile" as const, label: "Perfil", icon: UserRound },
];

const inputCls = "mt-1.5 h-9 w-full rounded-lg border border-border bg-deep px-3 text-sm text-foreground outline-hidden transition-colors placeholder:text-subtle focus:border-white/20";
const btnCls = "inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-panel-2 px-3 text-xs text-foreground transition-colors hover:bg-white/5 disabled:opacity-40";
const primaryCls = "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40";

function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block text-xs text-muted-foreground">{label}<input {...p} className={inputCls} /></label>;
}

export function Settings(p: {
  open: boolean; tab: Tab; setTab: (t: Tab) => void; onOpenChange: (o: boolean) => void;
  models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void;
  profile: Profile; setProfile: (p: Profile) => void;
}) {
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
          <div className="flex gap-1 border-b border-border p-2 pr-12 sm:hidden">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => p.setTab(t.id)} className={`h-8 rounded-md px-3 text-xs ${p.tab === t.id ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}>{t.label}</button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-6">
            {p.tab === "models" && <ModelsTab {...p} />}
            {p.tab === "market" && <MarketTab {...p} />}
            {p.tab === "profile" && <ProfileTab {...p} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Header({ title, desc }: { title: string; desc: string }) {
  return <div className="mb-6"><h2 className="text-base font-medium text-foreground">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{desc}</p></div>;
}

function ModelsTab({ models, setModels, onPick }: { models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void }) {
  const blank: Model = { id: "", name: "", baseUrl: "", apiKey: "", model: "" };
  const [f, setF] = useState<Model>(blank);
  const ok = f.name && f.baseUrl && f.apiKey;
  return (
    <>
      <Header title="Modelos" desc="Informe a Base URL e a chave. O modelo da API é detectado sozinho. As chaves ficam só neste navegador" />
      {models.length > 0 && (
        <div className="mb-6 divide-y divide-border overflow-hidden rounded-xl border border-border">
          {models.map((m) => (
            <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${m.apiKey ? "bg-online" : "bg-subtle"}`} />
                  <span className="truncate">{m.name}</span>
                </div>
                <div className="mt-0.5 truncate font-mono text-xs text-subtle">{m.model ? `${m.model} · ` : ""}{m.baseUrl.replace(/^https?:\/\//, "")}{m.apiKey ? "" : " · sem chave"}</div>
              </div>
              <div className="flex gap-1">
                <button aria-label={`Editar ${m.name}`} onClick={() => setF(m)} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Pencil size={16} strokeWidth={1.5} /></button>
                <button aria-label={`Remover ${m.name}`} onClick={() => setModels(models.filter((x) => x.id !== m.id))} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Trash2 size={16} strokeWidth={1.5} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="rounded-xl border border-border bg-panel-2/40 p-4">
        <div className="mb-4 text-sm text-foreground">{f.id ? "Editar modelo" : "Novo modelo"}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Nome" placeholder="DeepSeek Chat" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="sm:col-span-2"><Field label="Base URL da API" placeholder="https://api.deepseek.com/v1" value={f.baseUrl} onChange={(e) => setF({ ...f, baseUrl: e.target.value })} /></div>
          <div className="sm:col-span-2"><Field label="Chave de API" type="password" placeholder="sk-…" value={f.apiKey} onChange={(e) => setF({ ...f, apiKey: e.target.value })} /></div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {f.id && <button className={btnCls} onClick={() => setF(blank)}>Cancelar</button>}
          <button disabled={!ok} className={primaryCls} onClick={() => {
            const m = { ...f, model: f.baseUrl === models.find((x) => x.id === f.id)?.baseUrl ? f.model : "", id: f.id || crypto.randomUUID() };
            setModels(f.id ? models.map((x) => (x.id === f.id ? m : x)) : [...models, m]); onPick(m.id); setF(blank);
          }}>{f.id ? "Salvar" : <><Plus size={16} strokeWidth={1.5} />Adicionar</>}</button>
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

function MarketTab({ models, setModels, onPick, setTab }: { models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void; setTab: (t: Tab) => void }) {
  return (
    <>
      <Header title="Marketplace" desc="Predefinições com URL e ID já preenchidos. Depois de baixar, adicione sua chave" />
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {PRESETS.map((pr) => {
          const has = models.some((m) => m.baseUrl === pr.baseUrl && m.model === pr.model);
          return (
            <div key={pr.model} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm text-foreground">{pr.name} <span className="text-subtle">· {pr.vendor}</span></div>
                <div className="mt-0.5 truncate font-mono text-xs text-subtle">{pr.model}</div>
              </div>
              <button disabled={has} className={btnCls} onClick={() => {
                const id = crypto.randomUUID();
                setModels([...models, { id, name: pr.name, baseUrl: pr.baseUrl, model: pr.model, apiKey: "" }]); onPick(id); setTab("models");
              }}><Download size={14} strokeWidth={1.5} />{has ? "Instalado" : "Baixar"}</button>
            </div>
          );
        })}
      </div>
    </>
  );
}

function ImagePicker({ label, value, onChange, preview }: { label: string; value: string; onChange: (v: string) => void; preview: React.ReactNode }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-4">
      {preview}
      <div className="min-w-0">
        <div className="text-sm text-foreground">{label}</div>
        <div className="mt-2 flex gap-2">
          <button className={btnCls} onClick={() => ref.current?.click()}><Upload size={14} strokeWidth={1.5} />Enviar imagem</button>
          {value && <button className={btnCls} onClick={() => onChange("")}>Remover</button>}
        </div>
        <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
          const f = e.target.files?.[0]; if (f) onChange(await fileToDataUrl(f, 256)); e.target.value = "";
        }} />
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
