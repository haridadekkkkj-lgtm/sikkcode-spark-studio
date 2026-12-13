import { Check, LoaderCircle } from "lucide-react";

export function Activity({ active, site, image }: { active: number; site: boolean; image: boolean }) {
  const steps = image
    ? ["Entendendo a imagem", "Enviando ao modelo escolhido", "Conferindo o arquivo"]
    : site
      ? ["Entendendo o pedido", "Buscando referências e imagens", "Criando o design", "Escrevendo os arquivos", "Conferindo o conjunto"]
      : ["Entendendo o pedido", "Consultando o que for necessário", "Escrevendo a resposta"];
  return (
    <div aria-label="Etapas do trabalho" className="mb-4 w-full max-w-md rounded-xl border border-border bg-panel px-4 py-3">
      <div className="mb-2 text-xs font-medium text-foreground">Trabalhando agora</div>
      <ol className="space-y-1.5">
        {steps.map((step, index) => {
          const done = index < active;
          const current = index === Math.min(active, steps.length - 1);
          return <li key={step} className={`flex items-center gap-2 text-xs ${done || current ? "text-foreground" : "text-subtle"}`}>
            <span className="grid h-4 w-4 place-items-center">{done ? <Check size={13} strokeWidth={1.5} /> : current ? <LoaderCircle size={13} strokeWidth={1.5} className="animate-spin" /> : <span className="h-px w-2 bg-border" />}</span>
            {step}
          </li>;
        })}
      </ol>
    </div>
  );
}
