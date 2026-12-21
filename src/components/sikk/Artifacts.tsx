import { useEffect, useMemo, useState } from "react";
import { Code2, Download, ExternalLink, Eye, FileCode2, Monitor, Pencil, RotateCw, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildPreviewDocument, canPreview, type CodeBlock } from "@/lib/sikk";
import { CopyButton } from "./Rich";
import { CodeLines } from "./CodeLines";

const iconBtn = "grid h-8 w-8 place-items-center rounded-md p-0 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

export function Artifacts({ items, active, setActive, onClose, embedded = false, lineNumbers = true, onSave }: { items: CodeBlock[]; active: number; setActive: (i: number) => void; onClose: () => void; embedded?: boolean; lineNumbers?: boolean; onSave?: (file: string, code: string) => void }) {
  const [view, setView] = useState<"code" | "preview">(embedded ? "code" : "preview");
  const [version, setVersion] = useState(0);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const cur = items[Math.min(active, items.length - 1)] ?? items[0];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { setDraft(cur?.code ?? ""); setEditing(false); setError(""); }, [cur?.file, cur?.code]);
  const previewable = items.some(canPreview);
  const doc = useMemo(() => buildPreviewDocument(items, active), [items, active]);
  if (!cur) return null;

  function openPreview() {
    const escaped = doc.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const isolated = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview — SikkCode</title><style>html,body,iframe{margin:0;width:100%;height:100%;border:0}iframe{display:block}</style></head><body><iframe sandbox="allow-scripts allow-forms allow-modals allow-popups" srcdoc="${escaped}"></iframe></body></html>`;
    const blob = new Blob([isolated], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function download() {
    if (!cur) return;
    const url = URL.createObjectURL(new Blob([cur.code], { type: "text/plain" }));
    const link = document.createElement("a"); link.href = url; link.download = cur.file || `arquivo.${cur.lang}`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <aside aria-label="Artefatos" className={embedded ? "flex min-h-0 min-w-0 flex-1 flex-col bg-deep" : "fixed inset-0 z-50 flex min-h-0 min-w-0 flex-col border-l border-border bg-panel lg:static lg:z-auto lg:w-[46%] lg:max-w-[760px] lg:shrink-0"}>
      {!embedded && <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-3">
        <span className="text-sm text-foreground">Artefatos <span className="font-mono text-xs text-subtle">{items.length}</span></span>
        <Button variant="ghost" size="icon" aria-label="Fechar artefatos" onClick={onClose} className={iconBtn}><X size={16} strokeWidth={1.5} /></Button>
      </div>}
      <div role="tablist" aria-label="Arquivos gerados" className="flex h-12 shrink-0 overflow-x-auto border-b border-border">
        {items.map((a, i) => (
          <Button variant="ghost" role="tab" aria-selected={i === active} key={i} onClick={() => setActive(i)}
            className={`flex h-12 shrink-0 items-center gap-2 rounded-none border-r border-border px-3 font-mono text-xs transition-colors ${i === active ? "border-b-2 border-b-primary bg-deep text-foreground" : "bg-panel text-muted-foreground hover:text-foreground"}`}>
            <FileCode2 size={14} strokeWidth={1.5} />{a.file || `${a.lang}-${i + 1}`}
          </Button>
        ))}
        {embedded && <button aria-label="Fechar editor" onClick={onClose} className="ml-auto grid w-10 shrink-0 place-items-center text-muted-foreground hover:bg-accent"><X size={14} /></button>}
      </div>
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
        <div role="tablist" aria-label="Modo de visualização" className="flex rounded-md border border-border bg-deep p-0.5">
          <Button variant="ghost" role="tab" aria-selected={view === "code"} onClick={() => setView("code")} className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs ${view === "code" ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}><Code2 size={14} strokeWidth={1.5} />Código</Button>
          <Button variant="ghost" role="tab" aria-selected={view === "preview"} disabled={!previewable} onClick={() => setView("preview")} className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs disabled:opacity-40 ${view === "preview" ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}><Eye size={14} strokeWidth={1.5} />Preview</Button>
        </div>
        <div className="flex items-center gap-1">
          {view === "code" ? <>{onSave && <button aria-label="Editar arquivo" onClick={() => setEditing(!editing)} className={iconBtn}><Pencil size={14} /></button>}<CopyButton text={cur.code} /><Button variant="ghost" size="icon" aria-label="Baixar arquivo" title="Baixar arquivo" onClick={download} className={iconBtn}><Download /></Button></> : <>
            <Button variant="ghost" size="icon" aria-label="Alternar tamanho do preview" title={device === "desktop" ? "Tela de celular" : "Tela de computador"} onClick={() => setDevice((d) => d === "desktop" ? "mobile" : "desktop")} className={iconBtn}>{device === "desktop" ? <Smartphone /> : <Monitor />}</Button>
            <Button variant="ghost" size="icon" aria-label="Atualizar preview" title="Atualizar preview" onClick={() => setVersion((v) => v + 1)} className={iconBtn}><RotateCw size={15} strokeWidth={1.5} /></Button>
            <Button variant="ghost" size="icon" aria-label="Abrir preview em nova guia" title="Abrir em nova guia" onClick={openPreview} className={iconBtn}><ExternalLink size={15} strokeWidth={1.5} /></Button>
          </>}
        </div>
      </div>
      {editing && onSave ? <form className="flex min-h-0 flex-1 flex-col gap-3 p-3" onSubmit={e => { e.preventDefault(); try { onSave(cur.file, draft); setEditing(false); setError(""); } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar."); } }}><textarea aria-label="Editar conteúdo do arquivo" value={draft} onChange={e => setDraft(e.target.value)} spellCheck={false} className="min-h-0 flex-1 resize-none border border-border bg-deep p-3 font-mono text-sm" />{error && <p role="alert" className="text-sm">{error}</p>}<div className="flex gap-2"><button type="submit" className="h-9 bg-primary px-4 text-sm text-primary-foreground">Salvar arquivo</button><button type="button" onClick={() => setEditing(false)} className="h-9 border border-border px-4 text-sm">Cancelar edição</button></div></form> : view === "code" || !previewable ? (
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="border-b border-border px-4 py-2 font-mono text-xs text-subtle">{cur.code.split("\n").length} linhas · {cur.lang}</div>
          <CodeLines code={cur.code} numbers={lineNumbers} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 justify-center overflow-hidden bg-deep">
          <iframe key={`${active}-${version}`} title="Preview do site gerado" srcDoc={doc} sandbox="allow-scripts allow-forms allow-modals allow-popups" className={`h-full min-h-0 border-0 bg-preview ${device === "mobile" ? "w-[390px] max-w-full" : "w-full"}`} />
        </div>
      )}
    </aside>
  );
}
