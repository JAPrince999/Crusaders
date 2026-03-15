import React from 'react';
import { Clock, ShieldAlert, Terminal as TerminalIcon, FileText, StickyNote } from 'lucide-react';
import { TimelineEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface TimelineProps {
  events: TimelineEvent[];
}

export const Timeline: React.FC<TimelineProps> = ({ events }) => {
  const getIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'command': return <TerminalIcon size={14} />;
      case 'warning': return <ShieldAlert size={14} className="text-cyber-red" />;
      case 'finding': return <FileText size={14} className="text-cyber-blue" />;
      case 'note': return <StickyNote size={14} className="text-gray-400" />;
    }
  };

  return (
    <div className="glass-panel h-full flex flex-col overflow-hidden">
      <div className="px-4 py-2 border-b border-white/5 flex items-center gap-2 bg-black/20">
        <Clock size={14} className="text-cyber-blue" />
        <span className="text-xs font-mono uppercase tracking-widest opacity-70">Session Timeline</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        <AnimatePresence initial={false}>
          {events.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs font-mono opacity-30 italic">
              No events recorded yet...
            </div>
          ) : (
            events.map((event) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="relative pl-6 border-l border-white/10"
              >
                <div className="absolute -left-[7px] top-0 w-3 h-3 rounded-full bg-cyber-gray border border-white/20 flex items-center justify-center">
                  <div className={`w-1 h-1 rounded-full ${event.type === 'warning' ? 'bg-cyber-red' : 'bg-cyber-blue'}`} />
                </div>
                
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono opacity-40">
                    {event.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="p-1 rounded bg-white/5 text-cyber-blue">
                    {getIcon(event.type)}
                  </span>
                </div>
                
                <div className="text-sm font-medium text-gray-200">{event.content}</div>
                {event.details && (
                  <div className="text-xs text-gray-500 mt-1 font-mono bg-black/20 p-2 rounded border border-white/5">
                    {event.details}
                  </div>
                )}
              </motion.div>
            )).reverse()
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
