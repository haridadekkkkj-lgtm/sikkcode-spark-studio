import { afterEach, describe, expect, it, vi } from "vitest";
import { requestSilk } from "./silk.server";

afterEach(() => vi.unstubAllGlobals());
describe("Silk padrão privado", () => {
  it("envia o modelo principal explícito e mantém a credencial no servidor", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('data: {"choices":[{"delta":{"content":"pronto"}}]}\n\n', { headers: { "content-type": "text/event-stream" } }));
    vi.stubGlobal("fetch", fetcher);
    const response = await requestSilk(new Request("http://localhost/api/starter/chat"), [{ role: "user", content: "Oi" }], "https://provider.example/v1/", "test-private-key");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://provider.example/v1/chat/completions");
    expect(JSON.parse(fetcher.mock.calls[0]?.[1].body).model).toBe("sikkgateway");
    expect(await response.text()).toContain("pronto");
    expect(response.headers.get("Authorization")).toBeNull();
  });
  it("não chama o provedor quando falta configuração privada", async () => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect((await requestSilk(new Request("http://localhost/"), [], undefined, undefined)).status).toBe(503);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("não expõe detalhes internos do provedor e não troca de modelo", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("private provider diagnostics", { status: 502 })); vi.stubGlobal("fetch", fetcher);
    const response = await requestSilk(new Request("http://localhost/"), [], "https://provider.example/v1", "test-private-key");
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("private provider diagnostics");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});