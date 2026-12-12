import type { Img, Model } from "./sikk";

/** BYOK image calls stay in the browser, just like chat calls. */
export async function generateImage(model: Model, prompt: string, signal: AbortSignal): Promise<Img[]> {
  const response = await fetch(`${model.baseUrl.replace(/\/+$/, "")}/images/generations`, {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${model.apiKey}` },
    body: JSON.stringify({ model: model.model, prompt, n: 1 }),
  });
  if (!response.ok) {
    if ([400, 404, 405, 422].includes(response.status)) throw new Error("Essa API ou modelo não aceita geração de imagens em /images/generations. Escolha um modelo de imagens compatível em Modelos.");
    throw new Error(`Não foi possível gerar a imagem (${response.status}). Confira a chave, os créditos e o modelo escolhido.`);
  }
  const payload = await response.json() as { data?: { b64_json?: string; url?: string }[] };
  const images = (payload.data ?? []).flatMap((item, i) => {
    const url = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
    return url && (url.startsWith("data:image/") || url.startsWith("https://")) ? [{ name: `imagem-gerada-${i + 1}.png`, url }] : [];
  });
  if (!images.length) throw new Error("O provedor não retornou uma imagem. Verifique se o modelo escolhido gera imagens.");
  return images;
}