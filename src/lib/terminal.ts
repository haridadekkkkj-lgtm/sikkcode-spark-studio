import type { Chat, CodeBlock } from './sikk';

export const TERMINAL_HELP = 'Terminal JavaScript isolado (não é Bash)\nhelp — comandos\nls — arquivos da conversa\ncat "arquivo" — ler arquivo\nrun "arquivo.js" — executar JavaScript sem imports\njs expressão — avaliar JavaScript\nclear — limpar saída\nSem rede, npm, Git, DOM ou acesso às suas chaves. Execução limitada a 3 segundos.';
export type TerminalAction = { kind: 'output'; text: string } | { kind: 'clear' } | { kind: 'execute'; code: string };
export function terminalAction(command: string, items: CodeBlock[]): TerminalAction {
  const [verb = '', ...rest] = command.trim().split(/\s+/);
  const arg = rest.join(' ').replace(/^(["'])(.*)\1$/, '$2');
  if (verb === 'clear') return { kind: 'clear' };
  if (verb === 'help') return { kind: 'output', text: TERMINAL_HELP };
  if (verb === 'ls') return { kind: 'output', text: items.map(i => i.file).join('\n') || 'Nenhum arquivo nesta conversa.' };
  if (verb === 'js' && arg) return { kind: 'execute', code: `return (${rest.join(' ')});` };
  if (verb === 'cat' || verb === 'run') {
    const file = items.find(i => i.file === arg);
    if (!file) return { kind: 'output', text: 'Arquivo não encontrado. Use ls.' };
    if (verb === 'cat') return { kind: 'output', text: file.code };
    if (!/\.(js|mjs|cjs)$/i.test(file.file) && !['js', 'javascript'].includes(file.lang)) return { kind: 'output', text: 'run executa JavaScript puro. Para React, TypeScript e HTML, use Preview.' };
    return { kind: 'execute', code: file.code };
  }
  return { kind: 'output', text: 'Comando não disponível. Use help. Este terminal não executa shell, npm ou Git.' };
}

export function editWorkspaceFile(chat: Chat, file: string, code: string): Chat {
  if (!file || /[\r\n`\\]/.test(file) || file.startsWith('/') || file.split('/').some(p => p === '..' || !p)) throw new Error('Nome de arquivo inválido.');
  if (code.length > 1_000_000 || code.includes('```')) throw new Error('Arquivo muito grande ou contém uma cerca de código não suportada.');
  const ext = file.split('.').pop()?.toLowerCase() ?? 'txt';
  return { ...chat, updated: Date.now(), msgs: [...chat.msgs, { role: 'assistant', content: `Arquivo salvo no workspace.\n\n\`\`\`${ext} ${file}\n${code}\n\`\`\`` }] };
}

// The opaque-origin iframe owns the worker. Its CSP is inherited by blob workers.
// Only code is transferred; model credentials and storage never enter this runtime.
export const TERMINAL_DOCUMENT = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; worker-src blob:; connect-src 'none';"><script>
let worker; const send = data => parent.postMessage(data, '*');
addEventListener('message', e => {
  if(e.source !== parent || e.data?.type !== 'execute' || typeof e.data.code !== 'string') return;
  worker?.terminate();
  const source = \`const format = value => {try{return typeof value === 'string' ? value : JSON.stringify(value) ?? String(value)}catch{return String(value)}};
  const output = (...values) => postMessage({type:'output',text:values.map(format).join(' ').slice(0,8000)});
  console.log = console.info = console.warn = console.error = output;
  onmessage = async e => {try { const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor; const value = await new AsyncFunction(e.data)(); if(value !== undefined) output(value); postMessage({type:'done'}); } catch(error) { postMessage({type:'output',text:'Erro: '+error.message}); postMessage({type:'done'}); }};\`;
  const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
  worker = new Worker(url); URL.revokeObjectURL(url);
  worker.onmessage = e => {send(e.data); if(e.data.type === 'done') worker.terminate()};
  worker.onerror = () => {send({type:'output',text:'Falha no ambiente isolado.'});send({type:'done'});worker.terminate()};
  worker.postMessage(e.data.code);
});
send({type:'ready'});
<\/script>`;
