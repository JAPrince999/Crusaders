import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Loader2, User, Bot, Paperclip, X, Copy, Check } from 'lucide-react';
import { ChatMessage } from '../types';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string, image?: string) => void;
  isLoading: boolean;
}

const CodeBlock = ({ children, className, node, ...props }: any) => {
  const isInline = !className || !className.includes('language-');

  if (isInline) {
    return (
      <code className="bg-black/40 px-1.5 py-0.5 rounded text-cyber-green font-mono text-xs">
        {children}
      </code>
    );
  }

  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-2">
      <button
        onClick={handleCopy}
        className="absolute right-2 top-2 p-1.5 rounded bg-cyber-black/50 border border-white/10 text-gray-400 hover:text-cyber-green opacity-0 group-hover:opacity-100 transition-all z-10"
        title="Copy command"
      >
        {copied ? <Check size={14} className="text-cyber-green" /> : <Copy size={14} />}
      </button>
      <pre className="bg-black/40 p-4 rounded-lg border border-white/5 overflow-x-auto scrollbar-hide">
        <code className="text-cyber-green font-mono text-xs">{children}</code>
      </pre>
    </div>
  );
};

export const Chat: React.FC<ChatProps> = ({ messages, onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [pastedImage, setPastedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            setPastedImage(event.target?.result as string);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (file.type.startsWith('image/')) {
          setPastedImage(result);
        } else {
          setInput(prev => `${prev}\n\n[File: ${file.name}]\n${result.substring(0, 5000)}`);
        }
      };
      if (file.type.startsWith('image/')) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    }
  };

  const handleSend = () => {
    if ((input.trim() || pastedImage) && !isLoading) {
      onSendMessage(input, pastedImage || undefined);
      setInput('');
      setPastedImage(null);
    }
  };

  return (
    <div className="glass-panel h-full flex flex-col overflow-hidden">
      <div className="px-4 py-2 border-b border-white/5 flex items-center justify-between bg-black/20">
        <div className="flex items-center gap-2">
          <Bot size={14} className="text-cyber-green" />
          <span className="text-xs font-mono uppercase tracking-widest opacity-70">Crusader AI Chat</span>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button 
              onClick={() => {
                if (window.confirm('Clear chat history?')) {
                  // This is handled via a prop or parent state
                  (window as any).clearCrusaderChat?.();
                }
              }}
              className="p-1 hover:text-cyber-red transition-colors opacity-50 hover:opacity-100"
              title="Clear Chat"
            >
              <X size={14} />
            </button>
          )}
          {isLoading && <Loader2 size={14} className="animate-spin text-cyber-green" />}
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide"
        onPaste={handlePaste}
      >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
            <Bot size={48} strokeWidth={1} />
            <div className="max-w-xs text-sm font-mono">
              Paste a screenshot (Ctrl+V), upload a log, or type a message to begin analysis.
            </div>
          </div>
        )}
        
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-cyber-blue/20 text-cyber-blue' : 'bg-cyber-green/20 text-cyber-green'
              }`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              
              <div className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'items-end' : ''}`}>
                {msg.image && (
                  <img 
                    src={msg.image} 
                    alt="Pasted content" 
                    className="rounded-lg border border-white/10 mb-2 max-h-64 object-contain bg-black/40"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className={`p-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/20 rounded-tr-none' 
                    : 'bg-cyber-gray border border-white/5 rounded-tl-none'
                }`}>
                  <div className="markdown-body prose prose-invert prose-sm max-w-none">
                    <Markdown 
                      components={{ 
                        code: CodeBlock,
                        pre: ({ children }) => <>{children}</>
                      }}
                    >
                      {msg.content}
                    </Markdown>
                  </div>
                </div>
                <span className="text-[10px] font-mono opacity-30 mt-1">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </motion.div>
          ))}
          
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-cyber-green/20 text-cyber-green">
                <Bot size={16} />
              </div>
              <div className="flex flex-col">
                <div className="p-3 rounded-2xl text-sm bg-cyber-gray border border-white/5 rounded-tl-none flex items-center gap-2">
                  <span className="flex h-1.5 w-1.5 rounded-full bg-cyber-green animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="flex h-1.5 w-1.5 rounded-full bg-cyber-green animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="flex h-1.5 w-1.5 rounded-full bg-cyber-green animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="ml-2 text-[10px] font-mono uppercase opacity-50">Analyzing...</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-4 border-t border-white/5 bg-black/20">
        {pastedImage && (
          <div className="relative inline-block mb-3 group">
            <img src={pastedImage} alt="Preview" className="h-20 rounded border border-cyber-green/50" />
            <button 
              onClick={() => setPastedImage(null)}
              className="absolute -top-2 -right-2 bg-cyber-red text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={12} />
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept="image/*,.log,.txt,.json,.js,.py"
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="cyber-button px-3"
            title="Upload log or image"
          >
            <Paperclip size={16} />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask Crusader..."
            className="cyber-input"
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || (!input.trim() && !pastedImage)}
            className="cyber-button bg-cyber-green/10 text-cyber-green border-cyber-green/20 hover:bg-cyber-green hover:text-black"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
