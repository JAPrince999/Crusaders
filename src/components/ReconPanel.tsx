import React, { useState } from 'react';
import { Search, Play, CheckCircle, FileSearch, Loader2, X, Shield, Terminal, Activity, Download } from 'lucide-react';
import { ReconState } from '../types';
import Markdown from 'react-markdown';

interface ReconPanelProps {
  recon: ReconState;
  onStart: (target: string, mode: 'simulated' | 'live', engine: 'gemini' | 'deepseek') => void;
  onExecute: () => void;
  onReset: () => void;
  onDownload: () => void;
}

export const ReconPanel: React.FC<ReconPanelProps> = ({ recon, onStart, onExecute, onReset, onDownload }) => {
  const [targetInput, setTargetInput] = useState('');
  const [mode, setMode] = useState<'simulated' | 'live'>('simulated');
  const [engine, setEngine] = useState<'gemini' | 'deepseek'>('gemini');

  return (
    <div className="glass-panel p-6 flex flex-col gap-6 h-full border-cyber-green/10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyber-green/10 flex items-center justify-center border border-cyber-green/20">
            <Search className="text-cyber-green" size={20} />
          </div>
          <div>
            <h2 className="text-lg font-mono font-bold text-white uppercase tracking-tight">Auto-Reconnaissance</h2>
            <p className="text-xs text-gray-500 font-mono uppercase tracking-widest">{mode === 'live' ? 'Genuine Web Recon' : 'Simulated Environment'}</p>
          </div>
        </div>
        {recon.status !== 'idle' && (
          <button onClick={onReset} className="p-2 hover:bg-white/5 rounded-lg text-gray-500 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      {recon.status === 'idle' && (
        <div className="flex flex-col gap-6">
          <p className="text-sm text-gray-400 leading-relaxed">
            Specify a target web server or IP address to begin an automated reconnaissance session. 
            Choose between a high-fidelity simulation or a genuine live web scan.
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Recon Mode</label>
              <div className="flex bg-black/40 rounded-lg p-1 border border-white/5">
                <button 
                  onClick={() => setMode('simulated')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase rounded-md transition-all ${mode === 'simulated' ? 'bg-cyber-green/20 text-cyber-green' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  Simulated
                </button>
                <button 
                  onClick={() => setMode('live')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase rounded-md transition-all ${mode === 'live' ? 'bg-cyber-blue/20 text-cyber-blue' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  Live Web
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Analysis Engine</label>
              <div className="flex bg-black/40 rounded-lg p-1 border border-white/5">
                <button 
                  onClick={() => setEngine('gemini')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase rounded-md transition-all ${engine === 'gemini' ? 'bg-cyber-green/20 text-cyber-green' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  Gemini
                </button>
                <button 
                  onClick={() => setEngine('deepseek')}
                  className={`flex-1 py-1.5 text-[10px] font-mono uppercase rounded-md transition-all ${engine === 'deepseek' ? 'bg-cyber-red/20 text-cyber-red' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  DeepSeek
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="e.g. example.com"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="cyber-input flex-1"
            />
            <button 
              onClick={() => onStart(targetInput, mode, engine)}
              disabled={!targetInput}
              className="cyber-button bg-cyber-green/10 text-cyber-green border-cyber-green/20 hover:bg-cyber-green hover:text-black px-6"
            >
              <Play size={16} />
              <span>Initialize</span>
            </button>
          </div>
        </div>
      )}

      {recon.status === 'generating_plan' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-12">
          <Loader2 className="animate-spin text-cyber-green" size={32} />
          <div className="text-center">
            <div className="text-sm font-mono text-cyber-green uppercase tracking-widest animate-pulse">Generating Scan Plan</div>
            <div className="text-[10px] text-gray-500 mt-1">Analyzing target environment...</div>
          </div>
        </div>
      )}

      {recon.status === 'awaiting_permission' && (
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex items-center gap-2 text-cyber-blue">
            <Shield size={16} />
            <span className="text-xs font-mono uppercase tracking-widest">Proposed Scan Plan for {recon.target}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 bg-black/40 rounded-xl border border-white/5 scrollbar-hide">
            <div className="markdown-body prose prose-invert prose-sm max-w-none">
              <Markdown>{recon.plan}</Markdown>
            </div>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={onReset}
              className="cyber-button flex-1 border-white/10 text-gray-400 hover:bg-white/5"
            >
              Cancel
            </button>
            <button 
              onClick={onExecute}
              className="cyber-button flex-1 bg-cyber-blue/10 text-cyber-blue border-cyber-blue/20 hover:bg-cyber-blue hover:text-black"
            >
              <Terminal size={16} />
              <span>Approve & Execute</span>
            </button>
          </div>
        </div>
      )}

      {recon.status === 'scanning' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-6 py-12">
          <div className="relative">
            <div className="absolute inset-0 animate-ping rounded-full bg-cyber-blue/20" />
            <div className="relative w-16 h-16 rounded-full bg-cyber-blue/10 flex items-center justify-center border border-cyber-blue/30">
              <Activity className="text-cyber-blue animate-pulse" size={32} />
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm font-mono text-cyber-blue uppercase tracking-widest">Active Scan in Progress</div>
            <div className="text-[10px] text-gray-500 mt-1">Check terminal for real-time output</div>
          </div>
          <div className="w-full max-w-xs h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-cyber-blue animate-[shimmer_2s_infinite] w-1/2" />
          </div>
        </div>
      )}

      {recon.status === 'completed' && (
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="flex items-center gap-2 text-cyber-green">
            <CheckCircle size={16} />
            <span className="text-xs font-mono uppercase tracking-widest">Reconnaissance Report: {recon.target}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 bg-black/40 rounded-xl border border-white/5 scrollbar-hide">
            <div className="markdown-body prose prose-invert prose-sm max-w-none">
              <Markdown>{recon.report}</Markdown>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={onReset}
              className="cyber-button flex-1 border-white/10 text-gray-400 hover:bg-white/5"
            >
              <FileSearch size={16} />
              <span>New Session</span>
            </button>
            <button 
              onClick={onDownload}
              className="cyber-button flex-1 bg-cyber-green/10 text-cyber-green border-cyber-green/20 hover:bg-cyber-green hover:text-black"
            >
              <Download size={16} />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
