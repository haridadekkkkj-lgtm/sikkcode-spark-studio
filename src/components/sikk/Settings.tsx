import { useEffect, useState } from "react";
import { ArrowRight, Archive, Brain, Shield, SlidersHorizontal, Keyboard, Boxes, Check, Globe2, Image, KeyRound, LoaderCircle, Music2, Network, Palette, Pencil, Play, Plus, Plug, Search, Trash2, Upload, UserRound, Video } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DEFAULT_PREFERENCES, PROVIDERS, fileToDataUrl, listModels, type Chat, type MemoryEntry, type Model, type Preferences, type Profile } from "@/lib/sikk";
import { type ConnectorId, type Connectors } from "@/lib/connectors";
import { createBackup, parseBackup } from "@/lib/backup";
import { AiAvatar, UserAvatar } from "./Avatar";

export type Tab = "models" | "market" | "connectors" | "appearance" | "profile" | "behavior" | "tools" | "memory" | "shortcuts" | "backup" | "security" | "routing" | "agents" | "usage" | "economy" | "commands" | "hooks" | "github" | "servers" | "phone" | "editor" | "version" | "notifications" | "environment";
const TABS = [
  { id: "models" as const, label: "Modelos", icon: KeyRound, group: "IA e modelos" },
  { id: "market" as const, label: "Provedores", icon: Boxes, group: "IA e modelos" },
  { id: "connectors" as const, label: "Canais e conectores", icon: Plug, group: "Conexões" },
  { id: "appearance" as const, label: "Aparência", icon: Palette, group: "Interface" },
  { id: "profile" as const, label: "Conta", icon: UserRound, group: "Conta e sistema" },
  { id: "behavior" as const, label: "Comportamento", icon: SlidersHorizontal, group: "Agente" },
  { id: "tools" as const, label: "Ferramentas", icon: Shield, group: "Agente" },
  { id: "memory" as const, label: "Memória", icon: Brain, group: "Agente" },
  { id: "shortcuts" as const, label: "Atalhos", icon: Keyboard, group: "Interface" },
  { id: "security" as const, label: "Segurança", icon: Shield, group: "Conta e sistema" },
  { id: "backup" as const, label: "Dados e backup", icon: Archive, group: "Conta e sistema" },
];
const EXTRA_TABS = [
  { id: "routing" as const, label: "Roteamento", icon: Network, group: "IA e modelos" },
  { id: "agents" as const, label: "Agentes", icon: Brain, group: "IA e modelos" },
  { id: "usage" as const, label: "Análises", icon: SlidersHorizontal, group: "IA e modelos" },
  { id: "economy" as const, label: "Economia", icon: SlidersHorizontal, group: "IA e modelos" },
  { id: "commands" as const, label: "Comandos", icon: Keyboard, group: "Agente" },
  { id: "hooks" as const, label: "Hooks", icon: Plug, group: "Agente" },
  { id: "github" as const, label: "GitHub", icon: Network, group: "Conexões" },
  { id: "servers" as const, label: "Servidores", icon: Network, group: "Conexões" },
  { id: "phone" as const, label: "Celular", icon: Globe2, group: "Conexões" },
  { id: "editor" as const, label: "Editor e terminal", icon: Pencil, group: "Interface" },
  { id: "version" as const, label: "Versão e atualização", icon: Archive, group: "Conta e sistema" },
  { id: "notifications" as const, label: "Notificações", icon: Globe2, group: "Conta e sistema" },
  { id: "environment" as const, label: "Ambiente", icon: Network, group: "Conta e sistema" },
];
const ALL_TABS = [...TABS, ...EXTRA_TABS];
const GROUPS = ["IA e modelos", "Agente", "Conexões", "Interface", "Conta e sistema"];
type Draft = { baseUrl: string; apiKey: string };

const inputCls = "mt-1.5 h-9 w-full rounded-md border border-border bg-deep px-3 text-sm text-foreground outline-hidden transition-colors placeholder:text-subtle focus:border-white/20";
const btnCls = "inline-flex h-8 items-center justify-center gap-2 rounded-md border border-border bg-panel-2 px-3 text-xs text-foreground transition-colors hover:bg-white/5 disabled:opacity-40";
const primaryCls = "inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40";

function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block text-xs text-muted-foreground">{label}<input {...p} className={inputCls} /></label>;
}

export function Settings(p: {
  open: boolean; tab: Tab; setTab: (t: Tab) => void; onOpenChange: (o: boolean) => void;
  models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void;
  profile: Profile; setProfile: (p: Profile) => void;
  preferences: Preferences; setPreferences: (value: Preferences) => void;
  connectors: Connectors; setConnectors: (value: Connectors) => void;
  chats: Chat[]; setChats: (value: Chat[]) => void; memories: MemoryEntry[]; setMemories: (value: MemoryEntry[]) => void; onBrain: () => void;
}) {
  const [draft, setDraft] = useState<Draft>({ baseUrl: "", apiKey: "" });
  const [query, setQuery] = useState("");
  const tabs = ALL_TABS.filter((t) => `${t.label} ${t.group}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return (
    <Dialog open={p.open} onOpenChange={p.onOpenChange}>
      <DialogContent className="sikk-settings flex h-[min(960px,94dvh)] w-[calc(100vw-24px)] max-w-5xl gap-0 overflow-hidden rounded-md border-border bg-panel p-0 sm:rounded-md">
        <nav className="hidden w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border p-3 sm:flex">
          <DialogTitle className="px-2 pb-3 pt-1 text-sm font-medium">Configurações</DialogTitle>
          <DialogDescription className="sr-only">IA e modelos, Agente, Conexões, Interface, Conta e sistema</DialogDescription>
          <input aria-label="Buscar configurações" placeholder="Buscar configurações" value={query} onChange={(e) => setQuery(e.target.value)} className={`${inputCls} mb-3`} />
          {GROUPS.map((group) => <div key={group}>{tabs.some((t) => t.group === group) && <div className="mb-1 mt-3 px-2 text-xs text-subtle">{group}</div>}{tabs.filter((t) => t.group === group).map((t) => <button key={t.id} aria-pressed={p.tab === t.id} onClick={() => p.setTab(t.id)} className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm ${p.tab === t.id ? "bg-panel-2 text-foreground" : "text-muted-foreground hover:text-foreground"}`}><t.icon size={16} strokeWidth={1.5} />{t.label}</button>)}</div>)}
          {!tabs.length && <p className="px-2 text-xs text-subtle">Nenhuma configuração encontrada.</p>}
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">
          <DialogTitle className="sr-only">Configurações do SikkCode</DialogTitle>
          <div className="border-b border-border p-2 pr-12 sm:hidden"><input aria-label="Buscar configurações" placeholder="Buscar configurações" value={query} onChange={(e) => setQuery(e.target.value)} className={inputCls} /><div className="mt-2 flex gap-1 overflow-x-auto">
            {tabs.map((t) => <button key={t.id} onClick={() => p.setTab(t.id)} aria-pressed={p.tab === t.id} className={`h-8 shrink-0 rounded-md px-3 text-xs ${p.tab === t.id ? "bg-primary/15 text-primary" : "text-muted-foreground"}`}>{t.label}</button>)}
          </div></div>
          <div className="hidden h-12 shrink-0 items-center border-b border-border px-6 pr-12 text-sm font-medium sm:flex">{ALL_TABS.find((item) => item.id === p.tab)?.label}</div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {EXTRA_TABS.some((item) => item.id === p.tab) && <SystemTab tab={p.tab} preferences={p.preferences} setPreferences={p.setPreferences} models={p.models} chats={p.chats} setTab={p.setTab} />}
            {p.tab === "models" && <ModelsTab {...p} draft={draft} setDraft={setDraft} />}
            {p.tab === "market" && <MarketTab setDraft={setDraft} setTab={p.setTab} onStarter={() => { p.onPick("silk-default"); p.setTab("models"); }} />}
            {p.tab === "connectors" && <ConnectorsTab connectors={p.connectors} setConnectors={p.setConnectors} />}
            {p.tab === "appearance" && <AppearanceTab preferences={p.preferences} setPreferences={p.setPreferences} />}
            {p.tab === "behavior" && <><Header title="Instruções do agente" desc="Estas regras são enviadas em todas as conversas. Personalização não remove proteções do modelo." /><label className="block text-xs text-muted-foreground">Instruções para a IA<textarea aria-label="Instruções para a IA" rows={10} value={p.profile.instructions ?? ""} onChange={(e) => p.setProfile({ ...p.profile, instructions: e.target.value })} className={`${inputCls} h-auto py-3`} /></label><p className="mt-4 text-xs leading-5 text-subtle">Build escreve código quando solicitado. Plan só pergunta e planeja. Na Real mantém conversas próprias e humor original.</p></>}
            {p.tab === "tools" && <><Header title="Ferramentas" desc="Controle as funções que o agente realmente possui neste app." /><div className="space-y-3"><Toggle label="Pesquisar na web" description="Ler links públicos e pesquisar informações atuais." checked={p.preferences.webSearch} onChange={(webSearch) => p.setPreferences({ ...p.preferences, webSearch })} /><Toggle label="Perguntas interativas" description="Pedir decisões em cartões clicáveis." checked={p.preferences.questions} onChange={(questions) => p.setPreferences({ ...p.preferences, questions })} /><p className="text-xs leading-5 text-subtle">Anexos são lidos no navegador. O preview usa uma área isolada. O terminal executa JavaScript isolado e lê os arquivos da conversa. Não é Bash: npm, Git remoto, equipes autônomas, MCP e rotinas contínuas não estão disponíveis sem outro ambiente de execução.</p></div></>}
            {p.tab === "memory" && <MemorySettings memories={p.memories} setMemories={p.setMemories} onBrain={p.onBrain} />}
            {p.tab === "shortcuts" && <><Header title="Atalhos" desc="Comandos disponíveis no SikkCode." /><dl className="divide-y divide-border">{[["Ctrl / ⌘ + K", "Nova conversa"], ["Ctrl / ⌘ + ,", "Configurações"], ["Enter", "Enviar mensagem"], ["Shift + Enter", "Nova linha"]].map(([key, label]) => <div key={key} className="flex justify-between gap-4 py-4 text-sm"><dt>{label}</dt><dd className="font-mono text-xs text-muted-foreground">{key}</dd></div>)}</dl></>}
            {p.tab === "security" && <><Header title="Segurança" desc="Onde os dados ficam e o que pode ser compartilhado." /><div className="space-y-4 text-sm leading-6 text-muted-foreground"><p>Silk Gateway: a chave e a URL do dono ficam somente no servidor. Não são exibidas aos visitantes.</p><p>Conexões próprias: as chaves ficam neste navegador. Não é um cofre criptografado; outras pessoas com acesso ao dispositivo podem acessá-las.</p><p>Conversas, memórias e instruções são enviadas ao modelo escolhido para responder. Backups locais podem conter conteúdo privado: guarde-os com cuidado.</p><p>O preview é isolado da página principal. O app não tem acesso administrativo ao seu computador.</p></div></>}
            {p.tab === "backup" && <BackupSettings {...p} />}
            {p.tab === "profile" && <><ProfileTab {...p} /><details className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground"><summary className="cursor-pointer">Referências do agente</summary><div className="mt-3 space-y-2 leading-5"><p>Diretrizes visuais adaptadas de <a href="https://github.com/heydamir/unslop" target="_blank" rel="noopener noreferrer" className="underline">unslop, de Damir Sokolovsky</a> (CC BY 4.0), e <a href="https://github.com/struqapp/struq-design" target="_blank" rel="noopener noreferrer" className="underline">Struq</a> (MIT). Aplicadas aos sites gerados; sem instalar ferramentas externas.</p><p>Toolkit: apenas orientações textuais de planejamento e revisão. Os módulos anunciados não estavam no repositório; nenhum binário foi executado.</p><p>Arthur Morgan: tom técnico adaptado, sem remover proteções. Na Real: humor original inspirado em explicações diretas, sem vínculo com o canal e sem alegar análise de todos os vídeos.</p></div></details></>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Header({ title, desc }: { title: string; desc: string }) {
  return <div className="mb-6"><h2 className="text-base font-medium text-foreground">{title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{desc}</p></div>;
}

function SystemTab({ tab, preferences, setPreferences, models, chats, setTab }: { tab: Tab; preferences: Preferences; setPreferences: (value: Preferences) => void; models: Model[]; chats: Chat[]; setTab: (tab: Tab) => void }) {
  if (tab === "editor") return <><Header title="Editor e terminal" desc="Preferências aplicadas aos arquivos gerados no workspace." /><div className="space-y-4"><label className="block text-xs text-muted-foreground">Tamanho da fonte do código<select aria-label="Tamanho da fonte do código" value={preferences.codeFontSize ?? 12} onChange={(e) => setPreferences({ ...preferences, codeFontSize: Number(e.target.value) })} className={inputCls}>{[10, 12, 14, 16, 18, 20].map((size) => <option key={size} value={size}>{size} px</option>)}</select></label><Toggle label="Números de linha" description="Mostrar a numeração ao lado do código." checked={preferences.lineNumbers ?? true} onChange={(lineNumbers) => setPreferences({ ...preferences, lineNumbers })} /><details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm">Avançado</summary><p className="mt-3 text-xs leading-6 text-muted-foreground">Fonte Geist Mono. Realce de sintaxe e abas de arquivos ativos. Preview isolado com React, TypeScript, Tailwind e Lucide.</p></details><section className="border-t border-border pt-4"><h3 className="text-sm font-medium">Terminal sem servidor</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Abra Terminal no menu do workspace. Execute js 2 + 2 ou run script.js; use ls e cat para ler arquivos. A execução é real, isolada, sem rede ou acesso às chaves, e para após 3 segundos. JavaScript puro não precisa de servidor. React e TypeScript usam Preview, não run.</p></section></div></>;
  if (tab === "routing") return <><Header title="Roteamento" desc="O modelo é sempre escolhido por você, sem troca automática." /><p className="text-sm leading-6 text-muted-foreground">Silk Gateway é o único padrão de fábrica. Use o seletor da conversa para escolher uma conexão própria. O modelo de imagem é definido separadamente em Modelos.</p><button className={`${btnCls} mt-4`} onClick={() => setTab("models")}>Abrir modelos</button></>;
  if (tab === "agents") return <><Header title="Agentes" desc="Áreas e modos disponíveis no SikkCode." /><dl className="divide-y divide-border">{[["Workspace", "Criação de sites e apps com código e preview."], ["Plan", "Planejamento e perguntas, sem gerar código."], ["Imagem", "Geração com o modelo de imagem escolhido por você."], ["Na Real", "Conversas separadas com tom direto e humor original."]].map(([name, desc]) => <div key={name} className="py-3"><dt className="text-sm font-medium">{name}</dt><dd className="mt-1 text-xs leading-5 text-muted-foreground">{desc}</dd></div>)}</dl><p className="mt-4 text-xs leading-5 text-subtle">O assistente gera arquivos, que você pode editar e executar como JavaScript isolado. Equipes autônomas e tarefas contínuas precisam de outro ambiente; nenhum serviço pago está conectado.</p></>;
  if (tab === "usage") return <><Header title="Análises" desc="Dados desta instalação, sem estimativas de gastos inventadas." /><dl className="divide-y divide-border">{[["Conversas", chats.length], ["Mensagens", chats.reduce((count, chat) => count + chat.msgs.length, 0)], ["Modelos disponíveis", models.length]].map(([label, value]) => <div key={label} className="flex justify-between py-4 text-sm"><dt>{label}</dt><dd className="font-mono">{value}</dd></div>)}</dl><p className="mt-4 text-xs leading-6 text-subtle">O app não registra tokens nem custos de cada provedor. Confira o consumo no serviço que fornece o modelo.</p></>;
  if (tab === "economy") return <><Header title="Economia" desc="Controle as consultas extras sem trocar seu modelo." /><div className="space-y-4"><Toggle label="Pesquisar na web" description="Desative para evitar pesquisas extras quando não precisar de referências atuais." checked={preferences.webSearch} onChange={(webSearch) => setPreferences({ ...preferences, webSearch })} /><p className="text-sm leading-6 text-muted-foreground">Não há teto de gastos configurado. O consumo do Silk usa a chave do dono; a execução em servidor próprio ainda não está disponível.</p><details className="border-t border-border pt-4"><summary className="cursor-pointer text-sm">Avançado</summary><p className="mt-3 text-xs leading-5 text-subtle">O histórico da conversa e as memórias são enviados ao modelo escolhido. Não há roteamento para um modelo mais barato.</p></details></div></>;
  if (tab === "commands") return <><Header title="Comandos" desc="Ações disponíveis na interface." /><p className="text-sm leading-6 text-muted-foreground">Nova conversa, enviar, parar geração, abrir editor, visualizar e baixar arquivo. Use o seletor Build / Plan / Imagem / Custom para mudar o modo.</p><p className="mt-4 text-xs leading-5 text-subtle">Terminal: help, ls, cat "arquivo", run "arquivo.js", js expressão e clear. Use Novo arquivo para criar e Editar arquivo para salvar alterações. Comandos de shell, / e menções @ não estão disponíveis.</p><button className={`${btnCls} mt-4`} onClick={() => setTab("shortcuts")}>Ver atalhos</button></>;
  const info: Partial<Record<Tab, [string, string, string]>> = {
    hooks: ["Hooks", "Automação ainda não conectada", "Hooks e agendamentos precisam do servidor de execução. Você ainda não tem esse servidor; não há rotinas rodando em segundo plano."],
    github: ["GitHub", "Versionamento remoto ainda não conectado", "O app preserva as versões dos arquivos na conversa, mas isso não é Git. Clonar, fazer commit e enviar ao GitHub ainda precisam de uma conexão e de um ambiente de execução autorizados."],
    servers: ["Servidores", "Execução sem serviço pago", "JavaScript é executado no navegador, sem servidor próprio. Nenhum serviço pago foi contratado. Shell, npm, Git remoto e agentes contínuos continuam indisponíveis; o terminal não simula essas funções."],
    phone: ["Celular", "Acesso pelo navegador", "O workspace se adapta ao celular. Abra o menu para acessar conversas e configurações; o botão Editor alterna para os arquivos sem espremer os painéis. Não há pareamento com um servidor ou acesso remoto ao dispositivo."],
    version: ["Versão e atualização", "SikkCode v1", "Esta é uma aplicação web. Uma nova versão fica disponível quando o responsável publica as alterações. Não há instalador desktop nem atualizador local."],
    notifications: ["Notificações", "Avisos na conversa", "Progresso, falhas de envio e leitura de anexos aparecem no app. Notificações fora do navegador, e-mails e alertas de execução remota ainda não estão disponíveis."],
    environment: ["Ambiente", "Web · React · TypeScript · Tailwind", "Arquivos e preview são processados no navegador. Silk usa uma conexão privada no servidor do app. O terminal JavaScript usa um ambiente isolado sem rede. O SikkCode não inspeciona programas instalados no dispositivo nem executa shell."],
  };
  const item = info[tab];
  return item ? <><Header title={item[0]} desc={item[1]} /><p className="text-sm leading-7 text-muted-foreground">{item[2]}</p></> : null;
}

function ModelsTab({ models, setModels, onPick, draft, setDraft, preferences, setPreferences }: {
  models: Model[]; setModels: (m: Model[]) => void; onPick: (id: string) => void;
  draft: Draft; setDraft: (draft: Draft) => void; preferences: Preferences; setPreferences: (value: Preferences) => void;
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
      <section className="mb-6 rounded-md border border-border p-4"><h2 className="text-sm font-medium">Silk Gateway</h2><p className="mt-2 text-xs leading-5 text-muted-foreground">Modelo padrão do app. Pronto para conversar sem configurar uma chave. URL e chave do dono ficam somente no servidor. Você pode adicionar suas próprias conexões abaixo.</p></section>
      <Header title="Modelos" desc="Busque os modelos da sua API e clique nos que quer usar. As chaves ficam só neste navegador." />
      {models.length > 0 && <div className="mb-6 divide-y divide-border overflow-hidden rounded-md border border-border">
        {models.map((m) => (
          <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:px-4">
            <div className="min-w-0"><div className="truncate text-sm text-foreground">{m.name}</div><div className="mt-0.5 truncate font-mono text-xs text-subtle">{m.baseUrl.replace(/^https?:\/\//, "")}</div></div>
            <div className="flex flex-wrap justify-end gap-1">
              {m.transport === "starter" ? <span className="flex h-8 items-center rounded-md border border-border px-2 text-xs text-muted-foreground">Padrão</span> : <>
                <button onClick={() => setPreferences({ ...preferences, imageModelId: m.id })} className={`h-8 rounded-md px-2 text-xs ${preferences.imageModelId === m.id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"}`}><Image className="mr-1 inline" size={13} strokeWidth={1.5} />{preferences.imageModelId === m.id ? "Modelo de imagem" : "Usar para imagens"}</button>
                <button aria-label={`Editar ${m.name}`} onClick={() => { setEditing(m.id); setDraft({ baseUrl: m.baseUrl, apiKey: m.apiKey }); setFound([]); setError(""); }} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Pencil size={16} strokeWidth={1.5} /></button>
                <button aria-label={`Remover ${m.name}`} onClick={() => { setModels(models.filter((x) => x.id !== m.id)); if (preferences.imageModelId === m.id) setPreferences({ ...preferences, imageModelId: "" }); }} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground"><Trash2 size={16} strokeWidth={1.5} /></button>
              </>}
            </div>
          </div>
        ))}
      </div>}
      <div className="rounded-md border border-border bg-panel-2/40 p-4">
        <div className="mb-4 text-sm text-foreground">{editing ? "Editar conexão" : "Nova conexão"}</div>
        <div className="grid gap-4">
          <Field label="Base URL da API" placeholder="https://api.deepseek.com/v1" value={draft.baseUrl} onChange={(e) => { setDraft({ ...draft, baseUrl: e.target.value }); setFound([]); setError(""); }} />
          <Field label="Chave de API" type="password" placeholder="sk-…" value={draft.apiKey} onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })} />
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          {editing ? <button className={btnCls} onClick={() => { setEditing(""); setDraft({ baseUrl: "", apiKey: "" }); setFound([]); }}>Cancelar</button> : <span />}
          <button disabled={!ok || loading} className={primaryCls} onClick={search}>{loading ? <LoaderCircle size={16} strokeWidth={1.5} className="animate-spin" /> : <Search size={16} strokeWidth={1.5} />}{loading ? "Buscando" : "Buscar modelos"}</button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm leading-6 text-destructive">{error}</p>}
        {found.length > 0 && <div className="mt-4 border-t border-border pt-4">
          <div className="mb-2 text-xs text-muted-foreground">Clique para adicionar · {found.length} encontrados</div>
          <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-md border border-border bg-deep">
            {found.map((model) => {
              const added = models.some((m) => m.model === model && m.baseUrl.replace(/\/+$/, "") === draft.baseUrl.trim().replace(/\/+$/, ""));
              return <button key={model} disabled={added} onClick={() => add(model)} className="flex min-h-10 w-full items-center gap-3 px-3 py-2 text-left font-mono text-xs text-foreground transition-colors hover:bg-white/5 disabled:cursor-default disabled:text-subtle"><span className="min-w-0 flex-1 break-all">{model}</span>{added ? <><Check size={14} strokeWidth={1.5} />Adicionado</> : <Plus size={14} strokeWidth={1.5} />}</button>;
            })}
          </div>
        </div>}
      </div>
    </>
  );
}

function MarketTab({ setDraft, setTab, onStarter }: { setDraft: (draft: Draft) => void; setTab: (tab: Tab) => void; onStarter: () => void }) {
  return <><Header title="Provedores" desc="Use o Silk Gateway ou adicione um provedor com a sua própria chave." /><div className="divide-y divide-border overflow-hidden rounded-md border border-border">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 bg-panel-2/40 px-4 py-4"><div className="min-w-0"><div className="text-sm font-medium text-foreground">Silk Gateway</div><div className="mt-1 text-xs leading-5 text-muted-foreground">Modelo padrão do app, sem colar chave ou criar conta.</div></div><button className={primaryCls} onClick={onStarter}>Usar agora</button></div>
    {PROVIDERS.map((provider) => <div key={provider.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"><div className="min-w-0"><div className="text-sm text-foreground">{provider.name}</div><div className="mt-0.5 truncate font-mono text-xs text-subtle">{provider.baseUrl.replace(/^https:\/\//, "")}</div></div><button className={btnCls} onClick={() => { setDraft({ baseUrl: provider.baseUrl, apiKey: "" }); setTab("models"); }}>Configurar<ArrowRight size={14} strokeWidth={1.5} /></button></div>)}
  </div></>;
}

const CONNECTOR_INFO: { id: ConnectorId; name: string; icon: typeof Globe2; description: string; credential: string }[] = [
  { id: "youtube", name: "YouTube", icon: Play, description: "Vídeos com capa, título e link.", credential: "Chave da YouTube Data API (opcional)" },
  { id: "tiktok", name: "TikTok", icon: Video, description: "Vídeos com capa e link.", credential: "" },
  { id: "google", name: "Google Imagens", icon: Image, description: "Imagens reais para os sites gerados.", credential: "Chave da Custom Search API" },
  { id: "pinterest", name: "Pinterest", icon: Image, description: "Pins e referências visuais.", credential: "Token de acesso" },
  { id: "spotify", name: "Spotify", icon: Music2, description: "Músicas e podcasts com capa e link.", credential: "Token de acesso" },
];

function ConnectorsTab({ connectors, setConnectors }: { connectors: Connectors; setConnectors: (value: Connectors) => void }) {
  const [vpn, setVpn] = useState("");
  const [checkingVpn, setCheckingVpn] = useState(false);
  function update(id: ConnectorId, patch: Partial<Connectors[ConnectorId]>) { setConnectors({ ...connectors, [id]: { ...connectors[id], ...patch } }); }
  async function checkVpn() {
    setCheckingVpn(true); setVpn("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3500);
    try {
      const response = await fetch("http://127.0.0.1:54321/status", { signal: controller.signal });
      const value = await response.json() as { ok?: boolean };
      setVpn(response.ok && value.ok ? "Daemon local do SpikerCode detectado." : "O daemon local respondeu, mas não está disponível.");
    } catch {
      setVpn("Não encontrei o daemon neste computador. Ele faz parte do pacote desktop do SpikerCode.");
    } finally { window.clearTimeout(timeout); setCheckingVpn(false); }
  }
  return <><Header title="Conectores" desc="Buscas públicas podem funcionar sem conta. Disponibilidade e resultados dependem de cada serviço; chaves próprias são opcionais." /><div className="space-y-3">
    {CONNECTOR_INFO.map((item) => {
      const config = connectors[item.id];
      return <section key={item.id} className="rounded-md border border-border bg-panel-2/30 p-4">
        <div className="flex items-start gap-3"><item.icon size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><div className="text-sm font-medium text-foreground">{item.name}</div><p className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p></div><StatusButton label={`Ativar ${item.name}`} active={config.enabled} onClick={() => update(item.id, { enabled: !config.enabled })} /></div>
        {config.enabled && item.credential && <details className="group mt-3 border-t border-border pt-3"><summary className="cursor-pointer list-none text-xs text-subtle hover:text-muted-foreground">Usar chave própria (opcional, mais resultados)</summary><div className="mt-3 grid gap-3"><Field label={item.credential} type="password" value={config.key} onChange={(e) => update(item.id, { key: e.target.value })} placeholder="Deixe vazio para usar sem conta" />{item.id === "google" && <Field label="ID do mecanismo de pesquisa (CX)" value={config.cx} onChange={(e) => update(item.id, { cx: e.target.value })} placeholder="Ex: 012345…" />}</div></details>}
      </section>;
    })}
    <section className="rounded-md border border-border bg-panel-2/30 p-4">
      <div className="flex items-start gap-3"><Network size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" /><div className="min-w-0 flex-1"><div className="text-sm font-medium text-foreground">ProtonVPN no computador</div><p className="mt-1 text-xs leading-5 text-muted-foreground">Detecta o daemon local do SpikerCode desktop, sem alterar sua conexão.</p></div><button className={btnCls} disabled={checkingVpn} onClick={checkVpn}>{checkingVpn ? <LoaderCircle size={14} className="animate-spin" strokeWidth={1.5} /> : <Network size={14} strokeWidth={1.5} />}{checkingVpn ? "Verificando" : "Verificar"}</button></div>
      {vpn && <p role="status" className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">{vpn}</p>}
    </section>
  </div></>;
}

function StatusButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return <button type="button" aria-label={label} aria-pressed={active} onClick={onClick} className={`h-8 w-[74px] shrink-0 rounded-md border text-xs transition-colors ${active ? "border-online/30 bg-online/5 text-online" : "border-border bg-deep text-muted-foreground hover:text-foreground"}`}>{active ? "Ativo" : "Inativo"}</button>;
}

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <div className="flex items-start justify-between gap-4 rounded-md border border-border p-4"><span><span className="block text-sm text-foreground">{label}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{description}</span></span><StatusButton label={label} active={checked} onClick={() => onChange(!checked)} /></div>;
}

function ColorControl({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const valid = /^#[0-9a-f]{6}$/i.test(hex);
  return <section className="min-w-0 rounded-md border border-border p-4">
    <h3 className="text-sm text-foreground">{label}</h3>
    <div className="mt-3 flex items-center gap-3">
      <input aria-label={label} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-12 w-16 shrink-0 cursor-pointer rounded-md border border-border bg-panel p-1" />
      <label className="min-w-0 flex-1 text-xs text-muted-foreground">Hexadecimal<input aria-label={`${label} hexadecimal`} value={hex} maxLength={7} spellCheck={false} aria-invalid={!valid} onChange={(e) => { const next = e.target.value; setHex(next); if (/^#[0-9a-f]{6}$/i.test(next)) onChange(next.toLowerCase()); }} className={`${inputCls} font-mono`} placeholder="#f97316" /></label>
    </div>
    {!valid && <p className="mt-2 text-xs text-muted-foreground">Use # e seis caracteres, de 0 a 9 ou A a F.</p>}
  </section>;
}

function AppearanceTab({ preferences, setPreferences }: { preferences: Preferences; setPreferences: (value: Preferences) => void }) {
  return <><Header title="Aparência" desc="Cores da referência Forge. Suas alterações aparecem em todo o workspace." /><div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      {([["primary", "Cor primária"], ["secondary", "Cor secundária"]] as const).map(([id, label]) => <ColorControl key={id} label={label} value={preferences[id]} onChange={(value) => setPreferences({ ...preferences, [id]: value })} />)}
    </div>
    <section className="rounded-md border border-border p-4">
      <label htmlFor="appearance-radius" className="flex items-center justify-between gap-4 text-sm text-foreground">Arredondamento das bordas<span className="font-mono text-xs text-muted-foreground">{preferences.borderRadius ?? 6} px</span></label>
      <input id="appearance-radius" aria-label="Arredondamento das bordas" type="range" min={0} max={24} step={1} value={preferences.borderRadius ?? 6} onChange={(e) => setPreferences({ ...preferences, borderRadius: Number(e.target.value) })} className="mt-4 w-full accent-primary" />
      <div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>Retas</span><span>Arredondadas</span></div>
      <button className={`${btnCls} mt-4`} onClick={() => setPreferences({ ...preferences, borderRadius: DEFAULT_PREFERENCES.borderRadius ?? 6 })}>Restaurar arredondamento</button>
    </section>
    <label className="block text-xs text-muted-foreground">Idioma das respostas<select value={preferences.language} onChange={(e) => setPreferences({ ...preferences, language: e.target.value })} className={inputCls}><option>Português (Brasil)</option><option>English</option><option>Español</option><option>Français</option></select></label>
    <label className="block text-xs text-muted-foreground">Densidade do workspace<select aria-label="Densidade do workspace" value={preferences.density ?? "compact"} onChange={(e) => setPreferences({ ...preferences, density: e.target.value === "comfortable" ? "comfortable" : "compact" })} className={inputCls}><option value="compact">Compacta</option><option value="comfortable">Confortável</option></select></label>
    <Toggle label="Pesquisar na web" description="Lê links enviados e pesquisa quando o pedido precisa de informações atuais." checked={preferences.webSearch} onChange={(checked) => setPreferences({ ...preferences, webSearch: checked })} />
    <Toggle label="Perguntas interativas" description="Permite que o agente apresente opções clicáveis antes de uma escolha importante." checked={preferences.questions} onChange={(checked) => setPreferences({ ...preferences, questions: checked })} />
    <button className={btnCls} onClick={() => setPreferences({ ...preferences, primary: DEFAULT_PREFERENCES.primary, secondary: DEFAULT_PREFERENCES.secondary })}>Restaurar cores</button>
  </div></>;
}

function ImagePicker({ label, value, onChange, preview }: { label: string; value: string; onChange: (v: string) => void; preview: React.ReactNode }) {
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  return <div className="flex items-center gap-4">{preview}<div className="min-w-0"><div className="text-sm text-foreground">{label}</div><div className="mt-2 flex flex-wrap gap-2"><label className={`${btnCls} cursor-pointer`}><Upload size={14} strokeWidth={1.5} />{loading ? "Lendo…" : "Enviar imagem"}<input aria-label={`Imagem: ${label}`} type="file" accept="image/*" disabled={loading} className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setLoading(true); setError(""); try { onChange(await fileToDataUrl(f, 256)); } catch (err) { setError(err instanceof Error ? err.message : "Não consegui abrir a imagem."); } finally { setLoading(false); } }} /></label>{value && <button className={btnCls} onClick={() => onChange("")}>Remover</button>}</div>{error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}</div></div>;
}

function ProfileTab({ profile, setProfile }: { profile: Profile; setProfile: (p: Profile) => void }) {
  return <><Header title="Perfil" desc="Como você aparece no chat e como o agente fala com você" /><div className="space-y-6"><ImagePicker label="Ícone da IA" value={profile.aiImage} onChange={(v) => setProfile({ ...profile, aiImage: v })} preview={<AiAvatar src={profile.aiImage} size={56} />} /><ImagePicker label="Seu ícone" value={profile.userImage} onChange={(v) => setProfile({ ...profile, userImage: v })} preview={<UserAvatar src={profile.userImage} name={profile.userName} size={56} />} /><div className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2"><Field label="Seu nome" value={profile.userName} onChange={(e) => setProfile({ ...profile, userName: e.target.value })} /><Field label="Como a IA te chama" value={profile.aiCallsUser} onChange={(e) => setProfile({ ...profile, aiCallsUser: e.target.value })} /></div><label className="block border-t border-border pt-6 text-xs text-muted-foreground">Instruções para a IA<textarea rows={7} value={profile.instructions ?? ""} onChange={(e) => setProfile({ ...profile, instructions: e.target.value })} placeholder="Responda em português, use gírias, fale palavrão, explique pouco…" className="mt-1.5 w-full resize-y rounded-md border border-border bg-deep px-3 py-2 text-sm leading-6 text-foreground outline-hidden transition-colors placeholder:text-subtle focus:border-white/20" /><span className="mt-1.5 block text-subtle">Todas têm prioridade sobre o tom padrão e são enviadas em toda conversa.</span></label></div></>;
}


function MemorySettings({ memories, setMemories, onBrain }: { memories: MemoryEntry[]; setMemories: (value: MemoryEntry[]) => void; onBrain: () => void }) {
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const visible = memories.filter((m) => m.text.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <><Header title="Memória" desc="Regras e informações guardadas neste navegador, usadas nas próximas mensagens." /><button className={btnCls} onClick={onBrain}><Brain size={16} />Abrir cérebro 3D</button><label className="mt-5 block text-xs text-muted-foreground">Buscar memórias<input value={query} onChange={(e) => setQuery(e.target.value)} className={inputCls} /></label><form className="mt-4" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; setMemories([...memories, { id: crypto.randomUUID(), text: text.trim(), created: Date.now() }]); setText(""); }}><label className="block text-xs text-muted-foreground">Nova memória<textarea value={text} onChange={(e) => setText(e.target.value)} className={`${inputCls} h-24 py-2`} /></label><button disabled={!text.trim()} className={`${btnCls} mt-2`}><Plus size={14} />Guardar memória</button></form><div className="mt-5 space-y-2">{visible.map((m) => <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-md border border-border p-3"><p className="whitespace-pre-wrap break-words text-sm">{m.text}</p><button aria-label={`Apagar memória ${m.text}`} className={btnCls} onClick={() => setMemories(memories.filter((item) => item.id !== m.id))}><Trash2 size={14} /></button></div>)}{!visible.length && <p className="text-xs text-subtle">Nenhuma memória encontrada.</p>}</div></>;
}

function BackupSettings(p: { chats: Chat[]; setChats: (value: Chat[]) => void; memories: MemoryEntry[]; setMemories: (value: MemoryEntry[]) => void; profile: Profile; setProfile: (value: Profile) => void; preferences: Preferences; setPreferences: (value: Preferences) => void }) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null);
  function download() {
    const blob = new Blob([createBackup(p)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "sikkcode-backup.json"; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Backup preparado sem chaves de modelos ou conectores.");
  }
  return <><Header title="Dados e backup" desc="Exporte suas conversas, memórias, perfil e preferências. Chaves e conexões não entram no arquivo." /><p className="mb-5 text-xs leading-5 text-subtle">Os dados atuais ficam neste navegador, não são sincronizados entre dispositivos. O arquivo pode conter conversas privadas e imagens anexadas.</p><div className="flex flex-wrap gap-3"><button className={btnCls} onClick={download}><Archive size={14} />Exportar backup</button><label className={`${btnCls} cursor-pointer`}><Upload size={14} />Importar backup<input aria-label="Importar backup" type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; setPending(null); try { if (file.size > 10 * 1024 * 1024) throw new Error("O backup deve ter no máximo 10 MB."); setPending(parseBackup(await file.text())); setStatus(""); } catch (error) { setStatus(error instanceof Error ? error.message : "Não consegui ler o backup."); } }} /></label></div>{pending && <section className="mt-5 rounded-md border border-border p-4"><p className="text-sm">Restaurar {pending.chats.length} conversas e {pending.memories.length} memórias?</p><p className="mt-2 text-xs leading-5 text-muted-foreground">Substitui conversas, memórias, perfil e preferências atuais. Não altera suas conexões nem chaves.</p><div className="mt-4 flex gap-2"><button className={primaryCls} onClick={() => { p.setChats(pending.chats); p.setMemories(pending.memories); p.setProfile(pending.profile); p.setPreferences(pending.preferences); setPending(null); setStatus("Backup restaurado."); }}>Confirmar restauração</button><button className={btnCls} onClick={() => setPending(null)}>Cancelar</button></div></section>}{status && <p role="status" className="mt-4 text-sm text-muted-foreground">{status}</p>}</>;
}
