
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

interface IDEProps {
  currentProject: Project | null;
  currentCode: string;
  setCurrentCode: (code: string) => void;
  isRunning: boolean;
  runCode: () => void;
  saveProject: () => void;
  consoleMessages: {type: 'info' | 'error' | 'warning', message: string}[];
  onCanvasRef: (ref: HTMLCanvasElement | null) => void;
}

const IDE = ({
  currentProject,
  currentCode,
  setCurrentCode,
  isRunning,
  runCode,
  saveProject,
  consoleMessages,
  onCanvasRef
}: IDEProps) => {
  // Estado para controlar o layout dos painéis
  const [filePanelCollapsed, setFilePanelCollapsed] = useState(false);
  const [pieces, setPieces] = useState<Piece[]>(() => { try { const saved = localStorage.getItem('doomengine-pieces'); const parsed = saved ? JSON.parse(saved) : null; if (Array.isArray(parsed) && parsed.length) return parsed.map((piece: Piece) => ({ rotation: 0, ...piece })); } catch { /* pecas iniciais */ } return [
    { id: 'baseplate', name: 'Baseplate', kind: 'Part', color: '#5b8c5a', anchored: true, x: 10, y: 230, width: 300, height: 50 },
    { id: 'spawnlocation', name: 'SpawnLocation', kind: 'SpawnLocation', color: '#c8c8c8', anchored: true, x: 120, y: 170, width: 80, height: 60 },
  ]; })
  const [selectedId, setSelectedId] = useState<string | null>('baseplate');
  const [playing, setPlaying] = useState(false);
  const [tool, setTool] = useState<Tool>('Selecionar');
  useEffect(() => { localStorage.setItem('doomengine-pieces', JSON.stringify(pieces)); }, [pieces]);
  const selectedPiece = pieces.find((piece) => piece.id === selectedId) ?? null;
  const addPiece = (type: string) => {
    const kind = type === 'Spawn' ? 'SpawnLocation' : type;
    const count = pieces.filter((piece) => piece.name.startsWith(kind)).length;
    const colors: Record<string, string> = { Part: '#a3a2a5', SpawnLocation: '#c8c8c8', Script: '#7a5fd0', Model: '#4a90d9' };
    const piece: Piece = {
      id: kind.toLowerCase() + '-' + Date.now(),
      name: count === 0 ? kind : kind + (count + 1),
      kind, color: colors[kind] ?? '#a3a2a5', anchored: false,
      x: 20 + ((pieces.length * 30) % 180), y: 30 + ((pieces.length * 24) % 120),
      width: 80, height: 50, rotation: 0,
    };
    setPieces((prev) => [...prev, piece]);
    setSelectedId(piece.id);
  };
  const updatePiece = (updated: Piece) => setPieces((prev) => prev.map((piece) => (piece.id === updated.id ? updated : piece)));

  const [consolePanelCollapsed, setConsolePanelCollapsed] = useState(false);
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
        setFilePanelCollapsed(layout.filePanelCollapsed);
        setConsolePanelCollapsed(layout.consolePanelCollapsed);
        setPreviewPanelCollapsed(layout.previewPanelCollapsed);
      } catch (e) {
        console.error("Erro ao carregar layout:", e);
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
    <div className="h-[calc(100vh-56px)] w-full flex flex-col">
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
      <section className="h-72 shrink-0 border-t border-border bg-background flex flex-col overflow-hidden">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '6px 8px' }} role='toolbar' aria-label='Ferramentas'>            {(['Selecionar', 'Mover', 'Girar', 'Escalar'] as Tool[]).map((t) => (              <button key={t} type='button' aria-pressed={tool === t} onClick={() => setTool(t)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #333', background: tool === t ? '#2563eb' : '#1a1a1a', color: '#fff', cursor: 'pointer' }}>{t}</button>            ))}          </div>          <PlayControls playing={playing} onPlay={() => setPlaying(true)} onStop={() => setPlaying(false)} />
        <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 min-h-0">
          <Toolbox onAdd={addPiece} />
          <Explorer pieces={pieces} selectedId={selectedId} onSelect={setSelectedId} />
          <Viewport pieces={pieces} selectedId={selectedId} onSelect={setSelectedId} playing={playing} tool={tool} onChange={updatePiece} />
          <Properties piece={selectedPiece} onChange={updatePiece} />
        </div>
      </section>
    </div>
  );
};

export default IDE;
