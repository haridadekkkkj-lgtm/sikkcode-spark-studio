import { describe, expect, it } from 'vitest';
import { editWorkspaceFile, terminalAction, TERMINAL_DOCUMENT } from './terminal';
import { latestArtifacts, parseBlocks, type Chat, type CodeBlock } from './sikk';
const items: CodeBlock[] = [{ type:'code', file:'script.js', lang:'js', code:'console.log(42)' }];
describe('terminal sem servidor', () => {
  it('lê os arquivos reais da conversa', () => { expect(terminalAction('ls', items)).toEqual({kind:'output',text:'script.js'}); expect(terminalAction('cat "script.js"',items)).toEqual({kind:'output',text:'console.log(42)'}); });
  it('executa somente JavaScript e não simula npm', () => { expect(terminalAction('run script.js',items)).toEqual({kind:'execute',code:'console.log(42)'}); expect(terminalAction('npm install',items).kind).toBe('output'); expect(terminalAction('run App.tsx',[{...items[0]!, file:'App.tsx',lang:'tsx'}]).kind).toBe('output'); });
  it('mantém a execução isolada e sem rede', () => { expect(TERMINAL_DOCUMENT).toContain("connect-src 'none'"); expect(TERMINAL_DOCUMENT).toContain('new Worker'); expect(TERMINAL_DOCUMENT).not.toContain('allow-same-origin'); });
  it('grava uma nova versão sem apagar o histórico', () => { const chat: Chat = {id:'a',title:'Projeto',updated:0,msgs:[{role:'assistant',content:'```js script.js\nconsole.log(1)\n```'}]}; const next = editWorkspaceFile(chat,'script.js','console.log(2)'); expect(next.msgs[0]).toEqual(chat.msgs[0]); const blocks = next.msgs.flatMap(m => parseBlocks(m.content).filter((b): b is CodeBlock => b.type === 'code')); expect(latestArtifacts(blocks)[0]?.code).toBe('console.log(2)'); });
  it('rejeita caminhos inseguros e não corrompe cercas', () => { const chat: Chat = {id:'a',title:'Projeto',updated:0,msgs:[]}; expect(() => editWorkspaceFile(chat,'../secret','a')).toThrow(); expect(() => editWorkspaceFile(chat,'script.js','```')).toThrow(); });
});
