
import React, { useState, useRef, useEffect } from 'react';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

import CodeEditor from './editor/CodeEditor';
import ConsoleOutput from './console/ConsoleOutput';
import GamePreview from './preview/GamePreview';
import Explorer from './studio/Explorer';
import Properties from './studio/Properties';
import Viewport from './studio/Viewport';
import Toolbox from './studio/Toolbox';
import PlayControls from './studio/PlayControls';
import type { Piece, Tool } from './studio/types';
import FileExplorer from './fileExplorer/FileExplorer';
import { Button } from '@/components/ui/button';
import { Settings, Maximize2, Minimize2, Code, Folder } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Project } from '@/services/ProjectService';
import { luaService } from '@/services/LuaService';
import { exportToRbxlx } from '@/services/ExportService';
import { ScriptRuntime } from '@/services/ScriptRuntime';

// Dados salvos no navegador podem estar corrompidos ou adulterados: valida
// tudo que volta do localStorage antes de usar (tipo, cor, numeros, tamanhos).
const PIECE_KINDS = ['Part', 'SpawnLocation', 'Script', 'Model'];
const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const sanitizePiece = (raw: unknown, index: number): Piece | null => {
  if (!raw || typeof raw !== 'object') return null;
  const piece = raw as Record<string, unknown>;
  const kind = typeof piece.kind === 'string' && PIECE_KINDS.includes(piece.kind) ? piece.kind : 'Part';
  return {
    id: typeof piece.id === 'string' && piece.id ? piece.id.slice(0, 80) : `piece-${index}`,
    name: typeof piece.name === 'string' && piece.name ? piece.name.slice(0, 80) : kind,
    kind,
    color: typeof piece.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(piece.color) ? piece.color : '#a3a2a5',
    anchored: piece.anchored === true,
    x: clamp(piece.x, -10000, 10000, 20),
    y: clamp(piece.y, -10000, 10000, 20),
    width: clamp(piece.width, 16, 5000, 80),
    height: clamp(piece.height, 16, 5000, 50),
    rotation: clamp(piece.rotation, -360, 360, 0),
    script: kind === 'Script' && typeof piece.script === 'string' ? piece.script.slice(0, 20000) : undefined,
  };
};
const sanitizePieces = (raw: unknown): Piece[] =>
  Array.isArray(raw)
    ? raw.slice(0, 500).map(sanitizePiece).filter((piece): piece is Piece => piece !== null)
    : [];
const readSavedProjects = (): Record<string, { name: string; pieces: Piece[] }> => {
  try {
    const parsed = JSON.parse(localStorage.getItem('doomengineide:projects') || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, { name: string; pieces: Piece[] }> = {};
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (['__proto__', 'constructor', 'prototype'].includes(name)) continue;
      const pieces = sanitizePieces((value as { pieces?: unknown })?.pieces);
      if (pieces.length) clean[name.slice(0, 80)] = { name: name.slice(0, 80), pieces };
    }
    return clean;
  } catch {
    return {};
  }
};

interface IDEProps {
  currentProject: Project | null;
  currentCode: string;
  setCurrentCode: (code: string) => void;
  isRunning: boolean;
  runCode: () => void;
  saveProject: () => void;
  addConsoleMessage?: (type: 'info' | 'error' | 'warning', message: string) => void; consoleMessages: {type: 'info' | 'error' | 'warning', message: string}[];
  onCanvasRef: (ref: HTMLCanvasElement | null) => void;
}

const IDE = ({
  currentProject,
  currentCode,
  setCurrentCode,
  isRunning,
  runCode,
  saveProject,
  consoleMessages, addConsoleMessage,
  onCanvasRef
}: IDEProps) => {
  // Estado para controlar o layout dos painéis
  const [filePanelCollapsed, setFilePanelCollapsed] = useState(false);
  const [pieces, setPieces] = useState<Piece[]>(() => { try { const saved = localStorage.getItem('doomengine-pieces'); const parsed = saved ? JSON.parse(saved) : null; if (Array.isArray(parsed)) return sanitizePieces(parsed); } catch { /* pecas iniciais */ } return [
    { id: 'baseplate', name: 'Baseplate', kind: 'Part', color: '#5b8c5a', anchored: true, x: 10, y: 230, width: 300, height: 50 },
    { id: 'spawnlocation', name: 'SpawnLocation', kind: 'SpawnLocation', color: '#c8c8c8', anchored: true, x: 120, y: 170, width: 80, height: 60 },
  ]; })
  const [selectedId, setSelectedId] = useState<string | null>('baseplate');
  const [playing, setPlaying] = useState(false);
  const piecesRef = useRef<Piece[]>([]);
  const runtimeRef = useRef<ScriptRuntime | null>(null);
  const snapshotRef = useRef<Piece[] | null>(null);
  const [tool, setTool] = useState<Tool>('Selecionar');
  const [view, setView] = useState<'studio' | 'codigo'>('studio');
  useEffect(() => { piecesRef.current = pieces; try { localStorage.setItem('doomengine-pieces', JSON.stringify(pieces)); } catch {} }, [pieces]);
  useEffect(() => {
    const onCloudPieces = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!Array.isArray(detail)) return;
      const clean = sanitizePieces(detail);
      setPieces(clean); setSelectedId(clean[0]?.id ?? null);
    };
    window.addEventListener('doomengine:cloud-pieces', onCloudPieces);
    return () => window.removeEventListener('doomengine:cloud-pieces', onCloudPieces);
  }, []);
  const selectedPiece = pieces.find((piece) => piece.id === selectedId) ?? null;
  const addPiece = (type: string) => { if (pieces.length >= 500) { log('Limite de 500 pecas atingido.'); return; }
    const kind = type === 'Spawn' ? 'SpawnLocation' : type;
    const count = pieces.filter((piece) => piece.name.startsWith(kind)).length;
    const colors: Record<string, string> = { Part: '#a3a2a5', SpawnLocation: '#c8c8c8', Script: '#7a5fd0', Model: '#4a90d9' };
    const piece: Piece = {
      id: kind.toLowerCase() + '-' + Date.now(),
      name: count === 0 ? kind : kind + (count + 1),
      kind, color: colors[kind] ?? '#a3a2a5', anchored: false,
      x: 20 + ((pieces.length * 30) % 180), y: 30 + ((pieces.length * 24) % 120),
      width: 80, height: 50, rotation: 0, script: kind === 'Script' ? 'local bloco = workspace:FindFirstChild("Part")\nprint("Ola do Script!")\nif bloco then\n  bloco.Touched:Connect(function(hit)\n    bloco.Color = Color3.fromRGB(255, 0, 0)\n    print("Tocou no bloco!")\n  end)\nend' : undefined,
    };
    setPieces((prev) => [...prev, piece]);
    setSelectedId(piece.id);
  };
  const updatePiece = (updated: Piece) => setPieces((prev) => prev.map((piece) => (piece.id === updated.id ? updated : piece)));
  const deleteSelectedPiece = () => {
    if (!selectedPiece) return;
    setPieces((prev) => prev.filter((piece) => piece.id !== selectedPiece.id));
    setSelectedId(null);
    log('Peca apagada: ' + selectedPiece.name);
  };
  const exportRbxlx = () => {
    exportToRbxlx(projectName.trim() || 'doomengine-place', pieces.map((piece) => ({
      name: piece.name,
      className: piece.kind,
      color: piece.color,
      anchored: piece.anchored,
      x: piece.x,
      y: piece.y,
      width: piece.width,
      height: piece.height,
      rotation: piece.rotation ?? 0,
      script: piece.script,
    })));
    log('Exportado .rbxlx com ' + pieces.length + ' peca(s)');
  };

  const log = (message: string) => addConsoleMessage?.('info', message); const startPlay = () => {
    snapshotRef.current = piecesRef.current;
    setPlaying(true);
    log('Play iniciado - WASD/setas para andar, Espaco para pular');
    const runtime = new ScriptRuntime({
      log,
      getPieces: () => piecesRef.current,
      updatePiece: (id, patch) => setPieces((prev) => { const next = prev.map((piece) => (piece.id === id ? { ...piece, ...patch } : piece)); piecesRef.current = next; return next; }),
      addPiece: (piece) => setPieces((prev) => { const next = [...prev, piece]; piecesRef.current = next; return next; }),
      removePiece: (id) => setPieces((prev) => { const next = prev.filter((piece) => piece.id !== id); piecesRef.current = next; return next; }),
    });
    runtimeRef.current = runtime;
    piecesRef.current.filter((piece) => piece.kind === 'Script').forEach((piece) => runtime.runScript(piece));
  };
  const stopPlay = () => {
    runtimeRef.current?.dispose();
    runtimeRef.current = null;
    setPlaying(false);
    if (snapshotRef.current) { setPieces(snapshotRef.current); piecesRef.current = snapshotRef.current; snapshotRef.current = null; }
    log('Play parado - lugar restaurado como estava antes do Play');
  };
  const saveNamedProject = () => { const name = projectName.trim().slice(0, 80); if (!name || ['__proto__', 'constructor', 'prototype'].includes(name)) { log('Digite um nome valido para salvar o projeto'); return; } try { const all = readSavedProjects(); if (!(name in all) && Object.keys(all).length >= 50) { log('Limite de 50 projetos neste navegador atingido.'); return; } all[name] = { name, pieces: sanitizePieces(pieces) }; localStorage.setItem('doomengineide:projects', JSON.stringify(all)); setSavedProjects(Object.keys(all)); log('Projeto salvo: ' + name); } catch { log('Erro ao salvar projeto'); } }; const openNamedProject = (name: string) => { if (!name) return; const proj = readSavedProjects()[name]; if (proj) { setPieces(proj.pieces); setSelectedId(proj.pieces[0]?.id ?? null); setProjectName(name); setPlaying(false); log('Projeto aberto: ' + name); } else { log('Erro ao abrir projeto'); } }; const [explorerOpen, setExplorerOpen] = useState(true); const [propertiesOpen, setPropertiesOpen] = useState(true); const [projectName, setProjectName] = useState(''); const [savedProjects, setSavedProjects] = useState<string[]>(() => Object.keys(readSavedProjects())); const [consolePanelCollapsed, setConsolePanelCollapsed] = useState(false);
  const [previewPanelCollapsed, setPreviewPanelCollapsed] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Inicializar o Lua runtime
  useEffect(() => {
    if (canvasRef.current) {
      luaService.setCanvas(canvasRef.current);
      onCanvasRef(canvasRef.current);
    }
    
    return () => {
      onCanvasRef(null);
    };
  }, [canvasRef.current, onCanvasRef]);
  
  // Manipuladores para alternar o estado de colapso dos painéis
  const toggleFilePanel = () => {
    setFilePanelCollapsed(!filePanelCollapsed);
    setTimeout(saveLayout, 100);
  };

  const toggleConsolePanel = () => {
    setConsolePanelCollapsed(!consolePanelCollapsed);
    setTimeout(saveLayout, 100);
  };

  const togglePreviewPanel = () => {
    setPreviewPanelCollapsed(!previewPanelCollapsed);
    setTimeout(saveLayout, 100);
  };
  
  // Salvar configurações de layout
  const saveLayout = () => {
    const layout = {
      filePanelCollapsed,
      consolePanelCollapsed,
      previewPanelCollapsed
    };
    localStorage.setItem('doomengine-layout', JSON.stringify(layout));
  };
  
  // Carregar configurações de layout
  React.useEffect(() => {
    const savedLayout = localStorage.getItem('doomengine-layout');
    if (savedLayout) {
      try {
        const layout = JSON.parse(savedLayout);
        setFilePanelCollapsed(layout.filePanelCollapsed === true);
        setConsolePanelCollapsed(layout.consolePanelCollapsed === true);
        setPreviewPanelCollapsed(layout.previewPanelCollapsed === true);
      } catch (e) {
      }
    }
  }, []);

  // Função para lidar com a seleção de arquivo
  const handleFileSelect = (content: string) => {
    setCurrentCode(content);
  };

  // Função para formatar logs do console
  const formattedLogs = consoleMessages.map((msg, idx) => ({
    id: idx,
    type: msg.type,
    message: msg.message,
    timestamp: new Date()
  }));

  return (
    <div className="h-full min-h-0 w-full flex flex-col">
      <div className="flex items-center gap-1 border-b border-border bg-background px-2 py-1" role="tablist" aria-label="Área da IDE">
        {([['studio', 'Studio'], ['codigo', 'Código']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}
            className={`rounded px-3 py-1 text-sm font-medium ${view === id ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-200'}`}>
            {label}
          </button>
        ))}
        <span className="ml-2 hidden text-xs text-zinc-400 sm:inline">{view === 'studio' ? 'Monte o jogo: Toolbox, Explorer, Viewport e Properties' : 'Editor Lua, console e prévia'}</span>
      </div>
      <div className={view === 'codigo' ? 'flex flex-1 min-h-0' : 'hidden'}>
      <ResizablePanelGroup direction="horizontal" className="flex-1 min-h-0">
        <ResizablePanel 
          defaultSize={20} 
          minSize={filePanelCollapsed ? 0 : 15} 
          maxSize={filePanelCollapsed ? 0 : 30}
          collapsible={true}
          collapsedSize={0}
          className="transition-all duration-300"
        >
          <div className="h-full flex flex-col">
            <div className="bg-muted/20 border-b flex items-center justify-between py-1 px-2">
              <span className="text-xs font-medium">Arquivos</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6" 
                      onClick={toggleFilePanel}
                    >
                      {filePanelCollapsed ? <Folder className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{filePanelCollapsed ? 'Expandir' : 'Minimizar'}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex-1 overflow-hidden">
              <FileExplorer 
                currentProject={currentProject} 
                onFileSelect={handleFileSelect} 
              />
            </div>
          </div>
        </ResizablePanel>

        {!filePanelCollapsed && <ResizableHandle withHandle />}

        <ResizablePanel defaultSize={45} minSize={30} className="transition-all duration-300">
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel 
              defaultSize={consolePanelCollapsed ? 100 : 70} 
              minSize={30}
              className="transition-all duration-300"
            >
              <div className="h-full flex flex-col">
                <div className="bg-muted/20 border-b flex items-center justify-between py-1 px-2">
                  <span className="text-xs font-medium">Código</span>
                  <div className="flex items-center gap-1">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6">
                            <Settings className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Configurações do editor</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                <div className="flex-1 overflow-hidden">
                  <CodeEditor 
                    code={currentCode}
                    onCodeChange={setCurrentCode}
                  />
                </div>
              </div>
            </ResizablePanel>

            {!consolePanelCollapsed && <ResizableHandle withHandle />}

            {!consolePanelCollapsed && (
              <ResizablePanel 
                defaultSize={30} 
                minSize={0} 
                collapsible={true}
                className="transition-all duration-300"
              >
                <div className="h-full flex flex-col">
                  <div className="bg-muted/20 border-b flex items-center justify-between py-1 px-2">
                    <span className="text-xs font-medium">Console</span>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6" 
                            onClick={toggleConsolePanel}
                          >
                            <Minimize2 className="h-3.5 w-3.5" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Minimizar</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <ConsoleOutput logs={formattedLogs} />
                  </div>
                </div>
              </ResizablePanel>
            )}
            
            {consolePanelCollapsed && (
              <div className="h-8 border-t flex items-center justify-center">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 text-xs" 
                  onClick={toggleConsolePanel}
                >
                  Mostrar console <Code className="ml-1 h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </ResizablePanelGroup>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel 
          defaultSize={35} 
          minSize={previewPanelCollapsed ? 0 : 30} 
          maxSize={previewPanelCollapsed ? 0 : 50}
          collapsible={true}
          collapsedSize={0}
          className="transition-all duration-300"
        >
          <div className="h-full flex flex-col">
            <div className="bg-muted/20 border-b flex items-center justify-between py-1 px-2">
              <span className="text-xs font-medium">Visualização do jogo</span>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6" 
                      onClick={togglePreviewPanel}
                    >
                      {previewPanelCollapsed ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>{previewPanelCollapsed ? 'Expandir' : 'Minimizar'}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex-1 overflow-hidden">
              <GamePreview 
                onCanvasRef={ref => {
                  canvasRef.current = ref;
                  onCanvasRef(ref);
                }} 
                isRunning={isRunning}
                onRefresh={runCode}
              />
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
      </div>
      <section className={view === 'studio' ? 'flex flex-1 min-h-0 flex-col overflow-hidden bg-background' : 'hidden'}>
        <div className="flex flex-wrap items-center gap-1.5 px-2 pt-1.5" role='toolbar' aria-label='Ferramentas'>            {(['Selecionar', 'Mover', 'Girar', 'Escalar'] as Tool[]).map((t) => (              <button key={t} type='button' aria-pressed={tool === t} onClick={() => setTool(t)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #333', background: tool === t ? '#2563eb' : '#1a1a1a', color: '#fff', cursor: 'pointer' }}>{t}</button>            ))}          <PlayControls playing={playing} onPlay={startPlay} onStop={stopPlay} /></div><div className="flex flex-wrap items-center gap-2 px-3 py-1"><input aria-label="Nome do projeto" placeholder="Nome do projeto" value={projectName} onChange={(e) => setProjectName(e.target.value)} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100" /><button type="button" onClick={saveNamedProject} className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-100">Salvar projeto</button><button type="button" onClick={exportRbxlx} className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-100">Exportar .rbxlx</button><button type="button" onClick={deleteSelectedPiece} disabled={!selectedPiece} className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-100 disabled:opacity-40">Apagar peça</button><select aria-label="Abrir projeto salvo" value="" onChange={(e) => openNamedProject(e.target.value)} className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"><option value="">Abrir projeto...</option>{savedProjects.map((name) => <option key={name} value={name}>{name}</option>)}</select><button type="button" aria-expanded={explorerOpen} onClick={() => setExplorerOpen(!explorerOpen)} className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-100">{explorerOpen ? 'Recolher Explorer' : 'Mostrar Explorer'}</button><button type="button" aria-expanded={propertiesOpen} onClick={() => setPropertiesOpen(!propertiesOpen)} className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-100">{propertiesOpen ? 'Recolher Properties' : 'Mostrar Properties'}</button></div>
        <div className="flex flex-1 min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
          <Toolbox onAdd={addPiece} className="order-2 w-full shrink-0 lg:order-1 lg:w-[180px] lg:overflow-y-auto" />
          {explorerOpen && <Explorer pieces={pieces} selectedId={selectedId} onSelect={setSelectedId} className="order-3 w-full shrink-0 lg:order-2 lg:w-[190px]" />}
          <Viewport pieces={pieces} selectedId={selectedId} onSelect={setSelectedId} playing={playing} tool={tool} onChange={updatePiece} onTouch={(id) => runtimeRef.current?.fireTouched(id)} className="order-1 h-[46dvh] w-full shrink-0 lg:order-3 lg:h-auto lg:w-auto lg:flex-1" />
          {propertiesOpen && <Properties piece={selectedPiece} onChange={updatePiece} className="order-4 w-full shrink-0 lg:w-[220px]" />}
        </div>
      </section>
    </div>
  );
};

export default IDE;
