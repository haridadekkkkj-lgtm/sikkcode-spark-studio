import { afterEach, describe, expect, it, vi } from "vitest";
import { streamChat } from "./sikk";
import { STARTER_MODELS } from "./starter";

afterEach(() => vi.unstubAllGlobals());

describe("streaming da conta iniciante", () => {
  it("usa a ponte do app sem chave e acumula texto e raciocínio separadamente", async () => {
    const events = [
      { choices: [{ delta: { content: "", reasoning_content: "Pensando" } }] },
      { choices: [{ delta: { content: "Resposta pronta", reasoning_content: " agora" } }] },
    ];
    const body = new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        for (const event of events) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });
    const fetcher = vi.fn().mockResolvedValue(new Response(body, { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    const reasoning = vi.fn();
    const model = STARTER_MODELS[0];
    if (!model) throw new Error("Catálogo iniciante vazio");

    await expect(streamChat(model, [{ role: "user", content: "Oi" }], vi.fn(), new AbortController().signal, reasoning)).resolves.toBe("Resposta pronta");

    expect(fetcher.mock.calls[0]?.[0]).toBe("/api/starter/chat");
    const init = fetcher.mock.calls[0]?.[1];
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(reasoning).toHaveBeenLastCalledWith("Pensando agora");
  });
});
