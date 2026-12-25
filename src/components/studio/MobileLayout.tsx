import { useState, type ReactNode } from "react";

type Tool = "Selecionar" | "Mover" | "Girar" | "Escalar";

interface MobileLayoutProps {
  viewport: ReactNode;
  properties: ReactNode;
  explorer: ReactNode;
  toolbox: ReactNode;
  playing: boolean;
  onTogglePlay?: () => void;
}

const TOOLS: { name: Tool; icon: string }[] = [
  { name: "Selecionar", icon: "↖" },
  { name: "Mover", icon: "✥" },
  { name: "Girar", icon: "⟳" },
  { name: "Escalar", icon: "⤢" },
];

export function MobileLayout({ viewport, properties, explorer, toolbox, playing, onTogglePlay }: MobileLayoutProps) {
  const [activeTool, setActiveTool] = useState<Tool>("Mover");
  return (
    <section className="flex min-h-[100dvh] w-full flex-col overflow-y-auto bg-[#111827] text-white" aria-label="Studio mobile">
      <header className="sticky top-0 z-20 flex shrink-0 items-center justify-between gap-3 bg-[#0b1220] px-4 py-3 shadow-lg shadow-black/30">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-xl" aria-hidden="true">☰</span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold leading-tight">Meu Mundo</h2>
            <p className="text-xs text-slate-400">Studio</p>
          </div>
        </div>
        <button type="button" onClick={onTogglePlay} aria-pressed={playing} className="shrink-0 rounded-full bg-teal-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-md shadow-teal-500/30 transition hover:bg-teal-300 active:scale-95">
          {playing ? "■ Parar" : "▶ Testar"}
        </button>
      </header>
      <div className="relative h-[48dvh] min-h-[340px] w-full shrink-0 overflow-hidden bg-black [&>*]:h-full [&>*]:w-full" aria-label="Viewport">{viewport}</div>
      <section className="max-h-[36dvh] shrink-0 overflow-y-auto border-t border-white/10 bg-[#1f2937] [&>*]:min-h-full" aria-label="Propriedades">{properties}</section>
      <nav className="grid shrink-0 grid-cols-4 gap-2 bg-[#0b1220] px-3 py-3" aria-label="Ferramentas de transformação">
        {TOOLS.map((tool) => {
          const active = tool.name === activeTool;
          return (
            <button key={tool.name} type="button" onClick={() => setActiveTool(tool.name)} aria-pressed={active} className={active ? "flex flex-col items-center gap-1 rounded-2xl bg-teal-400 px-1 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-teal-500/30" : "flex flex-col items-center gap-1 rounded-2xl bg-white/10 px-1 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-white/20 active:scale-95"}>
              <span className="text-lg leading-none" aria-hidden="true">{tool.icon}</span>
              {tool.name}
            </button>
          );
        })}
      </nav>
      <section className="min-h-[240px] shrink-0 overflow-y-auto border-t border-white/10 bg-[#111827] [&>*]:min-h-full" aria-label="Explorer">{explorer}</section>
      <section className="min-h-[240px] shrink-0 overflow-y-auto border-t border-white/10 bg-[#0f172a] pb-6 [&>*]:min-h-full" aria-label="Toolbox">{toolbox}</section>
    </section>
  );
}

export default MobileLayout;
