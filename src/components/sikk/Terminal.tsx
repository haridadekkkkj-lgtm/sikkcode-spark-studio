import { useEffect, useRef, useState } from 'react';
import { Play, Square, Terminal as TerminalIcon, Trash2, X } from 'lucide-react';
import { TERMINAL_DOCUMENT, TERMINAL_HELP, terminalAction } from '@/lib/terminal';
import type { CodeBlock } from '@/lib/sikk';

export function Terminal({ items, onClose }: { items: CodeBlock[]; onClose: () => void }) {
  const [command, setCommand] = useState('js 2 + 2');
  const [output, setOutput] = useState(TERMINAL_HELP);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [generation, setGeneration] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const log = useRef<HTMLPreElement>(null);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [output]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = useRef(false);
  const append = (text: string) => setOutput(old => `${old}\n${text}`.slice(-32000));
  const stop = () => { clearTimeout(timer.current); busy.current = false; setRunning(false); setReady(false); setGeneration(n => n + 1); };
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as { type?: string; text?: unknown } | null;
      if (data?.type === 'ready') setReady(true);
      if (!busy.current) return;
      if (data?.type === 'output' && typeof data.text === 'string') append(data.text.slice(0,8000));
      if (data?.type === 'done') stop();
    };
    window.addEventListener('message', receive);
    return () => { window.removeEventListener('message', receive); clearTimeout(timer.current); };
  }, []);
  function execute() {
    if (!command.trim() || running || !ready) return;
    const action = terminalAction(command, items);
    if (action.kind === 'clear') { setOutput(''); return; }
    append(`> ${command}`);
    if (action.kind === 'output') { append(action.text); return; }
    busy.current = true; setRunning(true);
    frame.current?.contentWindow?.postMessage({ type: 'execute', code: action.code }, '*');
    timer.current = setTimeout(() => { append('Execução interrompida: limite de 3 segundos.'); stop(); }, 3000);
  }
  return <section aria-label="Terminal JavaScript" className="flex h-80 min-h-0 shrink-0 flex-col border-t border-border bg-deep">
    <div className="flex h-10 shrink-0 items-center justify-between border-b border-border px-3"><span className="flex items-center gap-2 text-xs"><TerminalIcon size={14} />Terminal JavaScript</span><div className="flex gap-1"><button aria-label="Limpar terminal" onClick={() => setOutput('')} className="grid h-8 w-8 place-items-center text-muted-foreground hover:bg-accent"><Trash2 size={14} /></button><button aria-label="Fechar terminal" onClick={onClose} className="grid h-8 w-8 place-items-center text-muted-foreground hover:bg-accent"><X size={14} /></button></div></div>
    <pre ref={log} role="log" aria-label="Saída do terminal" className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-xs leading-5">{output}</pre>
    <form onSubmit={e => { e.preventDefault(); execute(); }} className="flex shrink-0 items-center gap-2 border-t border-border p-2"><input aria-label="Comando do terminal" value={command} onChange={e => setCommand(e.target.value)} autoComplete="off" spellCheck={false} className="h-9 min-w-0 flex-1 bg-transparent px-2 font-mono text-sm outline-hidden" /><button type={running ? 'button' : 'submit'} aria-label={running ? 'Parar execução' : 'Executar comando'} disabled={!ready && !running} onClick={running ? () => { append('Execução interrompida.'); stop(); } : undefined} className="flex h-9 shrink-0 items-center gap-2 border border-border px-3 text-xs disabled:opacity-40">{running ? <Square size={14} /> : <Play size={14} />}{running ? 'Parar' : 'Executar'}</button></form>
    <iframe key={generation} ref={frame} title="Ambiente isolado do terminal" srcDoc={TERMINAL_DOCUMENT} sandbox="allow-scripts" className="hidden" />
  </section>;
}
