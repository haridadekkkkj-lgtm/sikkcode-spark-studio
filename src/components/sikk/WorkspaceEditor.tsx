import { useState } from "react";
import { ChevronDown, ChevronRight, Code2, FileCode2, Folder, Search, X } from "lucide-react";
import type { CodeBlock, Preferences } from "@/lib/sikk";
import { Artifacts } from "./Artifacts";


type Node = { name: string; path: string; children: Node[]; index?: number };
function tree(items: CodeBlock[]) {
  const root: Node = { name: "", path: "", children: [] };
  items.forEach((item, index) => {
    let current = root;
    const parts = (item.file || `arquivo-${index + 1}.${item.lang}`).split("/").filter(Boolean);
    parts.forEach((name, depth) => {
      let child = current.children.find((node) => node.name === name);
      if (!child) { child = { name, path: parts.slice(0, depth + 1).join("/"), children: [] }; current.children.push(child); }
      if (depth === parts.length - 1) child.index = index;
      current = child;
    });
  });
  return root.children;
}

function Branch({ node, active, onPick, depth = 0 }: { node: Node; active: number; onPick: (index: number) => void; depth?: number }) {
  const [open, setOpen] = useState(true);
  const directory = node.children.length > 0;
  return <div><button onClick={() => directory ? setOpen(!open) : node.index !== undefined && onPick(node.index)} aria-expanded={directory ? open : undefined} className={`workspace-file flex w-full items-center gap-1.5 pr-2 text-left text-xs ${node.index === active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent"}`} style={{ paddingLeft: 12 + depth * 12 }}>
    {directory ? <>{open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}<Folder size={14} className="text-primary" /></> : <FileCode2 size={14} className="ml-3 shrink-0" />}<span className="truncate">{node.name}</span>
  </button>{directory && open && node.children.map((child) => <Branch key={child.path} node={child} active={active} onPick={onPick} depth={depth + 1} />)}</div>;
}

export function WorkspaceEditor({ items, active, onPick, onClose, preferences }: { items: CodeBlock[]; active: number; onPick: (index: number) => void; onClose: () => void; preferences: Preferences }) {
  const [query, setQuery] = useState("");
  const visible = query ? items.map((item, index) => ({ item, index })).filter(({ item }) => item.file.toLowerCase().includes(query.toLowerCase())) : [];
  return <section aria-label="Workspace de arquivos" className="forge-editor fixed inset-0 z-50 flex min-h-0 bg-deep lg:static lg:z-auto lg:min-w-0 lg:flex-1" style={{ "--code-font-size": `${preferences.codeFontSize ?? 12}px` } as React.CSSProperties}>
    <aside aria-label="Explorador de arquivos" className="hidden w-48 shrink-0 flex-col border-r border-border bg-panel xl:flex">
      <div className="flex h-12 items-center justify-between border-b border-border px-3 text-xs font-medium text-muted-foreground"><span>Arquivos do projeto</span><Code2 size={14} /></div>
      <label className="mx-3 my-3 flex items-center gap-2 rounded border border-border px-2"><Search size={13} className="text-subtle" /><input aria-label="Buscar arquivos" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar arquivo" className="h-8 min-w-0 w-full bg-transparent text-xs outline-hidden" /></label>
      <div className="min-h-0 overflow-y-auto">{query ? visible.map(({ item, index }) => <button key={index} onClick={() => onPick(index)} className="workspace-file flex w-full items-center gap-2 px-3 text-left text-xs text-muted-foreground hover:bg-accent"><FileCode2 size={14} /><span className="truncate">{item.file}</span></button>) : tree(items).map((node) => <Branch key={node.path} node={node} active={active} onPick={onPick} />)}</div>
      <p className="mt-auto border-t border-border p-3 text-xs leading-5 text-subtle">Arquivos gerados nesta conversa. Sem acesso ao servidor ainda.</p>
    </aside>
    {items.length ? <Artifacts items={items} active={active} setActive={onPick} onClose={onClose} embedded lineNumbers={preferences.lineNumbers ?? true} /> : <div className="flex min-w-0 flex-1 flex-col"><div className="flex h-12 items-center justify-between border-b border-border px-4 text-xs text-muted-foreground"><span>Editor</span><button aria-label="Fechar editor" onClick={onClose} className="grid h-8 w-8 place-items-center hover:bg-accent"><X size={14} /></button></div><div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><Code2 size={32} strokeWidth={1} className="text-subtle" /><h1 className="mt-5 text-base font-medium">Seu projeto começa aqui</h1><p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">Peça ao assistente para criar um site ou app. Os arquivos aparecerão no explorador e no editor.</p></div><div className="border-t border-border px-4 py-2 font-mono text-xs text-subtle">React · TypeScript · Tailwind CSS</div></div>}
  </section>;
}