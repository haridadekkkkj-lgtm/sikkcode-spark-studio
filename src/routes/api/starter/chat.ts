import { createFileRoute } from "@tanstack/react-router";
import { STARTER_MODEL_IDS } from "@/lib/starter";
import { requestSilk } from "@/lib/silk.server";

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

          return await requestSilk(request, body.messages, process.env["SILK_BASE_URL"], process.env["SILK_API_KEY"]);
        } catch {
          return jsonError("Silk Gateway não respondeu. Tente novamente.", 502);
        }
      },
    },
  },
});
