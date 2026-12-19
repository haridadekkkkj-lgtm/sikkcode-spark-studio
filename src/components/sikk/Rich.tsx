import { useState } from "react";
import { Check, ChevronDown, Copy, Eye } from "lucide-react";
import { canPreview, parseBlocks, parseQuestions, type CodeBlock, type Question } from "@/lib/sikk";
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
  return <button onClick={() => { void navigator.clipboard.writeText(text); setC(true); setTimeout(() => setC(false), 1200); }} className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground">{c ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}{c ? "Copiado" : "Copiar"}</button>;
}
export function CodeView({ b, onOpen }: { b: CodeBlock; onOpen?: () => void }) {
  return <div className="overflow-hidden rounded-md border border-border bg-panel"><div className="flex h-9 items-center justify-between border-b border-border pl-3 pr-1"><Button variant="ghost" size="sm" onClick={onOpen} className="min-w-0 truncate px-0 font-mono text-xs text-muted-foreground hover:text-foreground">{b.file || b.lang}</Button><div className="flex shrink-0 items-center">{onOpen && canPreview(b) && <Button variant="ghost" size="sm" onClick={onOpen}><Eye />Preview</Button>}<CopyButton text={b.code} /></div></div><pre className="max-h-[480px] overflow-auto p-4 font-mono text-[12.5px] leading-6 text-foreground/90"><code>{b.code}</code></pre></div>;
}

function QuestionBox({ code, onAnswer }: { code: string; onAnswer?: ((question: string, answer: string) => void) | undefined }) {
  const questions = parseQuestions(code);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  if (!questions.length) return <div className="rounded-md border border-border bg-panel px-4 py-3 text-xs text-subtle">Preparando opções…</div>;
  return <div className="space-y-3">{questions.map((q: Question, index) => <section key={q.question} className="rounded-md border border-border bg-panel p-4"><div className="mb-1 text-xs text-subtle">Escolha uma opção</div><h3 className="text-sm font-medium leading-6 text-foreground">{q.question}</h3><div className="mt-3 flex flex-wrap gap-2">{q.options.map((option) => <button key={option} disabled={Boolean(answers[index])} onClick={() => { setAnswers((old) => ({ ...old, [index]: option })); onAnswer?.(q.question, option); }} className={`min-h-9 rounded-md border px-3 text-left text-xs transition-colors disabled:opacity-50 ${answers[index] === option ? "border-primary bg-secondary text-secondary-foreground" : "border-border bg-panel-2 text-muted-foreground hover:border-white/20 hover:text-foreground"}`}>{option}</button>)}</div></section>)}</div>;
}

function ReasoningBlock({ text }: { text: string }) {
  return <details className="overflow-hidden rounded-md border border-border bg-panel">
    <summary className="flex h-10 cursor-pointer list-none items-center gap-2 px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"><ChevronDown size={14} strokeWidth={1.5} />Raciocínio do modelo</summary>
    <div className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words border-t border-border px-3 py-3 font-mono text-xs leading-6 text-muted-foreground">{text}</div>
  </details>;
}

export function Rich({ text, reasoning, onOpen, onAnswer }: { text: string; reasoning?: string | undefined; onOpen?: (code: string) => void; onAnswer?: (question: string, answer: string) => void }) {
  return <div className="space-y-3 text-sm leading-7 text-foreground/85">{reasoning && <ReasoningBlock text={reasoning} />}{parseBlocks(text).map((b, i) => b.type === "code" ? b.lang.toLowerCase() === "sikk-questions" ? <QuestionBox key={i} code={b.code} onAnswer={onAnswer} /> : <CodeView key={i} b={b} onOpen={() => onOpen?.(b.code)} /> : <TextBlock key={i} text={b.text} />)}</div>;
}
