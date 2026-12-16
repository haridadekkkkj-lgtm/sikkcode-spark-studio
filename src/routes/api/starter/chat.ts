import { createFileRoute } from "@tanstack/react-router";
import { STARTER_BASE_URL, STARTER_MODEL_IDS, STARTER_PUBLIC_ID } from "@/lib/starter";

const MAX_BODY = 2 * 1024 * 1024;

function jsonError(message: string, status: number) {
  return Response.json({ error: { message } }, { status, headers: { "Cache-Control": "no-store" } });
}

function isAppRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/starter/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isAppRequest(request)) return jsonError("Origem não autorizada.", 403);
        if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return jsonError("Mensagem grande demais.", 413);

        try {
          const raw = await request.text();
          if (new TextEncoder().encode(raw).length > MAX_BODY) return jsonError("Mensagem grande demais.", 413);
          const body = JSON.parse(raw) as { model?: unknown; messages?: unknown };
          if (typeof body.model !== "string" || !STARTER_MODEL_IDS.has(body.model) || !Array.isArray(body.messages) || !body.messages.length) {
            return jsonError("Modelo ou mensagens inválidos.", 400);
          }

          const upstream = await fetch(`${STARTER_BASE_URL}/chat/completions`, {
            method: "POST",
            signal: request.signal,
            headers: {
              "Content-Type": "application/json",
              Accept: "text/event-stream",
              Authorization: `Bearer ${STARTER_PUBLIC_ID}`,
            },
            body: JSON.stringify({ model: body.model, messages: body.messages, stream: true }),
          });
          const headers = new Headers({
            "Content-Type": upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
            "Cache-Control": "no-store, no-transform",
            "X-Content-Type-Options": "nosniff",
          });
          const gatewayModel = upstream.headers.get("x-gateway-model");
          if (gatewayModel) headers.set("X-Gateway-Model", gatewayModel);
          return new Response(upstream.body, { status: upstream.status, headers });
        } catch {
          return jsonError("A conta iniciante não respondeu. Tente novamente.", 502);
        }
      },
    },
  },
});
