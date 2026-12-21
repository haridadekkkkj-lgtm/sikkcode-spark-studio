<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- SikkCode keeps BYOK models/profile in localStorage and calls OpenAI-compatible `/chat/completions` directly from the browser (private keys never touch our server). The shared Silk Gateway is the sole exception: `/api/starter/chat` proxies only its default model using server-only secrets so visitors never receive the owner key.
- UI follows heydamir/unslop rules (see project memory); app split into src/lib/sikk.ts (state, parsing, streaming) and src/components/sikk/* (UI pieces).

- Browser-only attachment parsing lives in src/lib/attachments.ts (PDF/DOCX/text/image); reject unreadable files instead of silently sending binary or truncated data.
- Browser-only image generation calls the explicitly selected BYOK model through /images/generations; never substitute a model or send provider keys to app servers.
- Generated HTML/React previews use src/lib/preview.ts with current file versions, Babel transpilation, explicit browser dependencies and sandboxed frames, including new-tab previews, to protect local credentials.
- Blocks fenced `sikk-questions` are interactive UI rendered by Rich, never artifact files: keep them out of latestArtifacts so the artifacts panel only lists real code.

- The browser terminal executes JavaScript only in an opaque-origin iframe-owned Worker with network-denying CSP, bounded output and a hard timeout; never execute user code in the app origin or present it as a shell. Workspace edits append file versions to the existing conversation so previews use the latest contents.
