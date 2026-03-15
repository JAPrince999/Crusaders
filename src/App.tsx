import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Shield, 
  LayoutDashboard, 
  Terminal as TerminalIcon, 
  History, 
  FileText, 
  Settings, 
  Maximize2, 
  Minimize2,
  Download,
  PlusCircle,
  AlertTriangle,
  Activity
} from 'lucide-react';
import { Terminal, TerminalHandle } from './components/Terminal';
import { Chat } from './components/Chat';
import { Timeline } from './components/Timeline';
import { TimelineEvent, ChatMessage, SessionState } from './types';
import { analyzeScreenshot, chatWithAI } from './services/gemini';
import { generateReport, generateReconPDF } from './components/ReportGenerator';
import { generateReconPlan, generateReconReport, simulateScanStep, runLiveWebRecon, AnalysisEngine } from './services/reconService';
import { ReconPanel } from './components/ReconPanel';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Play, CheckCircle, FileSearch, Loader2, X as XIcon, Globe } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<SessionState>({
    timeline: [],
    chat: [],
    isCompact: new URLSearchParams(window.location.search).get('mode') === 'compact',
    recon: {
      target: '',
      status: 'idle',
      mode: 'simulated',
      engine: 'gemini'
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'terminal' | 'timeline' | 'recon'>('dashboard');
  const terminalRef = useRef<TerminalHandle>(null);

  const startRecon = async (target: string, mode: 'simulated' | 'live', engine: AnalysisEngine) => {
    if (!target) return;
    setState(prev => ({ ...prev, recon: { ...prev.recon, target, status: 'generating_plan', mode, engine } }));
    addTimelineEvent('note', `Initializing ${mode} recon for: ${target} using ${engine}`);
    
    try {
      const plan = await generateReconPlan(target);
      setState(prev => ({ ...prev, recon: { ...prev.recon, status: 'awaiting_permission', plan } }));
      addTimelineEvent('note', 'Recon plan generated. Awaiting user permission.');
    } catch (error) {
      console.error("Recon Plan Error:", error);
      setState(prev => ({ ...prev, recon: { ...prev.recon, status: 'idle' } }));
    }
  };

  const executeRecon = async () => {
    const { target, plan, mode, engine } = state.recon;
    if (!target || !plan) return;

    setState(prev => ({ ...prev, recon: { ...prev.recon, status: 'scanning' } }));
    addTimelineEvent('note', `Executing ${mode} recon scan...`);
    
    const scanLogs: string[] = [];

    if (mode === 'live') {
      terminalRef.current?.addLines([`> Initiating live web reconnaissance for ${target}...`]);
      const logs = await runLiveWebRecon(target);
      terminalRef.current?.addLines(logs);
      scanLogs.push(...logs);
    } else {
      // Extract commands from plan (simple heuristic: lines starting with nmap, gobuster, etc.)
      const commands = plan.split('\n')
        .map(line => line.trim())
        .filter(line => line.startsWith('nmap') || line.startsWith('gobuster') || line.startsWith('nikto') || line.includes('scan'));

      for (const cmd of commands) {
        terminalRef.current?.addLines([`> ${cmd}`, `Running automated scan step...`]);
        await new Promise(r => setTimeout(r, 2000)); // Simulate time
        const output = simulateScanStep(cmd);
        terminalRef.current?.addLines(output);
        scanLogs.push(...output);
      }
    }

    addTimelineEvent('note', 'Scan complete. Generating report...');
    try {
      const report = await generateReconReport(target, scanLogs, engine);
      setState(prev => ({ ...prev, recon: { ...prev.recon, status: 'completed', report } }));
      addTimelineEvent('finding', 'Auto-Recon Report Generated', report.substring(0, 100) + '...');
    } catch (error) {
      console.error("Recon Report Error:", error);
      setState(prev => ({ ...prev, recon: { ...prev.recon, status: 'idle' } }));
    }
  };

  // Handle pop-out window
  const handlePopOut = () => {
    const width = 350;
    const height = 600;
    const left = window.screen.width - width - 50;
    const top = 100;
    
    window.open(
      window.location.origin + '?mode=compact',
      'CrusaderPopOut',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=no,status=no,location=no,toolbar=no,menubar=no`
    );
  };

  const addTimelineEvent = useCallback((type: TimelineEvent['type'], content: string, details?: string) => {
    const newEvent: TimelineEvent = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      type,
      content,
      details,
    };
    setState(prev => ({
      ...prev,
      timeline: [...prev.timeline, newEvent]
    }));
  }, []);

  const handleSendMessage = async (text: string, image?: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text || (image ? "Analyze this screenshot." : ""),
      timestamp: new Date(),
      image,
    };

    setState(prev => ({
      ...prev,
      chat: [...prev.chat, userMsg]
    }));

    setIsLoading(true);

    try {
      let responseText = "";
      if (image) {
        addTimelineEvent('finding', 'Screenshot submitted for analysis', text);
        responseText = await analyzeScreenshot(image, text || "Analyze this screenshot for security risks, terminal commands, or interesting findings.");
      } else {
        const history = state.chat.slice(-10).map(m => ({ role: m.role, content: m.content }));
        responseText = await chatWithAI(text, history);
      }

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date(),
      };

      setState(prev => ({
        ...prev,
        chat: [...prev.chat, assistantMsg]
      }));

      // Extract potential findings or warnings from AI response
      if (responseText.toLowerCase().includes('warning') || responseText.toLowerCase().includes('vulnerability')) {
        addTimelineEvent('warning', 'AI detected potential security risk', responseText.substring(0, 100) + '...');
      }

    } catch (error) {
      console.error("AI Error:", error);
      addTimelineEvent('warning', 'AI Service Error', 'Failed to communicate with Gemini API.');
      
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "⚠️ **AI Service Error**: I'm having trouble connecting to my neural network. Please check your connection or try again in a moment.",
        timestamp: new Date(),
      };

      setState(prev => ({
        ...prev,
        chat: [...prev.chat, errorMsg]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleTerminalCommand = (cmd: string) => {
    addTimelineEvent('command', `Executed: ${cmd}`);
  };

  const handleExportReport = () => {
    addTimelineEvent('note', 'Generating session report...');
    generateReport(state.timeline, state.chat, state.recon.report);
  };

  const handleDownloadReconReport = () => {
    if (state.recon.target && state.recon.report) {
      addTimelineEvent('note', `Downloading recon report for ${state.recon.target}...`);
      generateReconPDF(state.recon.target, state.recon.report);
    }
  };

  // Expose clear chat to window for the Chat component to use
  useEffect(() => {
    (window as any).clearCrusaderChat = () => {
      setState(prev => ({ ...prev, chat: [] }));
      addTimelineEvent('note', 'Chat history cleared');
    };
    return () => { delete (window as any).clearCrusaderChat; };
  }, [addTimelineEvent]);

  return (
    <div className={`min-h-screen flex flex-col transition-all duration-500 bg-cyber-black ${state.isCompact ? 'items-end justify-start p-4' : 'p-6'}`}>
      {/* Header */}
      <header className={`flex items-center justify-between mb-6 transition-all ${state.isCompact ? 'w-80' : 'w-full'}`}>
        <div className="flex items-center gap-3">
          <div className={`bg-cyber-green/20 rounded-xl flex items-center justify-center border border-cyber-green/30 transition-all ${state.isCompact ? 'w-8 h-8' : 'w-10 h-10'}`}>
            <Shield className="text-cyber-green" size={state.isCompact ? 18 : 24} />
          </div>
          {!state.isCompact && (
            <div>
              <h1 className="text-xl font-mono font-bold tracking-tighter text-white">CRUSADERS</h1>
              <div className="flex items-center gap-2 text-[10px] font-mono text-cyber-green/60 uppercase tracking-widest">
                <span className="flex h-1.5 w-1.5 rounded-full bg-cyber-green animate-pulse" />
                Security Co-Pilot Active
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state.isCompact && (
            <button onClick={handleExportReport} className="cyber-button p-2" title="Export Report">
              <Download size={14} />
            </button>
          )}
          {!state.isCompact && (
            <>
              <button onClick={handlePopOut} className="cyber-button" title="Pop out as Overlay">
                <Maximize2 size={14} />
                <span className="hidden sm:inline">Pop-out</span>
              </button>
              <button onClick={handleExportReport} className="cyber-button">
                <Download size={14} />
                <span className="hidden sm:inline">Export Report</span>
              </button>
            </>
          )}
          <button 
            onClick={() => setState(prev => ({ ...prev, isCompact: !prev.isCompact }))}
            className="cyber-button p-2"
            title={state.isCompact ? "Expand View" : "Compact Mode"}
          >
            {state.isCompact ? <Minimize2 size={14} /> : <Minimize2 size={14} />}
          </button>
          {!state.isCompact && (
            <button className="cyber-button p-2">
              <Settings size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 transition-all duration-500 ${state.isCompact ? 'w-full h-full flex flex-col' : 'grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden'}`}>
        {/* Left Sidebar - Navigation & Stats (Hidden in Compact) */}
        {!state.isCompact && (
          <div className="lg:col-span-1 flex flex-col gap-4">
            <nav className="flex flex-col gap-2">
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeTab === 'dashboard' ? 'bg-cyber-green/20 text-cyber-green border border-cyber-green/30' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                <LayoutDashboard size={20} />
              </button>
              <button 
                onClick={() => setActiveTab('terminal')}
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeTab === 'terminal' ? 'bg-cyber-blue/20 text-cyber-blue border border-cyber-blue/30' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                <TerminalIcon size={20} />
              </button>
              <button 
                onClick={() => setActiveTab('timeline')}
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeTab === 'timeline' ? 'bg-cyber-red/20 text-cyber-red border border-cyber-red/30' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
              >
                <History size={20} />
              </button>
              <button 
                onClick={() => setActiveTab('recon')}
                className={`p-3 rounded-xl flex items-center justify-center transition-all ${activeTab === 'recon' ? 'bg-cyber-green/20 text-cyber-green border border-cyber-green/30' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                title="Auto-Recon"
              >
                <Globe size={20} />
              </button>
            </nav>
            
            <div className="flex-1 flex flex-col gap-4">
              <div className="glass-panel p-3 flex flex-col items-center gap-2">
                <Activity size={16} className="text-cyber-green" />
                <div className="text-[10px] font-mono uppercase opacity-50">CPU</div>
                <div className="text-xs font-mono text-cyber-green">12%</div>
              </div>
              <div className="glass-panel p-3 flex flex-col items-center gap-2">
                <AlertTriangle size={16} className="text-cyber-red" />
                <div className="text-[10px] font-mono uppercase opacity-50">Threats</div>
                <div className="text-xs font-mono text-cyber-red">{state.timeline.filter(e => e.type === 'warning').length}</div>
              </div>
            </div>
          </div>
        )}

        {/* Center - Chat & Analysis */}
        <div className={`${state.isCompact ? 'flex-1' : 'lg:col-span-7'} flex flex-col gap-6 min-h-0`}>
          <div className="flex-1 min-h-0">
            {activeTab === 'recon' && !state.isCompact ? (
              <ReconPanel 
                recon={state.recon}
                onStart={startRecon}
                onExecute={executeRecon}
                onReset={() => setState(prev => ({ ...prev, recon: { target: '', status: 'idle' } }))}
                onDownload={handleDownloadReconReport}
              />
            ) : (
              <Chat 
                messages={state.chat} 
                onSendMessage={handleSendMessage} 
                isLoading={isLoading} 
              />
            )}
          </div>
        </div>

        {/* Right Sidebar - Terminal & Timeline (Hidden in Compact) */}
        {!state.isCompact && (
          <div className="lg:col-span-4 flex flex-col gap-6 overflow-hidden">
            <div className="h-1/2 min-h-0">
              <Terminal ref={terminalRef} onCommand={handleTerminalCommand} />
            </div>
            <div className="h-1/2 min-h-0">
              <Timeline events={state.timeline} />
            </div>
          </div>
        )}
      </main>

      {/* Footer / Status Bar */}
      {!state.isCompact && (
        <footer className="mt-6 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest opacity-40">
          <div className="flex items-center gap-4">
            <span>Session: {new Date().toLocaleDateString()}</span>
            <span>Status: Operational</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Encryption: AES-256</span>
            <span>Region: US-EAST-1</span>
          </div>
        </footer>
      )}
    </div>
  );
}
