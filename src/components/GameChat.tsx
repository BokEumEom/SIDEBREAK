import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, Player } from '../types';
import {
  MessageSquare,
  Send,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Radio,
  Smile,
  Shield,
  Flame,
  Zap,
} from 'lucide-react';

interface GameChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  localPlayer: Player | null;
  soundMuted?: boolean;
}

const QUICK_PRESETS = [
  { text: 'Nice shot! 🔥', label: '🔥 Nice shot!' },
  { text: 'Defend your wall! 🛡️', label: '🛡️ Defend!' },
  { text: 'Revenge incoming! ⚡', label: '⚡ Revenge!' },
  { text: 'Sabotage deployed! 👾', label: '👾 Sabotage!' },
  { text: 'Good game pilots! 🏆', label: '🏆 GG!' },
];

export const GameChat: React.FC<GameChatProps> = ({
  messages,
  onSendMessage,
  localPlayer,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestPreview, setLatestPreview] = useState<ChatMessage | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewTimeoutRef = useRef<number | null>(null);

  // Auto-scroll messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnreadCount(0);
    }
  }, [messages, isOpen]);

  // Handle incoming messages when collapsed
  useEffect(() => {
    if (messages.length === 0) return;
    const lastMsg = messages[messages.length - 1];

    if (!isOpen) {
      // Check if message is not from me
      if (lastMsg.senderId !== localPlayer?.id) {
        setUnreadCount((prev) => prev + 1);
      }
      setLatestPreview(lastMsg);

      if (previewTimeoutRef.current) {
        window.clearTimeout(previewTimeoutRef.current);
      }
      previewTimeoutRef.current = window.setTimeout(() => {
        setLatestPreview(null);
      }, 4200);
    }
  }, [messages, isOpen, localPlayer?.id]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;

    onSendMessage(trimmed);
    setInputText('');
    
    // Blur to restore direct keyboard controls for the paddle
    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handlePresetClick = (presetText: string) => {
    onSendMessage(presetText);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const formatTimestamp = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div
      id="game-chat-wrapper"
      className="pointer-events-auto flex flex-col items-start z-30"
    >
      {/* Expanded Chat Box */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="game-chat-window"
            initial={{ opacity: 0, scale: 0.92, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 15 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
            className="w-80 sm:w-96 rounded-2xl bg-black/90 backdrop-blur-xl border border-cyan-500/40 shadow-[0_0_30px_rgba(0,245,255,0.25)] flex flex-col overflow-hidden mb-2"
            style={{ maxHeight: '360px' }}
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 bg-gradient-to-r from-cyan-950/60 to-black border-b border-cyan-500/20">
              <div className="flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span className="text-xs font-mono font-bold tracking-wider text-cyan-300 uppercase">
                  Arena Comms
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  LIVE
                </span>
              </div>

              <button
                id="close-chat-btn"
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
                title="Collapse Chat"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Scroll Area */}
            <div
              id="game-chat-messages-container"
              className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs font-mono min-h-[160px] max-h-[220px] scrollbar-thin scrollbar-thumb-cyan-500/30"
            >
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-white/40 py-6">
                  <MessageSquare className="w-6 h-6 text-white/20 mb-1.5" />
                  <span className="text-[11px]">Radio channel open.</span>
                  <span className="text-[10px] text-white/30 mt-0.5">Send a quick ping to all pilots!</span>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderId === localPlayer?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5 px-0.5">
                        <span
                          className="font-bold text-[11px]"
                          style={{ color: msg.senderColor || '#00F5FF' }}
                        >
                          {msg.senderName} {isMe && '(You)'}
                        </span>
                        <span className="text-[9px] text-white/40">
                          {formatTimestamp(msg.timestamp)}
                        </span>
                      </div>

                      <div
                        className={`px-3 py-1.5 rounded-xl max-w-[85%] break-words leading-relaxed ${
                          isMe
                            ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-100 rounded-tr-none'
                            : 'bg-white/10 border border-white/15 text-white/90 rounded-tl-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Presets Strip */}
            <div className="px-3 py-1.5 bg-black/60 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  id={`chat-preset-btn-${idx}`}
                  type="button"
                  onClick={() => handlePresetClick(preset.text)}
                  className="px-2 py-1 rounded-md bg-white/5 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-[10px] font-mono text-white/75 hover:text-cyan-300 whitespace-nowrap transition-all cursor-pointer shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSend}
              className="p-2 bg-black border-t border-white/10 flex items-center gap-1.5"
            >
              <input
                ref={inputRef}
                id="game-chat-input-field"
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  // Prevent game movement shortcuts from triggering while typing!
                  e.stopPropagation();
                  if (e.key === 'Escape') {
                    inputRef.current?.blur();
                  }
                }}
                onKeyUp={(e) => e.stopPropagation()}
                onKeyPress={(e) => e.stopPropagation()}
                placeholder="Type message... (Esc to focus game)"
                maxLength={90}
                className="flex-1 bg-white/5 border border-white/15 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-white/30 font-mono focus:outline-none transition-colors"
              />

              <button
                id="game-chat-send-btn"
                type="submit"
                disabled={!inputText.trim()}
                className={`p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  inputText.trim()
                    ? 'bg-cyan-500 text-black border-cyan-400 hover:bg-cyan-400 shadow-[0_0_10px_rgba(0,245,255,0.4)]'
                    : 'bg-white/5 text-white/30 border-white/10 cursor-not-allowed'
                }`}
                title="Send Message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Toggle Pill / Unread Bar */}
      <div className="flex items-center gap-2">
        <button
          id="toggle-game-chat-btn"
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-xl border transition-all cursor-pointer shadow-lg ${
            isOpen
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,245,255,0.3)]'
              : unreadCount > 0
              ? 'bg-amber-500/25 border-amber-400 text-amber-300 animate-pulse shadow-[0_0_15px_rgba(255,184,0,0.4)]'
              : 'bg-black/75 border-white/15 hover:border-cyan-400 text-white/70 hover:text-white'
          }`}
          title={isOpen ? 'Close In-Game Chat' : 'Open In-Game Chat'}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="text-[11px] font-mono font-bold uppercase">
            {isOpen ? 'Close Comms' : 'Comms'}
          </span>

          {unreadCount > 0 && !isOpen && (
            <span
              id="game-chat-unread-badge"
              className="px-1.5 py-0.2 rounded-full bg-amber-400 text-black text-[9px] font-black"
            >
              {unreadCount}
            </span>
          )}

          {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
        </button>

        {/* Floating Latest Message Toast Preview when Collapsed */}
        <AnimatePresence>
          {!isOpen && latestPreview && (
            <motion.div
              id="game-chat-preview-toast"
              initial={{ opacity: 0, x: -10, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -10, scale: 0.95 }}
              onClick={() => setIsOpen(true)}
              className="px-3 py-1 rounded-full bg-black/90 backdrop-blur-md border border-cyan-500/40 text-xs font-mono flex items-center gap-2 cursor-pointer shadow-lg hover:border-cyan-400 max-w-[260px] truncate"
            >
              <span
                className="font-bold text-[10px] shrink-0"
                style={{ color: latestPreview.senderColor || '#00F5FF' }}
              >
                {latestPreview.senderName}:
              </span>
              <span className="text-white/90 text-[11px] truncate">
                {latestPreview.text}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
