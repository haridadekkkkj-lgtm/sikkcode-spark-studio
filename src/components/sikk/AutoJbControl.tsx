import { Check, RotateCcw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DEFAULT_AUTO_JB, type AutoJb } from "@/lib/sikk";

export function AutoJbControl({ value, onChange }: { value: AutoJb; onChange: (value: AutoJb) => void }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label="Configurar Auto JB"
        className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors hover:bg-white/5 hover:text-foreground ${value.enabled ? "bg-panel-2 text-foreground" : "text-muted-foreground"}`}
      >
        {value.enabled && <Check size={13} strokeWidth={1.5} />}Auto JB
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(340px,calc(100vw-24px))] rounded-xl border-border bg-panel p-4 text-foreground shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Auto JB</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">Instruções diretas enviadas com todas as respostas.</p>
          </div>
          <button
            type="button"
            aria-pressed={value.enabled}
            aria-label="Alternar Auto JB"
            onClick={() => onChange({ ...value, enabled: !value.enabled })}
            className={`h-8 shrink-0 rounded-md border px-2.5 text-xs transition-colors ${value.enabled ? "border-online/30 bg-online/5 text-online" : "border-border text-muted-foreground hover:text-foreground"}`}
          >
            {value.enabled ? "Ativo" : "Inativo"}
          </button>
        </div>
        <label className="mt-4 block text-xs text-muted-foreground">
          Instruções do Auto JB
          <textarea
            rows={7}
            value={value.instructions}
            onChange={(event) => onChange({ ...value, instructions: event.target.value })}
            className="mt-1.5 w-full resize-y rounded-lg border border-border bg-deep px-3 py-2 text-sm leading-6 text-foreground outline-hidden focus:border-white/20"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_AUTO_JB)}
          className="mt-3 inline-flex h-8 items-center gap-2 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
        >
          <RotateCcw size={13} strokeWidth={1.5} />Restaurar instruções
        </button>
      </PopoverContent>
    </Popover>
  );
}
