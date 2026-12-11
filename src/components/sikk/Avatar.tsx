import { Terminal } from "lucide-react";

export function AiAvatar({ src, size = 28 }: { src: string; size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="grid shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-panel-2 text-muted-foreground">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Terminal size={size * 0.55} strokeWidth={1.5} />}
    </div>
  );
}
export function UserAvatar({ src, name, size = 28 }: { src: string; name: string; size?: number }) {
  return (
    <div style={{ width: size, height: size }} className="grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-panel-2 text-xs font-medium text-foreground">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : (name.trim()[0] ?? "U").toUpperCase()}
    </div>
  );
}
export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-border bg-panel-2 px-1 font-mono text-[11px] text-muted-foreground">{children}</kbd>;
}
