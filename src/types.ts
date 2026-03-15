export interface TimelineEvent {
  id: string;
  timestamp: Date;
  type: 'command' | 'warning' | 'finding' | 'note';
  content: string;
  details?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  image?: string;
}

export interface ReconState {
  target: string;
  status: 'idle' | 'generating_plan' | 'awaiting_permission' | 'scanning' | 'completed';
  plan?: string;
  report?: string;
  mode?: 'simulated' | 'live';
  engine?: 'gemini' | 'deepseek';
}

export interface SessionState {
  timeline: TimelineEvent[];
  chat: ChatMessage[];
  isCompact: boolean;
  recon: ReconState;
}
