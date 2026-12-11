import { useEffect, useState } from "react";

export type Model = { id: string; name: string; baseUrl: string; apiKey: string; model: string };
export type Img = { name: string; url: string };
export type Msg = { role: "user" | "assistant"; content: string; images?: Img[] | undefined };
export type Chat = { id: string; title: string; updated: number; msgs: Msg[] };
export type Profile = { aiImage: string; userImage: string; userName: string; aiCallsUser: string; instructions?: string | undefined };

export const DEFAULT_PROFILE: Profile = { aiImage: "", userImage: "", userName: "Dev", aiCallsUser: "chefe" };
export const MODES = [
  { id: "Build", hint: "Escreve e altera código" },
  { id: "Plan", hint: "Planeja antes de codar" },
  { id: "Custom", hint: "Sem instruções extras" },
];
export const PRESETS = [
  { name: "GPT-4o", vendor: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o" },
  { name: "DeepSeek Chat", vendor: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { name: "DeepSeek Reasoner", vendor: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-reasoner" },
  { name: "Claude via OpenRouter", vendor: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "anthropic/claude-sonnet-4" },
  { name: "Llama 3.3 70B", vendor: "Groq", baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
];

export function useStored<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    const s = localStorage.getItem(key);
    if (s) try { setV(JSON.parse(s)); } catch { /* ignore */ }
  }, [key]);
  const set = (n: T | ((p: T) => T)) =>
    setV((p) => {
      const val = typeof n === "function" ? (n as (p: T) => T)(p) : n;
      try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* quota */ }
      return val;
    });
  return [v, set] as const;
}

/** Downscale an image file to a JPEG data URL so it fits in local storage. */
export function fileToDataUrl(file: File, max = 1024): Promise<string> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export type CodeBlock = { type: "code"; lang: string; file: string; code: string };
export type Block = { type: "text"; text: string } | CodeBlock;
export function parseBlocks(s: string): Block[] {
  const out: Block[] = [];
  const re = /```([^\n`]*)\n?([\s\S]*?)(```|$)/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m[0] === "") break;
    if (m.index > last) out.push({ type: "text", text: s.slice(last, m.index) });
    const info = (m[1] ?? "").trim().split(/\s+/);
    const first = info[0] ?? "";
    const file = info.find((x) => x.includes(".")) ?? "";
    const lang = first.includes(".") ? first.split(".").pop() ?? "code" : first || "code";
    out.push({ type: "code", lang, file, code: (m[2] ?? "").replace(/\n$/, "") });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ type: "text", text: s.slice(last) });
  return out;
}

/** Ask the provider which model ids it serves; prefer one matching the given hint. */
export async function resolveModelId(model: Model, signal?: AbortSignal): Promise<string> {
  const r = await fetch(model.baseUrl.replace(/\/$/, "") + "/models", { ...(signal ? { signal } : {}), headers: { Authorization: `Bearer ${model.apiKey}` } });
  if (!r.ok) throw new Error(`Não consegui listar os modelos (${r.status}). Confira a Base URL e a chave`);
  const j = await r.json();
  const ids: string[] = (j.data ?? j.models ?? []).map((x: { id?: string; name?: string } | string) => typeof x === "string" ? x : x.id ?? x.name ?? "").filter(Boolean);
  if (!ids.length) throw new Error("O provedor não retornou nenhum modelo");
  const hint = model.name.toLowerCase();
  return ids.find((i) => i.toLowerCase() === hint) ?? ids.find((i) => hint && i.toLowerCase().includes(hint)) ?? ids[0]!;
}

export async function streamChat(model: Model, messages: unknown[], onText: (t: string) => void, signal: AbortSignal) {
  const r = await fetch(model.baseUrl.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${model.apiKey}` },
    body: JSON.stringify({ model: model.model, stream: true, messages }),
  });
  if (!r.ok || !r.body) throw new Error(`O provedor respondeu ${r.status}. ${(await r.text()).slice(0, 160)}`);
  const rd = r.body.getReader(); const dec = new TextDecoder();
  let buf = "", acc = "";
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n"); buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.startsWith("data")) continue;
      const d = l.replace(/^data: ?/, "").trim();
      if (!d || d === "[DONE]") continue;
      try { acc += JSON.parse(d).choices?.[0]?.delta?.content ?? ""; } catch { /* partial chunk */ }
    }
    onText(acc);
  }
  return acc;
}
