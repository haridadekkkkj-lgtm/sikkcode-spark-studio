import { useMemo, useState } from "react";
import { Code2, ExternalLink, Eye, FileCode2, RotateCw, X } from "lucide-react";
import { buildPreviewDocument, canPreview, type CodeBlock } from "@/lib/sikk";
import { CopyButton } from "./Rich";

const iconBtn = "grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground";

export function Artifacts({ items, active, setActive, onClose }: { items: CodeBlock[]; active: number; setActive: (i: number) => void; onClose: () => void }) {
  const [view, setView] = useState<"code" | "preview">("preview");
  const [version, setVersion] = useState(0);
  const cur = items[Math.min(active, items.length - 1)] ?? items[0];
  const previewable = items.some(canPreview);
  const doc = useMemo(() => buildPreviewDocument(items, active), [items, active]);
  if (!cur) return null;

  function openPreview() {
    const blob = new Blob([doc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return (
    <aside className="fixed inset-0 z-50 flex min-w-0 flex-col border-l border-border bg-panel lg:static lg:z-auto lg:flex lg:w-[46%] lg:max-w-[760px]">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-3">
        <span className="text-sm text-foreground">Artefatos <span className="font-mono text-xs text-subtle">{items.length}</span></span>
        <button aria-label="Fechar artefatos" onClick={onClose} className={iconBtn}><X size={16} strokeWidth={1.5} /></button>
      </div>
      <div role="tablist" aria-label="Arquivos gerados" className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-2 py-2">
        {items.map((a, i) => (
          <button role="tab" aria-selected={i === active} key={i} onClick={() => setActive(i)}
            className={`flex h-8 shrink-0 items-center gap-2 rounded-md px-3 font-mono text-xs transition-colors ${i === active ? "bg-panel-2 text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:text-foreground"}`}>
            <FileCode2 size={14} strokeWidth={1.5} />{a.file || `${a.lang}-${i + 1}`}
          </button>
        ))}
      </div>
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        <div role="tablist" aria-label="Modo de visualização" className="flex rounded-lg border border-border bg-deep p-0.5">
          <button role="tab" aria-selected={view === "code"} onClick={() => setView("code")} className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs ${view === "code" ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}><Code2 size={14} strokeWidth={1.5} />Código</button>
          <button role="tab" aria-selected={view === "preview"} disabled={!previewable} onClick={() => setView("preview")} className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs disabled:opacity-40 ${view === "preview" ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}><Eye size={14} strokeWidth={1.5} />Preview</button>
        </div>
        <div className="flex items-center gap-1">
          {view === "code" ? <CopyButton text={cur.code} /> : <>
            <button aria-label="Atualizar preview" title="Atualizar preview" onClick={() => setVersion((v) => v + 1)} className={iconBtn}><RotateCw size={15} strokeWidth={1.5} /></button>
            <button aria-label="Abrir preview em nova guia" title="Abrir em nova guia" onClick={openPreview} className={iconBtn}><ExternalLink size={15} strokeWidth={1.5} /></button>
          </>}
        </div>
      </div>
      {view === "code" || !previewable ? (
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="border-b border-border px-4 py-2 font-mono text-xs text-subtle">{cur.code.split("\n").length} linhas · {cur.lang}</div>
          <pre className="px-4 pb-4 pt-2 font-mono text-[12.5px] leading-6 text-foreground/90"><code>{cur.code}</code></pre>
        </div>
      ) : (
        <iframe key={`${active}-${version}-${doc.length}`} title="Preview do site gerado" srcDoc={doc} sandbox="allow-scripts allow-forms allow-modals allow-popups" className="min-h-0 flex-1 border-0 bg-preview" />
      )}
    </aside>
  );
}
