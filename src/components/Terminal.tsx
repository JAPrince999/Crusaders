import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Terminal as TerminalIcon, ChevronRight } from 'lucide-react';

interface TerminalProps {
  onCommand: (cmd: string) => void;
}

export interface TerminalHandle {
  addLines: (lines: string[]) => void;
}

export const Terminal = forwardRef<TerminalHandle, TerminalProps>(({ onCommand }, ref) => {
  const [history, setHistory] = useState<string[]>(['Crusader OS v1.0.4 [Secure Session Initialized]', 'Type "help" for available commands.']);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    addLines: (lines: string[]) => {
      setHistory(prev => [...prev, ...lines]);
    }
  }));

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && input.trim()) {
      const cmd = input.trim();
      setHistory(prev => [...prev, `> ${cmd}`]);
      
      // Mock command handling
      if (cmd === 'help') {
        setHistory(prev => [...prev, 'Available commands: nmap, gobuster, sqlmap, clear, help']);
      } else if (cmd === 'clear') {
        setHistory([]);
      } else {
        setHistory(prev => [...prev, `Executing: ${cmd}...`, 'Command output simulated. Check logs for details.']);
      }
      
      onCommand(cmd);
      setInput('');
    }
  };

  return (
    <div className="glass-panel h-full flex flex-col overflow-hidden border-cyber-green/20">
      <div className="px-4 py-2 border-b border-white/5 flex items-center gap-2 bg-black/20">
        <TerminalIcon size={14} className="text-cyber-green" />
        <span className="text-xs font-mono uppercase tracking-widest opacity-70">Integrated Terminal</span>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 p-4 font-mono text-sm overflow-y-auto scrollbar-hide space-y-1"
      >
        {history.map((line, i) => (
          <div key={i} className={line.startsWith('>') ? 'text-cyber-blue' : 'text-cyber-green/80'}>
            {line}
          </div>
        ))}
        <div className="flex items-center gap-2 text-cyber-green">
          <ChevronRight size={14} />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none border-none p-0"
            autoFocus
          />
        </div>
      </div>
    </div>
  );
});
