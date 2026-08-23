import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Ghost,
  Eye,
  Skull,
  Crosshair,
} from 'lucide-react';

interface GameChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string, isGhost?: boolean) => void;
  localPlayer: Player | null;
  soundMuted?: boolean;
  isSpectatorMode?: boolean;
}

const SURVIVOR_PRESETS = [
  { text: 'Nice shot! 🔥', label: '🔥 Nice shot!' },
  { text: 'Defend your wall! 🛡️', label: '🛡️ Defend!' },
  { text: 'Revenge incoming! ⚡', label: '⚡ Revenge!' },
  { text: 'Sabotage deployed! 👾', label: '👾 Sabotage!' },
  { text: 'Good game pilots! 🏆', label: '🏆 GG!' },
];

const GHOST_PRESETS = [
  { text: 'Boo! Haunting your wall! 👻', label: '👻 Haunting you!' },
  { text: 'Join me in the ethereal void... 💀', label: '💀 Enter the void' },
  { text: 'Beware of the kinetic trap! ⚠️', label: '⚠️ Watch the trap!' },
  { text: 'I see all from the spirit realm! 👁️', label: '👁️ Seeing all' },
  { text: 'May the singularity claim you! 🌀', label: '🌀 Singularity curse' },
  { text: 'Spectating your downfall! 🔮', label: '🔮 Demise predicted' },
];

export const GameChat: React.FC<GameChatProps> = ({
  messages,
  onSendMessage,
  localPlayer,
  isSpectatorMode = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestPreview, setLatestPreview] = useState<ChatMessage | null>(null);
  
  // Ghost mode is automatically enabled if player is eliminated, but can be toggled
  const isEliminated = localPlayer?.isEliminated ?? false;
  const [isGhostWhisper, setIsGhostWhisper] = useState(isEliminated);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewTimeoutRef = useRef<number | null>(null);

  // Reliable smooth scroll to bottom helper
  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'end' });
  }, []);

  // Sync ghost mode with elimination status
  useEffect(() => {
    if (isEliminated) {
      setIsGhostWhisper(true);
    }
  }, [isEliminated]);

  // Auto-scroll to newest message whenever messages update or chat is opened
  useEffect(() => {
    if (isOpen) {
      // Immediate scroll followed by a micro-tick smooth scroll to account for layout renders
      scrollToBottom(false);
      const timer = window.setTimeout(() => {
        scrollToBottom(true);
      }, 50);
      setUnreadCount(0);
      return () => window.clearTimeout(timer);
    }
  }, [messages, isOpen, scrollToBottom]);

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
      }, 4500);
    }
  }, [messages, isOpen, localPlayer?.id]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;

    onSendMessage(trimmed, isGhostWhisper);
    setInputText('');

    // Blur to restore direct keyboard controls for the paddle
    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  const handlePresetClick = (presetText: string) => {
    onSendMessage(presetText, isGhostWhisper);
    if (!isOpen) {
      setIsOpen(true);
    }
  };

  const formatTimestamp = (ts: number) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(new Date(ts));
  };

  const activePresets = isGhostWhisper ? GHOST_PRESETS : SURVIVOR_PRESETS;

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
            className={`w-80 sm:w-96 rounded-2xl bg-black/92 backdrop-blur-xl border flex flex-col overflow-hidden mb-2 shadow-2xl transition-all ${
              isGhostWhisper
                ? 'border-purple-500/50 shadow-[0_0_35px_rgba(168,85,247,0.3)]'
                : 'border-cyan-500/40 shadow-[0_0_30px_rgba(0,245,255,0.25)]'
            }`}
            style={{ maxHeight: '380px' }}
          >
            {/* Chat Header */}
            <div
              className={`flex items-center justify-between px-3.5 py-2.5 border-b transition-colors ${
                isGhostWhisper
                  ? 'bg-gradient-to-r from-purple-950/80 via-indigo-950/60 to-black border-purple-500/30'
                  : 'bg-gradient-to-r from-cyan-950/60 to-black border-cyan-500/20'
              }`}
            >
              <div className="flex items-center gap-2">
                {isGhostWhisper ? (
                  <Ghost className="w-4 h-4 text-purple-300 animate-pulse" />
                ) : (
                  <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                )}
                <span
                  className={`text-xs font-mono font-bold tracking-wider uppercase ${
                    isGhostWhisper ? 'text-purple-300' : 'text-cyan-300'
                  }`}
                >
                  {isGhostWhisper ? 'Spectral Comms' : 'Arena Comms'}
                </span>

                {isEliminated && (
                  <span className="text-[8.5px] font-mono px-1.5 py-0.2 rounded-full bg-purple-500/30 text-purple-300 border border-purple-400/50 font-bold uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(168,85,247,0.4)]">
                    👻 GHOST MODE
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {/* Ghost Mode Toggle (if eliminated or spectator) */}
                {isEliminated && (
                  <button
                    id="toggle-ghost-whisper-btn"
                    type="button"
                    onClick={() => setIsGhostWhisper(!isGhostWhisper)}
                    className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase transition-all border cursor-pointer ${
                      isGhostWhisper
                        ? 'bg-purple-500/30 text-purple-200 border-purple-400/60 shadow-[0_0_10px_rgba(168,85,247,0.4)]'
                        : 'bg-white/10 text-white/50 border-white/10 hover:text-white'
                    }`}
                    title="Toggle Ghost Messages"
                  >
                    {isGhostWhisper ? '👻 Spectral' : 'Normal'}
                  </button>
                )}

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
            </div>

            {/* Messages Scroll Area */}
            <div
              id="game-chat-messages-container"
              ref={messagesContainerRef}
              className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs font-mono min-h-[160px] max-h-[230px] scrollbar-thin scrollbar-thumb-purple-500/30"
            >
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-white/40 py-6">
                  <MessageSquare className="w-6 h-6 text-white/20 mb-1.5" />
                  <span className="text-[11px]">Radio channel open.</span>
                  <span className="text-[10px] text-white/30 mt-0.5">
                    {isEliminated
                      ? 'Send spectral ghost whispers to living pilots!'
                      : 'Send a quick ping to all pilots!'}
                  </span>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderId === localPlayer?.id;
                  const isGhostMsg = !!msg.isGhost;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      {/* Sender Info & Badges */}
                      <div className="flex items-center gap-1.5 mb-0.5 px-0.5">
                        {isGhostMsg && (
                          <span className="px-1.5 py-0.2 rounded bg-purple-900/80 text-purple-300 border border-purple-400/50 text-[8px] font-black tracking-wider uppercase flex items-center gap-1 shadow-[0_0_8px_rgba(168,85,247,0.5)]">
                            <Ghost className="w-2.5 h-2.5 animate-pulse" /> GHOST
                          </span>
                        )}

                        <span
                          className={`font-bold text-[11px] ${
                            isGhostMsg
                              ? 'text-purple-300 drop-shadow-[0_0_6px_rgba(168,85,247,0.6)]'
                              : ''
                          }`}
                          style={{ color: isGhostMsg ? '#C084FC' : (msg.senderColor || '#00F5FF') }}
                        >
                          {msg.senderName} {isMe && '(You)'}
                        </span>

                        <span className="text-[9px] text-white/40">
                          {formatTimestamp(msg.timestamp)}
                        </span>
                      </div>

                      {/* Message Bubble with Spectral Distinction */}
                      <div
                        className={`px-3 py-1.5 rounded-xl max-w-[85%] break-words leading-relaxed transition-all ${
                          isGhostMsg
                            ? isMe
                              ? 'bg-gradient-to-r from-purple-950/90 via-fuchsia-950/70 to-purple-900/90 border border-purple-400 text-purple-100 italic tracking-wide rounded-tr-none shadow-[0_0_15px_rgba(168,85,247,0.35)] drop-shadow-[0_0_6px_rgba(192,132,252,0.5)]'
                              : 'bg-gradient-to-r from-purple-950/80 via-indigo-950/60 to-purple-950/80 border border-purple-400/60 text-purple-200 italic tracking-wide rounded-tl-none shadow-[0_0_12px_rgba(168,85,247,0.25)] drop-shadow-[0_0_6px_rgba(192,132,252,0.4)]'
                            : isMe
                            ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-100 rounded-tr-none'
                            : 'bg-white/10 border border-white/15 text-white/90 rounded-tl-none'
                        }`}
                      >
                        {isGhostMsg && <span className="opacity-70 not-italic mr-1">👻</span>}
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
              {activePresets.map((preset, idx) => (
                <button
                  key={idx}
                  id={`chat-preset-btn-${idx}`}
                  type="button"
                  onClick={() => handlePresetClick(preset.text)}
                  className={`px-2 py-1 rounded-md text-[10px] font-mono whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                    isGhostWhisper
                      ? 'bg-purple-950/40 hover:bg-purple-500/30 border-purple-500/30 hover:border-purple-400 text-purple-200 hover:text-white'
                      : 'bg-white/5 hover:bg-cyan-500/20 border-white/10 hover:border-cyan-400/40 text-white/75 hover:text-cyan-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSend}
              className={`p-2 bg-black border-t flex items-center gap-1.5 transition-colors ${
                isGhostWhisper ? 'border-purple-500/30' : 'border-white/10'
              }`}
            >
              <div className="relative flex-1 flex items-center">
                {isGhostWhisper && (
                  <span className="absolute left-2.5 text-purple-400 text-xs pointer-events-none">
                    👻
                  </span>
                )}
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
                  placeholder={
                    isGhostWhisper
                      ? 'Whisper from beyond the void... (Ghost Message)'
                      : 'Type message... (Esc to focus game)'
                  }
                  maxLength={90}
                  className={`w-full rounded-xl py-1.5 text-xs font-mono focus:outline-none transition-colors ${
                    isGhostWhisper
                      ? 'pl-7 pr-3 bg-purple-950/30 border border-purple-500/40 focus:border-purple-400 text-purple-100 placeholder:text-purple-400/40 shadow-[inset_0_0_10px_rgba(168,85,247,0.15)] italic'
                      : 'px-3 bg-white/5 border border-white/15 focus:border-cyan-400 text-white placeholder:text-white/30'
                  }`}
                />
              </div>

              <button
                id="game-chat-send-btn"
                type="submit"
                disabled={!inputText.trim()}
                className={`p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  inputText.trim()
                    ? isGhostWhisper
                      ? 'bg-purple-600 text-white border-purple-400 hover:bg-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.5)]'
                      : 'bg-cyan-500 text-black border-cyan-400 hover:bg-cyan-400 shadow-[0_0_10px_rgba(0,245,255,0.4)]'
                    : 'bg-white/5 text-white/30 border-white/10 cursor-not-allowed'
                }`}
                title={isGhostWhisper ? 'Send Ghost Whisper' : 'Send Message'}
              >
                {isGhostWhisper ? <Ghost className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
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
              ? isEliminated
                ? 'bg-purple-500/25 border-purple-400 text-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                : 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(0,245,255,0.3)]'
              : unreadCount > 0
              ? 'bg-amber-500/25 border-amber-400 text-amber-300 animate-pulse shadow-[0_0_15px_rgba(255,184,0,0.4)]'
              : isEliminated
              ? 'bg-purple-950/60 border-purple-500/40 text-purple-300 hover:border-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
              : 'bg-black/75 border-white/15 hover:border-cyan-400 text-white/70 hover:text-white'
          }`}
          title={isOpen ? 'Close In-Game Chat' : 'Open In-Game Chat'}
        >
          {isEliminated ? (
            <Ghost className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
          ) : (
            <MessageSquare className="w-3.5 h-3.5" />
          )}

          <span className="text-[11px] font-mono font-bold uppercase">
            {isOpen ? 'Close Comms' : isEliminated ? 'Ghost Comms' : 'Comms'}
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
              className={`px-3 py-1 rounded-full backdrop-blur-md border text-xs font-mono flex items-center gap-2 cursor-pointer shadow-lg max-w-[280px] truncate transition-all ${
                latestPreview.isGhost
                  ? 'bg-purple-950/90 border-purple-400 text-purple-100 shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                  : 'bg-black/90 border-cyan-500/40 text-white/90 hover:border-cyan-400'
              }`}
            >
              {latestPreview.isGhost && (
                <span className="text-purple-300 shrink-0">👻</span>
              )}
              <span
                className="font-bold text-[10px] shrink-0"
                style={{
                  color: latestPreview.isGhost ? '#C084FC' : (latestPreview.senderColor || '#00F5FF'),
                }}
              >
                {latestPreview.senderName} <span className="text-[9px] text-white/40 font-normal ml-0.5">{formatTimestamp(latestPreview.timestamp)}</span>:
              </span>
              <span
                className={`text-[11px] truncate ${
                  latestPreview.isGhost ? 'italic text-purple-200 drop-shadow-[0_0_4px_rgba(192,132,252,0.6)]' : 'text-white/90'
                }`}
              >
                {latestPreview.text}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
