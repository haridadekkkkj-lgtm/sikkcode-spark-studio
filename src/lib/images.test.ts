import { afterEach, describe, expect, it, vi } from "vitest";
import { generateImage } from "./images";

const model = { id: "chosen", name: "Escolhido", baseUrl: "https://provider.example/v1/", apiKey: "test-key", model: "chosen-image-model" };

afterEach(() => vi.unstubAllGlobals());

describe("geração de imagens", () => {
  it("envia exatamente o modelo escolhido à API do usuário", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ b64_json: "YWJj" }] })));
    vi.stubGlobal("fetch", fetcher);
    expect(await generateImage(model, "Uma casa", new AbortController().signal)).toEqual([
      { name: "imagem-gerada-1.png", url: "data:image/png;base64,YWJj" },
    ]);
    const call = fetcher.mock.calls[0];
    expect(call?.[0]).toBe("https://provider.example/v1/images/generations");
    expect(JSON.parse(call?.[1].body ?? "{}").model).toBe("chosen-image-model");
  });

  it("não troca de modelo quando o provedor não suporta imagens", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(generateImage(model, "Casa", new AbortController().signal)).rejects.toThrow("não aceita geração de imagens");
    expect(fetcher).toHaveBeenCalledTimes(2);
    for (const call of fetcher.mock.calls) {
      expect(JSON.parse(call?.[1].body ?? "{}").model).toBe("chosen-image-model");
    }
  });

  it("usa a resposta multimodal do chat sem trocar de modelo", async () => {
    const chatBody = JSON.stringify({
      choices: [{ message: { images: [{ image_url: { url: "https://cdn.example/x.png" } }] } }],
    });
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response(chatBody));
    vi.stubGlobal("fetch", fetcher);
    expect(await generateImage(model, "Casa", new AbortController().signal)).toEqual([
      { name: "imagem-gerada-1.png", url: "https://cdn.example/x.png" },
    ]);
    expect(fetcher.mock.calls[1]?.[0]).toBe("https://provider.example/v1/chat/completions");
    expect(JSON.parse(fetcher.mock.calls[1]?.[1].body ?? "{}").model).toBe("chosen-image-model");
  });
});
