import type { Img, Model } from "./sikk";

type ImagePayload = {
  data?: { b64_json?: string; url?: string }[];
  choices?: { message?: { images?: { image_url?: { url?: string }; url?: string }[]; content?: string } }[];
};

function imageUrl(value: unknown) {
  return typeof value === "string" && (value.startsWith("data:image/") || value.startsWith("https://")) ? value : "";
}

export function parseImagePayload(payload: ImagePayload): Img[] {
  const direct = (payload.data ?? []).flatMap((item) => {
    const url = item.b64_json ? `data:image/png;base64,${item.b64_json}` : imageUrl(item.url);
    return url ? [url] : [];
  });
  const chat = (payload.choices ?? []).flatMap((choice) => {
    const images = (choice.message?.images ?? []).flatMap((item) => {
      const url = imageUrl(item.image_url?.url) || imageUrl(item.url);
      return url ? [url] : [];
    });
    const content = choice.message?.content ?? "";
    for (const match of content.matchAll(/!\[[^\]]*]\((data:image\/[^)]+|https:\/\/[^)]+)\)/g)) {
      const url = imageUrl(match[1]);
      if (url) images.push(url);
    }
    return images;
  });
  return [...new Set([...direct, ...chat])].map((url, i) => ({ name: `imagem-gerada-${i + 1}.png`, url }));
}

/** BYOK image calls stay in the browser and always use the explicitly selected model. */
export async function generateImage(model: Model, prompt: string, signal: AbortSignal): Promise<Img[]> {
  const base = model.baseUrl.replace(/\/+$/, "");
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${model.apiKey}` };
  const response = await fetch(`${base}/images/generations`, {
    method: "POST", signal, headers,
    body: JSON.stringify({ model: model.model, prompt, n: 1, size: "1024x1024" }),
  });
  if (response.ok) {
    const images = parseImagePayload(await response.json() as ImagePayload);
    if (images.length) return images;
    throw new Error("O provedor respondeu sem imagem. Confira se o modelo escolhido realmente gera imagens.");
  }
  if (![400, 404, 405, 422].includes(response.status)) {
    throw new Error(`Não foi possível gerar a imagem (${response.status}). Confira a chave, os créditos e o modelo escolhido.`);
  }

  // Some OpenAI-compatible providers expose image output through chat instead.
  const chatResponse = await fetch(`${base}/chat/completions`, {
    method: "POST", signal, headers,
    body: JSON.stringify({ model: model.model, modalities: ["image", "text"], messages: [{ role: "user", content: `Gere uma imagem: ${prompt}` }] }),
  });
  if (chatResponse.ok) {
    const images = parseImagePayload(await chatResponse.json() as ImagePayload);
    if (images.length) return images;
  }
  throw new Error("Esse modelo não aceita geração de imagens nem por /images/generations nem pela resposta multimodal do chat. Em Modelos, clique em “Usar para imagens” num modelo de imagem compatível; o SikkCode nunca troca o modelo por você.");
}
