import { FileCode2, X } from "lucide-react";
import type { CodeBlock } from "@/lib/sikk";
import { CopyButton } from "./Rich";

export function Artifacts({ items, active, setActive, onClose }: { items: CodeBlock[]; active: number; setActive: (i: number) => void; onClose: () => void }) {
  const cur = items[Math.min(active, items.length - 1)] ?? items[0];
  if (!cur) return null;
  return (
    <aside className="hidden w-[44%] max-w-[720px] min-w-0 flex-col border-l border-border bg-panel lg:flex">
      <div className="flex h-12 items-center justify-between border-b border-border px-3">
        <span className="text-sm text-foreground">Artefatos <span className="font-mono text-xs text-subtle">{items.length}</span></span>
        <button aria-label="Fechar artefatos" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"><X size={16} strokeWidth={1.5} /></button>
      </div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border px-2 py-2">
        {items.map((a, i) => (
          <button role="tab" aria-selected={i === active} key={i} onClick={() => setActive(i)}
            className={`flex h-8 shrink-0 items-center gap-2 rounded-md px-3 font-mono text-xs transition-colors ${i === active ? "bg-panel-2 text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:text-foreground"}`}>
            <FileCode2 size={14} strokeWidth={1.5} />{a.file || `${a.lang}-${i + 1}`}
          </button>
        ))}
      </div>
      <div className="flex h-10 items-center justify-between px-3">
        <span className="font-mono text-xs text-subtle">{cur.code.split("\n").length} linhas · {cur.lang}</span>
        <CopyButton text={cur.code} />
      </div>
      <pre className="flex-1 overflow-auto px-4 pb-4 font-mono text-[12.5px] leading-6 text-foreground/90"><code>{cur.code}</code></pre>
    </aside>
  );
}
