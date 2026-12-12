import { useState } from "react";
import { Check, Copy, Eye } from "lucide-react";
import { canPreview, parseBlocks, type CodeBlock } from "@/lib/sikk";
import { Button } from "@/components/ui/button";

function inline(t: string) {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("`") && p.length > 1 ? <code key={i} className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.85em] text-foreground">{p.slice(1, -1)}</code>
    : p.startsWith("**") ? <strong key={i} className="font-medium text-foreground">{p.slice(2, -2)}</strong> : p);
}
function TextBlock({ text }: { text: string }) {
  return <>{text.trim().split(/\n{2,}/).map((para, i) => {
    const lines = para.split("\n");
    if (lines.every((l) => /^\s*([-*]|\d+\.)\s/.test(l))) return <ul key={i} className="ml-4 list-disc space-y-1 marker:text-subtle">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*]|\d+\.)\s/, ""))}</li>)}</ul>;
    const h = para.match(/^(#{1,3})\s+(.*)/);
    if (h) return <h3 key={i} className="pt-1 text-[15px] font-medium text-foreground">{inline(h[2] ?? "")}</h3>;
    return <p key={i} className="whitespace-pre-wrap break-words">{inline(para)}</p>;
  })}</>;
}
export function CopyButton({ text }: { text: string }) {
  const [c, setC] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setC(true); setTimeout(() => setC(false), 1200); }}
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground">
      {c ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}{c ? "Copiado" : "Copiar"}
    </button>
  );
}
export function CodeView({ b, onOpen }: { b: CodeBlock; onOpen?: () => void }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-panel">
      <div className="flex h-9 items-center justify-between border-b border-border pl-3 pr-1">
        <Button variant="ghost" size="sm" onClick={onOpen} className="min-w-0 truncate px-0 font-mono text-xs text-muted-foreground hover:text-foreground">{b.file || b.lang}</Button>
        <div className="flex shrink-0 items-center">{onOpen && canPreview(b) && <Button variant="ghost" size="sm" onClick={onOpen}><Eye />Preview</Button>}<CopyButton text={b.code} /></div>
      </div>
      <pre className="max-h-[480px] overflow-auto p-4 font-mono text-[12.5px] leading-6 text-foreground/90"><code>{b.code}</code></pre>
    </div>
  );
}
export function Rich({ text, onOpen }: { text: string; onOpen?: (code: string) => void }) {
  return (
    <div className="space-y-3 text-sm leading-7 text-foreground/85">
      {parseBlocks(text).map((b, i) => b.type === "code" ? <CodeView key={i} b={b} onOpen={() => onOpen?.(b.code)} /> : <TextBlock key={i} text={b.text} />)}
    </div>
  );
}
