import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Bot, RefreshCw, Trash2 } from 'lucide-react';
import { aiService } from '../../services/aiService';
import { getBaseUrl } from '../../services/api';
import { ChatMessage } from '../../types/ai';

interface AIChatWindowProps {
  onClose: () => void;
  activeDecisionId?: number | null;
}

const QUICK_QUESTIONS = [
  "What is Decision Assistant?",
  "Tell me about risk assessment",
  "How is the weighted score calculated?",
  "What does the Admin module do?",
  "Tell me about the mobile application",
  "What database are we using?",
  "What technologies are used?"
];

export default function AIChatWindow({ onClose, activeDecisionId }: AIChatWindowProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [conversationsList, setConversationsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load history list on startup
  useEffect(() => {
    loadConversations();
    // Welcome message
    setMessages([
      {
        role: 'assistant',
        message: "Hi! I'm the Decision Assistant AI. Ask me about the project's modules, features, workflow, technology, decision analysis, risk assessment, recommendations, or implementation."
      }
    ]);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const loadConversations = async () => {
    try {
      const list = await aiService.getConversations();
      if (Array.isArray(list)) {
        setConversationsList(list);
      } else {
        setConversationsList([]);
      }
    } catch (e) {
      setConversationsList([]);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (textToSend: string) => {
    const msg = textToSend.trim();
    if (!msg) return;

    // Append user message
    setMessages(prev => [...prev, { role: 'user', message: msg }]);
    setInput('');
    setLoading(true);

    try {
      const result = await aiService.sendMessage(msg, activeDecisionId || undefined, conversationId || undefined);
      if (result && result.success) {
        setMessages(prev => [...prev, { role: 'assistant', message: result.response || '', intent: result.intent }]);
        if (result.conversation_id && !conversationId) {
          setConversationId(result.conversation_id);
          loadConversations();
        }
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          message: result?.response || result?.error || "The assistant returned an invalid response."
        }]);
      }
    } catch (error: any) {
      const status = error?.response?.status;
      const detail =
        error?.response?.data?.error ||
        error?.response?.data?.detail ||
        error?.response?.data?.response;
      const requestUrl = error?.config?.baseURL || getBaseUrl();
      let message = `Unable to reach the assistant API at ${requestUrl}. For this PC, set Server Config to http://localhost:8000.`;
      if (status === 401) {
        message = "Your session has expired. Please sign in again.";
      } else if (detail) {
        message = String(detail);
      } else if (status) {
        message = `The assistant API at ${requestUrl} returned HTTP ${status}.`;
      }
      setMessages(prev => [...prev, { role: 'assistant', message }]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuestion = (q: string) => {
    handleSend(q);
  };

  const startNewChat = () => {
    setConversationId(null);
    setMessages([
      {
        role: 'assistant',
        message: "Hi! I'm the Decision Assistant AI. Ask me about the project's modules, features, workflow, technology, decision analysis, risk assessment, recommendations, or implementation."
      }
    ]);
  };

  const loadPastChat = async (id: number) => {
    try {
      setLoading(true);
      const details = await aiService.getConversationDetails(id);
      setConversationId(details.id);
      if (details.messages && details.messages.length > 0) {
        const mapped: ChatMessage[] = details.messages.map((m: any) => ({
          role: m.role,
          message: m.message || '',
          intent: m.intent
        }));
        setMessages(mapped);
      } else {
        setMessages([
          {
            role: 'assistant',
            message: "This conversation has no recorded messages. How can I help you today?"
          }
        ]);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', message: "Error loading conversation details." }]);
    } finally {
      setLoading(false);
    }
  };

  const deleteChat = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this conversation?")) {
      await aiService.deleteConversation(id);
      if (conversationId === id) {
        startNewChat();
      }
      loadConversations();
    }
  };

  return (
    <div className="fixed inset-0 md:inset-auto md:bottom-20 md:right-6 md:w-96 md:h-[550px] bg-white rounded-2xl shadow-premium border border-neutral-200 flex flex-col z-50 overflow-hidden animate-fade-in font-sans">
      
      {/* Header */}
      <header className="bg-[#767F9E] text-white px-4 py-3.5 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-white/20 p-1.5 rounded-lg flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide">Decision Assistant AI</h3>
            {activeDecisionId && (
              <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded font-medium">Context Active</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button 
            onClick={startNewChat} 
            title="Start New Chat" 
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden min-h-0 bg-neutral-50/50">
        
        {/* Left Drawer for Desktop Conversation History (Toggle/Hover could work, simple sidebar here) */}
        {conversationsList.length > 0 && (
          <aside className="hidden md:flex flex-col w-28 border-r bg-white shrink-0 overflow-y-auto p-1.5 space-y-1 text-[10px]">
            <span className="font-bold text-neutral-700 px-1 py-1 uppercase tracking-wider text-[8px]">History</span>
            {conversationsList.map((c) => (
              <div 
                key={c.id} 
                onClick={() => loadPastChat(c.id)}
                className={`group p-1.5 rounded-lg cursor-pointer flex justify-between items-center transition-colors ${
                  conversationId === c.id ? 'bg-[#767F9E]/15 text-[#767F9E] font-bold' : 'hover:bg-neutral-50 text-neutral-700'
                }`}
              >
                <span className="truncate flex-1 pr-1">{c.title}</span>
                <button 
                  onClick={(e) => deleteChat(c.id, e)} 
                  className="opacity-0 group-hover:opacity-100 hover:text-rose-600 p-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </aside>
        )}

        {/* Chat message space */}
        <main className="flex-1 flex flex-col overflow-hidden">
          
          {/* Scrollable messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
            {messages.map((msg, i) => (
              <div 
                key={i} 
                className={`flex flex-col max-w-[85%] ${
                  msg.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                <div 
                  className={`px-3 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-[#767F9E] text-white rounded-tr-none' 
                      : 'bg-white border text-neutral-800 rounded-tl-none'
                  }`}
                >
                  {/* Simplistic markdown rendering support (bullets, bold) */}
                  <div className="whitespace-pre-line">
                    {(msg.message || '').split('\n').map((line, lIdx) => {
                      if (line.startsWith('* ') || line.startsWith('• ')) {
                        return <div key={lIdx} className="pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[#767F9E] font-medium my-0.5">{line.substring(2)}</div>;
                      }
                      if (line.startsWith('### ')) {
                        return <h4 key={lIdx} className="font-extrabold text-sm text-neutral-900 mt-2 mb-1">{line.substring(4)}</h4>;
                      }
                      if (line.startsWith('## ')) {
                        return <h3 key={lIdx} className="font-bold text-sm text-neutral-950 mt-3 mb-1 border-b pb-0.5">{line.substring(3)}</h3>;
                      }
                      // Replace markdown bold tags **text**
                      const parts = line.split(/\*\*(.*?)\*\*/g);
                      if (parts.length > 1) {
                        return (
                          <div key={lIdx}>
                            {parts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="font-bold text-neutral-950">{part}</strong> : part)}
                          </div>
                        );
                      }
                      return <p key={lIdx} className="my-0.5">{line}</p>;
                    })}
                  </div>
                </div>
                {msg.intent && msg.intent !== "UNKNOWN" && (
                  <span className="text-[8px] text-neutral-700 font-semibold mt-1 bg-neutral-200/50 px-1.5 py-0.5 rounded">
                    Intent: {msg.intent}
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 text-neutral-700 italic text-xs animate-pulse pl-1">
                <Bot className="w-4 h-4 text-[#767F9E]" /> Thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions Chips (only show when there's minimal chat or to guide user) */}
          {messages.length <= 2 && (
            <div className="px-4 py-2 bg-neutral-50 border-t shrink-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-700 block mb-1.5">Quick Questions</span>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {QUICK_QUESTIONS.map((q, idx) => (
                  <button 
                    key={idx}
                    onClick={() => handleQuickQuestion(q)}
                    className="bg-white hover:bg-[#767F9E]/10 border border-neutral-200 text-neutral-700 hover:text-[#767F9E] font-medium px-2.5 py-1 rounded-full text-[10px] shrink-0 transition-colors shadow-sm"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message Input Box */}
          <footer className="p-3 border-t bg-white flex gap-2 items-center shrink-0">
            <input 
              type="text" 
              placeholder="Ask about modules, algorithms..." 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend(input)}
              className="flex-1 px-3 py-2 border rounded-xl text-xs focus:outline-none focus:border-[#767F9E] bg-neutral-50/50"
            />
            <button 
              onClick={() => handleSend(input)}
              disabled={!input.trim()}
              className="bg-[#767F9E] hover:bg-[#767F9E]/90 disabled:opacity-50 text-white p-2 rounded-xl flex items-center justify-center transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
