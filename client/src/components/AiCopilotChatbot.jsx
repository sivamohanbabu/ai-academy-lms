import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AiCopilotChatbot() {
  const { user, authFetch, copilotContext } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showGreetingBubble, setShowGreetingBubble] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  // Personalized greeting immediately after authenticated mount
  useEffect(() => {
    if (!user) return;
    setMessages([
      {
        id: 'welcome-msg',
        role: 'assistant',
        text: `Hi ${user.username}! How can I help you today? I'm wired into your active module and PDF lesson context.`,
      },
    ]);
    setShowGreetingBubble(true);
  }, [user?.username]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  if (!user) {
    return null;
  }

  const sendMessage = async (promptText) => {
    const trimmed = String(promptText ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await authFetch('/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          moduleId: copilotContext.moduleId,
          lessonId: copilotContext.lessonId,
          currentPage: copilotContext.currentPage,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.reply || data.error || 'Unable to generate response.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Network error contacting the AI Copilot service.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = copilotContext.moduleId
    ? ['Summarize this lesson', 'Give me a mastery quiz', 'Production checklist']
    : ['Which AI module should I start with?', 'Explain Agentic AI & MCP'];

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {/* Greeting Popup Bubble after login */}
      <AnimatePresence>
        {!isOpen && showGreetingBubble && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="max-w-xs rounded-2xl bg-[#0d162a] border border-sky-400/40 shadow-2xl shadow-sky-950/50 p-3.5 text-xs text-slate-200 flex items-start gap-2.5"
          >
            <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(true);
                  setShowGreetingBubble(false);
                }}
                className="text-left hover:text-sky-300 transition-colors font-medium"
              >
                Hi <span className="text-sky-400 font-bold">{user.username}</span>! How can I help
                you today?
              </button>
              <div className="text-[10px] font-mono text-slate-400 mt-1">
                {copilotContext.moduleTitle
                  ? `Context: ${copilotContext.moduleTitle}`
                  : 'AI Learning Copilot Ready'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowGreetingBubble(false)}
              className="text-slate-500 hover:text-slate-300"
              aria-label="Dismiss greeting"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[92vw] sm:w-[400px] h-[520px] max-h-[78vh] rounded-2xl overflow-hidden bg-[#0a1020] border border-slate-700/90 shadow-2xl shadow-black/70 flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-sky-950/90 via-indigo-950/90 to-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white leading-none">
                    AI Learning Copilot
                  </h4>
                  <p className="text-[11px] font-mono text-sky-300/90 mt-1 truncate max-w-[230px]">
                    {copilotContext.lessonTitle
                      ? `${copilotContext.lessonTitle} (p.${copilotContext.currentPage})`
                      : copilotContext.moduleTitle || 'Catalog Assistant'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close Copilot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#070b14]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-sky-500 text-slate-950 font-medium rounded-br-sm'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-3.5 py-2 bg-slate-900 border border-slate-800 text-xs font-mono text-sky-300">
                    Analyzing module context...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 bg-slate-950/90 border-t border-slate-800/80 flex flex-wrap gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="px-2.5 py-1 rounded-full text-[11px] bg-slate-900 hover:bg-sky-500/20 text-slate-300 hover:text-sky-300 border border-slate-700/80 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 bg-[#0a1020] border-t border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about this module or PDF..."
                className="flex-1 bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-3 py-2 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="p-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 transition-colors"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setShowGreetingBubble(false);
        }}
        className="inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-sm shadow-xl shadow-sky-500/25 transition-transform hover:scale-105"
      >
        <MessageSquare className="w-4 h-4" />
        <span>AI Copilot</span>
      </button>
    </div>
  );
}
