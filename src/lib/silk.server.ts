// Keep the owner's credential and the provider model mapping on the server.
export const SILK_PROVIDER_MODEL = "sikkgateway";

export async function requestSilk(request: Request, messages: unknown[], baseUrl: string | undefined, apiKey: string | undefined) {
  const base = baseUrl?.trim().replace(/\/+$/, "");
  const key = apiKey?.trim();
  const error = (message: string, status: number) => Response.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
  if (!base || !key) return error("A configuração privada do Silk não está disponível neste ambiente. O responsável pelo app precisa conferir os segredos e publicar novamente.", 503);
  try {
    const upstream = await fetch(base.endsWith("/chat/completions") ? base : `${base}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(60000)]),
      headers: { "Content-Type": "application/json", Accept: "text/event-stream", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: SILK_PROVIDER_MODEL, messages, stream: true }),
    });
    if (!upstream.ok) {
      await upstream.body?.cancel();
      return error([401, 403].includes(upstream.status)
        ? "O Silk recusou a credencial privada. O responsável pelo app precisa conferir a chave."
        : "O serviço Silk está indisponível neste momento. Tente novamente mais tarde; sua mensagem continua na conversa.", 502);
    }
    const headers = new Headers({ "Content-Type": upstream.headers.get("content-type") ?? "text/event-stream", "Cache-Control": "no-store, no-transform", "X-Content-Type-Options": "nosniff" });
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return error("O Silk não respondeu a tempo. Tente novamente mais tarde; sua mensagem continua na conversa.", 504);
  }
}