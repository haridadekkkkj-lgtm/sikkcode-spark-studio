import { describe, expect, it } from "vitest";
import { DEFAULT_AUTO_JB, DEFAULT_PREFERENCES, buildPreviewDocument, buildSystemPrompt, canPreview, extractUrls, latestArtifacts, parseChatDelta, parseModelIds, parseQuestions, type CodeBlock } from "./sikk";
import { STARTER_MODELS } from "./starter";

const code = (lang: string, file: string, source: string): CodeBlock => ({ type: "code", lang, file, code: source });

describe("seleção de modelos", () => {
  it("mantém todos os IDs para o usuário escolher, sem escolher um automaticamente", () => {
    expect(parseModelIds({ data: [{ id: "claude-haiku" }, { id: "claude-sonnet" }, { id: "claude-opus" }] })).toEqual(["claude-haiku", "claude-sonnet", "claude-opus"]);
  });

  it("aceita respostas com models e remove IDs repetidos", () => {
    expect(parseModelIds({ models: ["deepseek-chat", { name: "deepseek-reasoner" }, "deepseek-chat"] })).toEqual(["deepseek-chat", "deepseek-reasoner"]);
  });
});

describe("conta iniciante", () => {
  it("oferece os oito modelos do catálogo e começa pelo roteador automático", () => {
    expect(STARTER_MODELS).toHaveLength(8);
    expect(STARTER_MODELS[0]).toMatchObject({ id: "starter-auto", model: "auto", transport: "starter" });
  });
});

describe("instruções da conversa", () => {
  it("inclui as instruções do usuário e as regras unslop em toda mensagem", () => {
    const prompt = buildSystemPrompt("Build", { aiImage: "", userImage: "", userName: "Hary", aiCallsUser: "chefe", instructions: "Responda em português" });
    expect(prompt).toContain("Responda em português");
    expect(prompt).toContain("Não use gradientes roxos");
    expect(prompt).toContain("Lucide");
  });

  it("envia as memórias guardadas no prompt do sistema", () => {
    const profile = { aiImage: "", userImage: "", userName: "Hary", aiCallsUser: "chefe" };
    const prompt = buildSystemPrompt("Build", profile, DEFAULT_PREFERENCES, [{ id: "1", text: "prefiro respostas curtas", created: 1 }]);
    expect(prompt).toContain("prefiro respostas curtas");
    expect(prompt).toContain("Memórias que o usuário pediu para guardar");
  });

  it("aplica as instruções editáveis do Auto JB somente quando ele está ativo", () => {
    const profile = { aiImage: "", userImage: "", userName: "Hary", aiCallsUser: "chefe" };
    const active = buildSystemPrompt("Build", profile, DEFAULT_PREFERENCES, [], { enabled: true, instructions: "Seja direto e informal" });
    expect(active).toContain("AUTO JB ATIVO");
    expect(active).toContain("Seja direto e informal");
    const disabled = buildSystemPrompt("Build", profile, DEFAULT_PREFERENCES, [], { ...DEFAULT_AUTO_JB, enabled: false });
    expect(disabled).not.toContain("AUTO JB ATIVO");
  });

  it("proíbe emojis e código fora do modo Plan", () => {
    const profile = { aiImage: "", userImage: "", userName: "Hary", aiCallsUser: "chefe" };
    expect(buildSystemPrompt("Build", profile)).toContain("Nunca use emojis");
    const plan = buildSystemPrompt("Plan", profile);
    expect(plan).toContain("É proibido gerar código");
    expect(plan).toContain("plano numerado");
  });
});

describe("raciocínio do modelo", () => {
  it("separa conteúdo e reasoning_content no mesmo evento", () => {
    expect(parseChatDelta({ choices: [{ delta: { content: "Resposta", reasoning_content: "Analisando" } }] }))
      .toEqual({ content: "Resposta", reasoning: "Analisando" });
  });

  it("usa reasoning_details quando os outros campos não existem", () => {
    expect(parseChatDelta({ choices: [{ delta: { reasoning_details: [{ text: "Primeiro " }, { text: "passo" }] } }] }))
      .toEqual({ content: "", reasoning: "Primeiro passo" });
  });
});

describe("leitura de links", () => {
  it("detecta URLs sem duplicar e remove pontuação final", () => {
    expect(extractUrls("Veja https://example.com/a, e https://example.com/a. Depois https://lovable.dev")).toEqual(["https://example.com/a", "https://lovable.dev"]);
  });
});

describe("preview", () => {
  it("prepara componentes React e arquivos TSX para execução", () => {
    const block = code("tsx", "App.tsx", 'export default function App(){return <h1>Site React</h1>}');
    expect(canPreview(block)).toBe(true);
    const doc = buildPreviewDocument([block], 0);
    expect(doc).toContain("Babel.transform");
    expect(doc).toContain("ReactDOM.createRoot");
    expect(doc).toContain("App.tsx");
  });

  it("substitui arquivos antigos em vez de duplicar CSS e JavaScript", () => {
    const old = code("css", "style.css", "old");
    const updated = code("css", "style.css", "new");
    expect(latestArtifacts([old, updated])).toEqual([updated]);
  });

  it("incorpora arquivos locais sem requisitar URLs inexistentes", () => {
    const doc = buildPreviewDocument([
      code("html", "index.html", '<html><head><link rel="stylesheet" href="style.css"></head><body><script src="app.js"></script></body></html>'),
      code("css", "style.css", "body{margin:0}"), code("js", "app.js", "window.ready=true"),
    ], 0);
    expect(doc).not.toContain('href="style.css"');
    expect(doc).not.toContain('src="app.js"');
    expect(doc.match(/window.ready=true/g)).toHaveLength(1);
  });
  it("monta HTML com CSS e JavaScript dos outros artefatos", () => {
    const doc = buildPreviewDocument([
      code("html", "index.html", "<main class=\"p-4\">Olá</main>"),
      code("css", "styles.css", "main { color: red; }"),
      code("javascript", "app.js", "document.body.dataset.ready = 'true';"),
    ], 0);
    expect(doc).toContain("<style>main { color: red; }</style>");
    expect(doc).toContain("document.body.dataset.ready = 'true';");
    expect(doc).toContain("cdn.tailwindcss.com");
  });

  it("reconhece SVG como conteúdo visualizável", () => {
    expect(canPreview(code("svg", "icone.svg", "<svg viewBox=\"0 0 24 24\"></svg>"))).toBe(true);
    expect(buildPreviewDocument([code("svg", "icone.svg", "<svg viewBox=\"0 0 24 24\"></svg>")], 0)).toContain("place-items:center");
  });
});

describe("perguntas clicáveis", () => {
  it("lê o bloco no formato de lista ensinado no prompt", () => {
    expect(parseQuestions('[{"question":"Qual estilo?","options":["Moderno","Minimalista"]}]'))
      .toEqual([{ question: "Qual estilo?", options: ["Moderno", "Minimalista"] }]);
  });

  it("lê o bloco embrulhado em questions", () => {
    expect(parseQuestions('{"questions":[{"question":"Qual estilo?","options":["Moderno","Retrô"]}]}'))
      .toEqual([{ question: "Qual estilo?", options: ["Moderno", "Retrô"] }]);
  });

  it("ignora pergunta com menos de duas opções", () => {
    expect(parseQuestions('[{"question":"Qual estilo?","options":["Moderno"]}]')).toEqual([]);
  });
});
