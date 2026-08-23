import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PerformanceStats, NetworkStats, Player } from '../types';
import {
  Activity,
  Radio,
  Cpu,
  Zap,
  Server,
  Users,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  X,
  Gauge,
  Sparkles,
  Wifi,
  RefreshCw,
  Minimize2,
  Maximize2,
} from 'lucide-react';

interface PerformanceOverlayProps {
  perfStats?: PerformanceStats | null;
  networkStats?: NetworkStats | null;
  players?: Player[];
  roomId?: string;
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

export const PerformanceOverlay: React.FC<PerformanceOverlayProps> = ({
  perfStats,
  networkStats,
  players = [],
  roomId = 'side-out-arena',
  isOpen,
  onToggle,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Keyboard shortcut listener for F3 or P to toggle performance overlay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'F3' || e.key === 'f3' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        onToggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggle]);

  // Derived Performance Metrics
  const fps = perfStats?.fps ?? 60;
  const frameTime = perfStats?.frameTime ?? 16.6;
  const minFrameTime = perfStats?.minFrameTime ?? 15.8;
  const maxFrameTime = perfStats?.maxFrameTime ?? 18.2;
  const avgFrameTime = perfStats?.avgFrameTime ?? 16.6;
  const low1PercentFps = perfStats?.low1PercentFps ?? Math.max(30, Math.round(fps * 0.92));
  const frameHistory = useMemo(() => perfStats?.frameHistory ?? Array(30).fill(16.6), [perfStats?.frameHistory]);

  // Derived Network Metrics
  const ping = networkStats?.ping ?? 18;
  const jitter = networkStats?.jitter ?? 2;
  const tickRate = networkStats?.tickRate ?? 60;
  const quality = networkStats?.quality ?? 'excellent';
  const connectedCount = networkStats?.connectedPeersCount ?? (players.length > 0 ? players.length : 1);

  // Performance status color coding
  const getFpsColor = (val: number) => {
    if (val >= 56) return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
    if (val >= 42) return { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
    return { text: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' };
  };

  // Dynamic Latency (Ping) status color coding with predefined thresholds
  const getPingColor = (val: number) => {
    if (val <= 50) {
      return {
        level: 'good' as const,
        status: 'EXCELLENT',
        label: 'Optimal (<50ms)',
        text: 'text-emerald-400',
        dot: 'bg-emerald-400',
        ring: 'ring-emerald-400/50',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        glow: 'shadow-[0_0_12px_rgba(52,211,153,0.35)]',
        bars: 3,
      };
    }
    if (val <= 100) {
      return {
        level: 'moderate' as const,
        status: 'FAIR',
        label: 'Moderate (50-100ms)',
        text: 'text-amber-400',
        dot: 'bg-amber-400',
        ring: 'ring-amber-400/50',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        glow: 'shadow-[0_0_12px_rgba(251,191,36,0.35)]',
        bars: 2,
      };
    }
    return {
      level: 'poor' as const,
      status: 'HIGH LATENCY',
      label: 'Poor (>100ms)',
      text: 'text-rose-400',
      dot: 'bg-rose-400',
      ring: 'ring-rose-400/50',
      bg: 'bg-rose-500/15',
      border: 'border-rose-500/40',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      glow: 'shadow-[0_0_14px_rgba(244,63,94,0.4)]',
      bars: 1,
    };
  };

  const fpsColor = getFpsColor(fps);
  const pingColor = getPingColor(ping);
  const netStatus = networkStats?.status ?? 'connected';

  const [reconnectCountdown, setReconnectCountdown] = useState<number | null>(null);

  useEffect(() => {
    if (netStatus === 'connecting' && networkStats?.nextReconnectAttemptAt) {
      setReconnectCountdown(Math.max(0, Math.ceil((networkStats.nextReconnectAttemptAt - Date.now()) / 1000)));
      const interval = setInterval(() => {
        setReconnectCountdown(Math.max(0, Math.ceil((networkStats.nextReconnectAttemptAt! - Date.now()) / 1000)));
      }, 250);
      return () => clearInterval(interval);
    } else {
      setReconnectCountdown(null);
    }
  }, [netStatus, networkStats?.nextReconnectAttemptAt]);

  const handleCopyDiagnostics = (e: React.MouseEvent) => {
    e.stopPropagation();
    const payload = JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        fps: Math.round(fps * 10) / 10,
        frameTimeMs: Math.round(frameTime * 100) / 100,
        avgFrameTimeMs: Math.round(avgFrameTime * 100) / 100,
        low1PercentFps,
        pingMs: ping,
        jitterMs: jitter,
        tickRateHz: tickRate,
        connectedPeers: players.length || connectedCount,
        roomId,
      },
      null,
      2
    );

    navigator.clipboard.writeText(payload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Sparkline calculation for SVG
  const sparkWidth = 140;
  const sparkHeight = 28;
  const maxScale = Math.max(33.3, ...frameHistory);
  const minScale = Math.max(0, Math.min(...frameHistory) - 4);
  const points = frameHistory
    .map((val, idx) => {
      const x = (idx / (frameHistory.length - 1 || 1)) * sparkWidth;
      const normalized = (val - minScale) / (maxScale - minScale || 1);
      const y = sparkHeight - normalized * (sparkHeight - 6) - 3;
      return `${x},${Math.max(2, Math.min(sparkHeight - 2, y))}`;
    })
    .join(' ');

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        id="performance-overlay-container"
        initial={{ opacity: 0, y: -10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 450, damping: 30 }}
        className={`pointer-events-auto font-mono text-white ${className}`}
      >
        {!isExpanded ? (
          /* =========================================================================
             MINI COMPACT OVERLAY BAR
             ========================================================================= */
          <div
            id="perf-overlay-mini"
            className="flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-2xl bg-black/85 backdrop-blur-xl border border-cyan-500/40 shadow-[0_0_20px_rgba(0,0,0,0.8),0_0_10px_rgba(0,245,255,0.15)] select-none text-xs"
          >
            {/* FPS Indicator */}
            <div className="flex items-center gap-1.5 pr-2 border-r border-white/10">
              <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <div className="flex items-baseline gap-0.5">
                <span className={`font-black text-sm ${fpsColor.text}`}>{Math.round(fps)}</span>
                <span className="text-[9px] text-white/50 font-bold">FPS</span>
              </div>
            </div>

            {/* Frame Time */}
            <div className="flex items-center gap-1 pr-2 border-r border-white/10">
              <Cpu className="w-3 h-3 text-cyan-400" />
              <div className="flex items-baseline gap-0.5">
                <span className="font-bold text-cyan-300">{frameTime.toFixed(1)}</span>
                <span className="text-[9px] text-white/50">ms</span>
              </div>
            </div>

            {/* Latency (Ping) with Dynamic Visual Feedback */}
            <div
              className={`flex items-center gap-1.5 pr-2 border-r border-white/10 transition-colors duration-300`}
              title={`Network: ${netStatus.toUpperCase()} • Ping: ${ping}ms • Status: ${pingColor.status} (${pingColor.label})`}
            >
              {netStatus === 'connecting' ? (
                <div className="flex items-center gap-1 text-amber-300 animate-pulse">
                  <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
                  <span className="font-bold text-[10px] uppercase">
                    {reconnectCountdown !== null ? `Reconnecting in ${reconnectCountdown}s` : 'Reconnecting...'}
                  </span>
                </div>
              ) : netStatus === 'disconnected' ? (
                <div className="flex items-center gap-1 text-rose-400">
                  <Wifi className="w-3 h-3 text-rose-500" />
                  <span className="font-bold text-[10px] uppercase">Offline</span>
                </div>
              ) : netStatus === 'local' ? (
                <div className="flex items-center gap-1 text-indigo-300">
                  <Cpu className="w-3 h-3 text-indigo-400" />
                  <span className="font-bold text-[10px]">Local Sim</span>
                </div>
              ) : (
                <>
                  {/* Dynamic Signal Strength Wave / Bars */}
                  <div className="flex items-end gap-0.5 h-3 px-0.5">
                    <span className={`w-0.5 rounded-full transition-all duration-300 ${pingColor.bars >= 1 ? `${pingColor.dot} h-1.5` : 'bg-white/20 h-1.5'}`} />
                    <span className={`w-0.5 rounded-full transition-all duration-300 ${pingColor.bars >= 2 ? `${pingColor.dot} h-2.2` : 'bg-white/20 h-2.2'}`} />
                    <span className={`w-0.5 rounded-full transition-all duration-300 ${pingColor.bars >= 3 ? `${pingColor.dot} h-3` : 'bg-white/20 h-3'}`} />
                  </div>

                  {/* Pulsing Status Dot */}
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${pingColor.dot}`} />
                    <span className={`relative inline-flex rounded-full h-2 w-2 ${pingColor.dot}`} />
                  </span>

                  <div className="flex items-baseline gap-0.5">
                    <span className={`font-bold transition-colors duration-300 ${pingColor.text}`}>{ping}</span>
                    <span className="text-[9px] text-white/50 font-bold">ms</span>
                  </div>
                </>
              )}
            </div>

            {/* Sync Tick Rate */}
            <div className="hidden xs:flex items-center gap-1 text-[11px] text-purple-300 font-semibold pr-1">
              <Radio className="w-3 h-3 text-purple-400" />
              <span>{tickRate}Hz</span>
            </div>

            {/* Expand / Close Actions */}
            <div className="flex items-center gap-1 ml-1 pl-1 border-l border-white/10">
              <button
                id="expand-perf-overlay-btn"
                type="button"
                onClick={() => setIsExpanded(true)}
                className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-cyan-300 transition-colors cursor-pointer"
                title="Expand Detailed Performance Graphs & Telemetry"
              >
                <Maximize2 className="w-3 h-3" />
              </button>
              <button
                id="close-perf-overlay-btn"
                type="button"
                onClick={onToggle}
                className="p-1 rounded-lg hover:bg-rose-500/20 text-white/60 hover:text-rose-400 transition-colors cursor-pointer"
                title="Close Performance Overlay [F3/P]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        ) : (
          /* =========================================================================
             DETAILED EXPANDED PERFORMANCE & NETWORK TELEMETRY PANEL
             ========================================================================= */
          <div
            id="perf-overlay-expanded"
            className="w-76 sm:w-88 p-3.5 sm:p-4 rounded-3xl bg-black/92 backdrop-blur-2xl border border-cyan-500/50 shadow-[0_0_40px_rgba(0,0,0,0.9),0_0_25px_rgba(0,245,255,0.2)] select-none"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  PERFORMANCE MONITOR
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  id="minimize-perf-overlay-btn"
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                  title="Minimize to Compact Bar"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  id="close-perf-overlay-expanded-btn"
                  type="button"
                  onClick={onToggle}
                  className="p-1 rounded-lg hover:bg-rose-500/20 text-white/60 hover:text-rose-400 transition-colors cursor-pointer"
                  title="Close Overlay [F3/P]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Primary Metrics Row */}
            <div className="grid grid-cols-3 gap-2 my-3">
              {/* Local FPS */}
              <div className={`p-2 rounded-xl border ${fpsColor.bg} ${fpsColor.border} text-center`}>
                <div className="text-[9px] text-white/50 uppercase font-bold tracking-wider">Framerate</div>
                <div className={`text-lg font-black ${fpsColor.text}`}>
                  {Math.round(fps)} <span className="text-[9px] font-bold">FPS</span>
                </div>
                <div className="text-[9px] text-white/40 font-mono">1% Low: {low1PercentFps}</div>
              </div>

              {/* Local Frame Time */}
              <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-center">
                <div className="text-[9px] text-white/50 uppercase font-bold tracking-wider">Frame Time</div>
                <div className="text-lg font-black text-cyan-300">
                  {frameTime.toFixed(1)} <span className="text-[9px] font-bold">ms</span>
                </div>
                <div className="text-[9px] text-white/40 font-mono">Avg: {avgFrameTime.toFixed(1)}ms</div>
              </div>

              {/* WebSocket Latency (RTT) with Dynamic Feedback */}
              <div className={`p-2 rounded-xl border ${pingColor.bg} ${pingColor.border} text-center transition-all duration-300 ${pingColor.glow}`}>
                <div className="flex items-center justify-center gap-1 text-[9px] text-white/50 uppercase font-bold tracking-wider mb-0.5">
                  <Wifi className={`w-2.5 h-2.5 ${pingColor.text}`} />
                  <span>WebSocket Ping</span>
                </div>
                <div className={`text-lg font-black ${pingColor.text} flex items-center justify-center gap-1`}>
                  <span>{ping}</span>
                  <span className="text-[9px] font-bold text-white/60">ms</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 mt-0.5">
                  <span className={`text-[8px] px-1.5 py-0.2 rounded border font-bold uppercase ${pingColor.badge}`}>
                    {pingColor.status}
                  </span>
                  <span className="text-[9px] text-white/40 font-mono">±{jitter}ms</span>
                </div>
              </div>
            </div>

            {/* Dynamic Connection Quality Awareness & Predefined Thresholds Bar */}
            <div className="mb-3 p-2 rounded-2xl bg-black/60 border border-white/10">
              <div className="flex items-center justify-between text-[9px] text-white/50 uppercase font-bold mb-1.5">
                <span className="flex items-center gap-1">
                  <Radio className={`w-3 h-3 ${pingColor.text}`} />
                  <span>Latency Threshold Range</span>
                </span>
                <span className={`font-mono font-bold ${pingColor.text}`}>{pingColor.label}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[9px] font-bold text-center">
                {/* Optimal Range (<50ms) */}
                <div
                  className={`p-1 rounded-lg border transition-all ${
                    pingColor.level === 'good'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.3)] ring-1 ring-emerald-400/40'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>&le; 50ms</span>
                  </div>
                  <div className="text-[8px] font-medium opacity-80">Optimal</div>
                </div>

                {/* Moderate Range (50-100ms) */}
                <div
                  className={`p-1 rounded-lg border transition-all ${
                    pingColor.level === 'moderate'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.3)] ring-1 ring-amber-400/40'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>51-100ms</span>
                  </div>
                  <div className="text-[8px] font-medium opacity-80">Moderate</div>
                </div>

                {/* Poor Range (>100ms) */}
                <div
                  className={`p-1 rounded-lg border transition-all ${
                    pingColor.level === 'poor'
                      ? 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.3)] ring-1 ring-rose-400/40'
                      : 'bg-white/5 border-white/5 text-white/40'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                    <span>&gt; 100ms</span>
                  </div>
                  <div className="text-[8px] font-medium opacity-80">High Latency</div>
                </div>
              </div>
            </div>

            {/* Live Frame-Time Oscilloscope Sparkline Graph */}
            <div className="mb-3 p-2.5 rounded-2xl bg-black/60 border border-white/10">
              <div className="flex items-center justify-between text-[9px] text-white/50 uppercase font-bold mb-1">
                <span>Frame-Time Oscillation (Recent 30 Frames)</span>
                <span className="text-cyan-400">{frameTime.toFixed(1)} ms</span>
              </div>
              <div className="relative w-full h-8 flex items-center justify-center bg-cyan-950/20 rounded-xl overflow-hidden px-1">
                {/* 16.6ms 60fps Target Baseline Reference */}
                <div className="absolute inset-x-0 top-1/2 border-b border-dashed border-white/15" />
                <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}>
                  <polyline
                    fill="none"
                    stroke="#00F5FF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                  />
                </svg>
              </div>
              <div className="flex items-center justify-between text-[8px] text-white/40 mt-1 font-mono">
                <span>Min: {minFrameTime.toFixed(1)}ms</span>
                <span className="text-emerald-400 font-bold">Target 60Hz: 16.6ms</span>
                <span>Max: {maxFrameTime.toFixed(1)}ms</span>
              </div>
            </div>

            {/* Match Room & Network Mesh Details */}
            <div className="space-y-1.5 text-[11px] mb-3">
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-white/60 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Protocol Engine</span>
                </span>
                <span className="font-bold text-cyan-300">WSS Full-Duplex Relay</span>
              </div>

              {/* Network Reconnection & Sync State */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-white/60 flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Network Sync State</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      netStatus === 'connecting'
                        ? 'bg-amber-400 animate-ping'
                        : netStatus === 'disconnected'
                        ? 'bg-rose-400'
                        : netStatus === 'local'
                        ? 'bg-indigo-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`font-bold uppercase ${
                      netStatus === 'connecting'
                        ? 'text-amber-300 animate-pulse'
                        : netStatus === 'disconnected'
                        ? 'text-rose-300'
                        : netStatus === 'local'
                        ? 'text-indigo-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {netStatus === 'connecting'
                      ? reconnectCountdown !== null ? `Reconnecting in ${reconnectCountdown}s` : 'Reconnecting...'
                      : netStatus === 'disconnected'
                      ? 'Disconnected'
                      : netStatus === 'local'
                      ? 'Local Bot Mesh'
                      : 'Live Synced'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10">
                <span className="text-white/60 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-400" />
                  <span>Synchronized Pilots</span>
                </span>
                <span className="font-bold text-white">
                  {players.length > 0 ? players.length : connectedCount} / 8 Pilots Active
                </span>
              </div>
            </div>

            {/* Quick Diagnostic Copy Button & Hotkey Reminder */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[9px] text-white/50">
              <span className="text-white/40">Toggle Hotkey: [F3] or [P]</span>
              <button
                id="copy-perf-telemetry-btn"
                type="button"
                onClick={handleCopyDiagnostics}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-300 font-bold transition-all cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied JSON!' : 'Copy Telemetry'}</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
