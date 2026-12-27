import { useRef } from 'react';
import type { KeyboardEvent, UIEvent } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface CodeEditorProps {
  code: string;
  onCodeChange: (code: string) => void;
}

const CodeEditor = ({ code, onCodeChange }: CodeEditorProps) => {
  const gutterRef = useRef<HTMLDivElement>(null);
  const lineCount = code.split('\n').length;

  const handleScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const textarea = e.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const next = (code.slice(0, start) + '  ' + code.slice(end)).slice(0, 200000);
    onCodeChange(next);
    requestAnimationFrame(() => {
      textarea.selectionStart = textarea.selectionEnd = start + 2;
    });
  };

  return (
    <Card className="h-full flex flex-col bg-editor-bg border-border">
      <CardHeader className="pb-2 flex-shrink-0">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <div className="w-2 h-2 bg-primary rounded-full"></div>
          main.lua
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden">
        <div className="flex h-full bg-editor-bg font-mono text-sm">
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="flex-shrink-0 overflow-hidden select-none text-right py-4 bg-editor-bg"
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i} className="leading-6 px-3 text-muted-foreground/60">
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            value={code}
            onChange={(e) => onCodeChange(e.target.value.slice(0, 200000))}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder='print("Ola, DoomEngine!")'
            className="flex-1 h-full bg-editor-bg font-mono text-sm leading-6 text-foreground py-4 pr-4 pl-2 outline-none resize-none whitespace-pre overflow-auto"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default CodeEditor;
