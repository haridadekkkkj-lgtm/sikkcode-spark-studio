import type { CodeBlock } from "./sikk";

const scriptData = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
const reactBlock = (block: CodeBlock) => ["jsx", "tsx", "react"].includes(block.lang.toLowerCase()) || /\.[jt]sx$/i.test(block.file) || /(?:import[\s\S]*?from\s*["']react|React\.createElement)/.test(block.code);
export function canPreview(block: CodeBlock) {
  return reactBlock(block) || ["html", "htm", "svg"].includes(block.lang.toLowerCase()) || /<(?:!doctype|html|body|svg|main|section|div|h1)\b/i.test(block.code);
}

const errorScript = `<script>function previewError(message){let el=document.getElementById('preview-error');if(!el){el=document.createElement('pre');el.id='preview-error';el.style.cssText='position:fixed;inset:auto 0 0;z-index:2147483647;max-height:45vh;overflow:auto;margin:0;padding:16px;background:#181818;color:#fafafa;font:13px/1.6 monospace;white-space:pre-wrap';document.body.append(el)}el.textContent='Erro no preview: '+message}window.addEventListener('error',e=>previewError(e.message));window.addEventListener('unhandledrejection',e=>previewError(e.reason?.message||String(e.reason)));<\/script>`;

/** Each file has one current version; later replies replace earlier artifacts by filename. */
export function latestArtifacts(items: CodeBlock[]): CodeBlock[] {
  const files = new Map<string, CodeBlock>();
  for (const item of items) files.set(item.file || item.lang, item);
  return [...files.values()];
}

export function buildPreviewDocument(items: CodeBlock[], active: number) {
  const selected = items[active] ?? items[0];
  const current = selected && canPreview(selected) ? selected : items.find(canPreview);
  if (!current) return "";
  const css = items.filter((item) => item.lang === "css" || item.file.endsWith(".css")).map((item) => item.code).join("\n").replace(/<\/style/gi, "<\\/style");
  const head = `<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><script src="https://cdn.tailwindcss.com"><\/script>`;
  if (reactBlock(current)) {
    const modules = items.filter((item) => reactBlock(item) || ["js", "javascript", "ts", "typescript"].includes(item.lang)).map((item, i) => ({ name: item.file || `App${i}.tsx`, code: item.code }));
    const entry = modules.find((item) => /(?:^|\/)(main|index)\.[jt]sx?$/.test(item.name)) ?? modules.find((item) => /(?:^|\/)App\.[jt]sx?$/.test(item.name)) ?? modules[0];
    if (!entry) return "";
    return `<!doctype html><html><head>${head}<script src="https://cdn.jsdelivr.net/npm/@babel/standalone@7.28.5/babel.min.js"><\/script><script type="importmap">{"imports":{"react":"https://esm.sh/react@19.2.0","react-dom/client":"https://esm.sh/react-dom@19.2.0/client?external=react","lucide-react":"https://esm.sh/lucide-react@0.575.0?external=react"}}<\/script></head><body><div id="root"></div>${errorScript}<script type="module">
try {
const React = await import('react'); const ReactDOM = await import('react-dom/client'); const icons = await import('lucide-react');
window.React=React; const files=${scriptData(modules)}; const entry=${scriptData(entry.name)}; const cache={}; const external={react:React,'react-dom/client':ReactDOM,'react-dom':ReactDOM,'lucide-react':icons,'react/jsx-runtime':{jsx:React.createElement,jsxs:React.createElement,Fragment:React.Fragment}};
function resolve(name,from){const parts=(name.startsWith('@/')?name.slice(2):name.startsWith('.')?(from.split('/').slice(0,-1).join('/')+'/'+name):name).split('/');const normalized=[];for(const part of parts){if(part==='..')normalized.pop();else if(part&&part!=='.')normalized.push(part)}const path=normalized.join('/');return files.find(f=>[path,path+'.tsx',path+'.jsx',path+'.ts',path+'.js',path+'/index.tsx',path+'/index.jsx'].includes(f.name.replace(/^\.\\//,'')))||files.find(f=>f.name.replace(/^src\\//,'')===path)}
function load(name,from=''){if(external[name])return external[name];if(name.endsWith('.css'))return {};const file=resolve(name,from);if(!file)throw new Error('Falta o arquivo ou dependência: '+name);if(cache[file.name])return cache[file.name].exports;const module={exports:{}};cache[file.name]=module;const source=Babel.transform(file.code,{filename:file.name,presets:[['react',{runtime:'classic'}],'typescript'],plugins:['transform-modules-commonjs']}).code;new Function('require','module','exports','React',source+'\\n;if(typeof App!=="undefined"&&!module.exports.default)module.exports.default=App;')(n=>load(n,file.name),module,module.exports,React);return module.exports;}
const result=load(entry);if(!document.getElementById('root').hasChildNodes()){const App=result.default||result.App;if(App)ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));else if(!/createRoot|ReactDOM.render/.test(files.find(f=>f.name===entry).code))throw new Error('Exporte um componente App ou monte o aplicativo em #root.');}
}catch(error){previewError(error.message)}
<\/script></body></html>`;
  }
  let source = current.code;
  const js = items.filter((item) => item !== current && ["js", "javascript"].includes(item.lang)).map((item) => item.code).join("\n");
  // Local links are already included below; remove them instead of requesting the app's own routes.
  source = source.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, (tag: string, path: string) => items.some((item) => item.file === path || item.file === path.replace(/^\.\//, "")) ? "" : tag);
  source = source.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (tag: string, path: string) => items.some((item) => item.file === path || item.file === path.replace(/^\.\//, "")) ? "" : tag);
  const scripts = errorScript + (js ? `<script>${js.replace(/<\/script/gi, "<\\/script")}<\/script>` : "");
  let doc = /<(?:!doctype|html)\b/i.test(source) ? source : `<!doctype html><html><head></head><body>${source}</body></html>`;
  doc = /<\/head>/i.test(doc) ? doc.replace(/<\/head>/i, `${head}</head>`) : doc.replace(/<html[^>]*>/i, `$&<head>${head}</head>`);
  doc = /<body[^>]*>/i.test(doc) ? doc.replace(/<body[^>]*>/i, `$&${errorScript}`) : doc;
  const onlyJs = scripts.slice(errorScript.length);
  doc = /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${onlyJs}</body>`) : doc + onlyJs;
  if (current.lang === "svg") doc = doc.replace("<head>", '<head><style>body{margin:0;min-height:100vh;display:grid;place-items:center}svg{max-width:100%;height:auto}</style>');
  return doc;
}