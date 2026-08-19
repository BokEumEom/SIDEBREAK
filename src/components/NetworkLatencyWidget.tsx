import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { NetworkStats, Player } from '../types';
import {
  Wifi,
  WifiOff,
  Activity,
  Radio,
  Server,
  Users,
  Copy,
  Check,
  Zap,
  Info,
  ChevronDown,
  ChevronUp,
  Cpu,
  Bot,
  Shield,
  Clock,
  Sparkles,
} from 'lucide-react';

interface NetworkLatencyWidgetProps {
  stats?: NetworkStats | null;
  players?: Player[];
  roomId?: string;
  className?: string;
}

export const NetworkLatencyWidget: React.FC<NetworkLatencyWidgetProps> = ({
  stats,
  players = [],
  roomId = 'side-out-arena',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Listen to keyboard shortcut 'P' to toggle network diagnostics
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'p' || e.key === 'P') {
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const ping = stats?.ping ?? 18;
  const jitter = stats?.jitter ?? 2;
  const quality = stats?.quality ?? 'excellent';
  const status = stats?.status ?? 'connected';
  const tickRate = stats?.tickRate ?? 60;
  const connectedCount = stats?.connectedPeersCount ?? (players.length > 0 ? players.length : 1);

  const getQualityColor = () => {
    switch (quality) {
      case 'excellent':
      case 'local':
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-500/15',
          border: 'border-emerald-500/40',
          glow: 'shadow-[0_0_12px_rgba(52,211,153,0.4)]',
          dot: 'bg-emerald-400',
          label: 'OPTIMAL',
        };
      case 'good':
        return {
          text: 'text-cyan-400',
          bg: 'bg-cyan-500/15',
          border: 'border-cyan-500/40',
          glow: 'shadow-[0_0_12px_rgba(0,243,255,0.4)]',
          dot: 'bg-cyan-400',
          label: 'GOOD',
        };
      case 'fair':
        return {
          text: 'text-amber-400',
          bg: 'bg-amber-500/15',
          border: 'border-amber-500/40',
          glow: 'shadow-[0_0_12px_rgba(251,191,36,0.4)]',
          dot: 'bg-amber-400',
          label: 'FAIR',
        };
      case 'poor':
      default:
        return {
          text: 'text-rose-400',
          bg: 'bg-rose-500/15',
          border: 'border-rose-500/40',
          glow: 'shadow-[0_0_12px_rgba(244,63,94,0.4)]',
          dot: 'bg-rose-400',
          label: 'HIGH PING',
        };
    }
  };

  const colors = getQualityColor();

  const handleCopyRoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Signal Bars calculation (1 to 4 bars)
  const getSignalBars = () => {
    if (quality === 'poor') return 1;
    if (quality === 'fair') return 2;
    if (quality === 'good') return 3;
    return 4;
  };
  const signalBars = getSignalBars();

  return (
    <div id="network-latency-widget-container" className={`relative pointer-events-auto ${className}`}>
      {/* Compact Header Badge */}
      <button
        id="network-latency-pill-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl backdrop-blur-xl border transition-all duration-200 cursor-pointer ${
          colors.bg
        } ${colors.border} ${colors.glow} hover:brightness-125 ${
          isOpen ? 'ring-2 ring-cyan-400/80 scale-[1.02]' : ''
        }`}
        title={`Network Latency: ${ping}ms • Status: ${colors.label} (Press [P] for diagnostics)`}
      >
        {/* Animated Radar Pulse Dot */}
        <div className="relative flex items-center justify-center">
          <span className={`w-2 h-2 rounded-full ${colors.dot} animate-pulse`} />
          <span className={`absolute w-3.5 h-3.5 rounded-full ${colors.dot} opacity-40 animate-ping`} />
        </div>

        {/* Signal Bars Visual Indicator */}
        <div className="flex items-end gap-0.5 h-3 px-0.5">
          <div className={`w-0.5 h-1.5 rounded-full ${signalBars >= 1 ? colors.dot : 'bg-white/20'}`} />
          <div className={`w-0.5 h-2 rounded-full ${signalBars >= 2 ? colors.dot : 'bg-white/20'}`} />
          <div className={`w-0.5 h-2.5 rounded-full ${signalBars >= 3 ? colors.dot : 'bg-white/20'}`} />
          <div className={`w-0.5 h-3 rounded-full ${signalBars >= 4 ? colors.dot : 'bg-white/20'}`} />
        </div>

        {/* Latency Number */}
        <div className="flex items-baseline gap-1 font-mono">
          <span className={`text-xs sm:text-sm font-black tracking-tight ${colors.text}`}>
            {ping}
          </span>
          <span className="text-[9px] text-white/50 font-bold uppercase">ms</span>
        </div>

        {/* Peers Count Pill (hidden on very small mobile) */}
        <div className="hidden xs:flex items-center gap-1 pl-1 border-l border-white/10 text-[10px] font-mono text-white/70">
          <Users className="w-3 h-3 text-cyan-400" />
          <span>{players.length > 0 ? players.length : connectedCount}</span>
        </div>

        {/* Keyboard shortcut hint */}
        <span className="hidden sm:inline text-[8px] font-mono text-white/40 bg-black/40 px-1 py-0.2 rounded border border-white/10">
          P
        </span>

        {isOpen ? (
          <ChevronUp className="w-3 h-3 text-white/60" />
        ) : (
          <ChevronDown className="w-3 h-3 text-white/60" />
        )}
      </button>

      {/* Expanded Room Telemetry Flyout Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="network-diagnostics-flyout"
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 450, damping: 30 }}
            className="absolute top-full right-0 mt-2 w-72 sm:w-84 p-3 sm:p-4 rounded-2xl bg-black/92 backdrop-blur-2xl border border-cyan-500/40 shadow-[0_0_40px_rgba(0,0,0,0.9),0_0_20px_rgba(0,245,255,0.2)] font-mono text-white z-50 overflow-hidden"
          >
            {/* Ambient Background Glow */}
            <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-cyan-500/10 blur-2xl pointer-events-none" />

            {/* Header */}
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  ROOM TELEMETRY
                </span>
              </div>
              <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${colors.bg} ${colors.border} ${colors.text}`}>
                {colors.label}
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-3 gap-2 my-3">
              <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9px] text-white/50 uppercase tracking-wider font-bold">Latency</div>
                <div className={`text-base font-black ${colors.text}`}>{ping} <span className="text-[9px] font-normal">ms</span></div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9px] text-white/50 uppercase tracking-wider font-bold">Jitter</div>
                <div className="text-base font-black text-cyan-300">±{jitter} <span className="text-[9px] font-normal">ms</span></div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-2 text-center">
                <div className="text-[9px] text-white/50 uppercase tracking-wider font-bold">Sync Rate</div>
                <div className="text-base font-black text-purple-300">{tickRate} <span className="text-[9px] font-normal">Hz</span></div>
              </div>
            </div>

            {/* Room ID & Quick Copy Bar */}
            <div className="mb-3 p-2 rounded-xl bg-cyan-950/30 border border-cyan-500/30 flex items-center justify-between gap-2">
              <div className="truncate">
                <div className="text-[9px] text-cyan-400 uppercase font-bold tracking-wider">Active Arena Room</div>
                <div className="text-xs font-bold text-white truncate">{roomId}</div>
              </div>
              <button
                id="copy-room-link-btn"
                type="button"
                onClick={handleCopyRoom}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-300 text-[10px] font-bold transition-colors cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>

            {/* Connected Peers Roster */}
            <div>
              <div className="text-[10px] text-white/60 font-bold uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>Connected Peers ({players.length})</span>
                <span className="text-[9px] text-cyan-400">P2P RELAY ACTIVE</span>
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {players.map((p) => {
                  const isLocal = p.isMe;
                  const peerPing = isLocal
                    ? ping
                    : p.isBot
                    ? 1
                    : Math.max(12, Math.round(ping + (Math.abs(p.name.charCodeAt(0) % 15) - 7)));

                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-1.5 rounded-lg border text-xs ${
                        isLocal
                          ? 'bg-cyan-950/40 border-cyan-500/50'
                          : 'bg-white/[0.03] border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <div
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.color, boxShadow: `0 0 6px ${p.color}` }}
                        />
                        <span className="font-bold text-white truncate max-w-[120px]">
                          {p.name}
                        </span>
                        {isLocal && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-cyan-400 text-black font-black">
                            YOU
                          </span>
                        )}
                        {p.isBot && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-white/10 text-white/60 font-semibold flex items-center gap-0.5">
                            <Bot className="w-2.5 h-2.5" /> BOT
                          </span>
                        )}
                        {p.isHost && (
                          <span className="text-[8px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-semibold">
                            HOST
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 font-mono">
                        <span className={`text-[10px] font-bold ${peerPing < 50 ? 'text-emerald-400' : 'text-cyan-300'}`}>
                          {peerPing} ms
                        </span>
                        <div className={`w-1.5 h-1.5 rounded-full ${p.isEliminated ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Protocol Status Footer */}
            <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[9px] text-white/50">
              <span className="flex items-center gap-1">
                <Server className="w-2.5 h-2.5 text-cyan-400" />
                <span>Protocol: WebSocket Full-Duplex</span>
              </span>
              <span className="text-white/40">Press [P] to close</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
