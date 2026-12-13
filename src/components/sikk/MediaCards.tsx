import { ExternalLink, Image as ImageIcon } from "lucide-react";
import type { MediaResult } from "@/lib/sikk";

export function MediaCards({ items }: { items: MediaResult[] }) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-xl border border-border bg-panel transition-colors hover:border-white/20">
          {item.image ? <img src={item.image} alt={item.title} loading="lazy" className="aspect-video w-full border-b border-border object-cover" /> : <div className="grid aspect-video w-full place-items-center border-b border-border bg-panel-2 text-subtle"><ImageIcon size={24} strokeWidth={1.5} /></div>}
          <div className="p-3">
            <div className="mb-1 flex items-center justify-between gap-2 text-xs text-subtle"><span>{item.source}</span><ExternalLink size={13} strokeWidth={1.5} /></div>
            <div className="line-clamp-2 text-sm font-medium leading-5 text-foreground">{item.title}</div>
            {item.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{item.description}</p>}
          </div>
        </a>
      ))}
    </div>
  );
}
