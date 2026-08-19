import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'motion/react';
import { sound } from '../audio';
import { ArenaAestheticId, ARENA_AESTHETICS } from '../types';
import { Activity, Volume2, VolumeX, Sparkles, Disc } from 'lucide-react';

interface AudioVisualizerProps {
  arenaAesthetic?: ArenaAestheticId;
  soundMuted?: boolean;
  onToggleSound?: () => void;
  barCount?: number;
  className?: string;
  showDetails?: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  arenaAesthetic = 'cybergrid',
  soundMuted = false,
  onToggleSound,
  barCount = 12,
  className = '',
  showDetails = true,
}) => {
  const [frequencies, setFrequencies] = useState<number[]>(() => new Array(barCount).fill(0.08));
  const [isPeakBeat, setIsPeakBeat] = useState(false);
  const [peakGlowIntensity, setPeakGlowIntensity] = useState(0);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const animFrameRef = useRef<number | null>(null);

  const aesthetic = ARENA_AESTHETICS[arenaAesthetic] || ARENA_AESTHETICS.cybergrid;

  useEffect(() => {
    let lastPeakTime = 0;

    const updateAudioData = (time: number) => {
      const data = sound.getAudioFrequencyData(barCount);
      setFrequencies(data.bars);
      setIsAudioActive(data.isPlaying && !soundMuted);

      if (data.isPeak && !soundMuted) {
        setIsPeakBeat(true);
        setPeakGlowIntensity(data.peakIntensity);
        lastPeakTime = time;
      } else if (time - lastPeakTime > 180) {
        setIsPeakBeat(false);
        setPeakGlowIntensity((prev) => Math.max(0, prev * 0.85));
      }

      animFrameRef.current = requestAnimationFrame(updateAudioData);
    };

    animFrameRef.current = requestAnimationFrame(updateAudioData);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [barCount, soundMuted]);

  // Color mapping based on current arena aesthetic
  const getThemeColor = () => {
    switch (arenaAesthetic) {
      case 'volcanic':
        return {
          primary: '#FF4400',
          secondary: '#FFAA00',
          glow: 'rgba(255, 68, 0, 0.9)',
          bg: 'bg-orange-950/70',
          border: 'border-orange-500/50',
          text: 'text-orange-400',
        };
      case 'abyssal':
        return {
          primary: '#00F0FF',
          secondary: '#0088FF',
          glow: 'rgba(0, 240, 255, 0.9)',
          bg: 'bg-cyan-950/70',
          border: 'border-cyan-500/50',
          text: 'text-cyan-400',
        };
      case 'glitch':
        return {
          primary: '#FF007F',
          secondary: '#00F5FF',
          glow: 'rgba(255, 0, 127, 0.9)',
          bg: 'bg-fuchsia-950/70',
          border: 'border-fuchsia-500/50',
          text: 'text-fuchsia-400',
        };
      case 'supernova':
        return {
          primary: '#BD00FF',
          secondary: '#FFB800',
          glow: 'rgba(189, 0, 255, 0.9)',
          bg: 'bg-purple-950/70',
          border: 'border-purple-500/50',
          text: 'text-purple-300',
        };
      case 'synthwave':
        return {
          primary: '#FF0055',
          secondary: '#FFDD00',
          glow: 'rgba(255, 0, 85, 0.9)',
          bg: 'bg-pink-950/70',
          border: 'border-pink-500/50',
          text: 'text-pink-400',
        };
      case 'frozen':
        return {
          primary: '#70E4FF',
          secondary: '#FFFFFF',
          glow: 'rgba(112, 228, 255, 0.9)',
          bg: 'bg-sky-950/70',
          border: 'border-sky-400/50',
          text: 'text-sky-300',
        };
      case 'cybergrid':
      default:
        return {
          primary: '#00F5FF',
          secondary: '#39FF14',
          glow: 'rgba(0, 245, 255, 0.9)',
          bg: 'bg-cyan-950/70',
          border: 'border-cyan-500/50',
          text: 'text-cyan-400',
        };
    }
  };

  const theme = getThemeColor();

  return (
    <div
      id="hud-audio-visualizer"
      onClick={onToggleSound}
      role="button"
      tabIndex={0}
      title={soundMuted ? 'Audio Muted (Click to enable)' : 'BGM Real-Time Frequency Synthesizer (Click to mute)'}
      className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-xl border backdrop-blur-xl transition-all duration-150 cursor-pointer select-none font-mono ${
        theme.bg
      } ${theme.border} ${className}`}
      style={{
        boxShadow: isPeakBeat
          ? `0 0 22px ${theme.glow}, inset 0 0 12px ${theme.glow}`
          : peakGlowIntensity > 0.2
          ? `0 0 14px ${theme.glow}`
          : `0 0 8px rgba(0,0,0,0.5)`,
        borderColor: isPeakBeat ? '#FFFFFF' : undefined,
      }}
    >
      {/* Beat Pulse Ambient Halo */}
      {isPeakBeat && (
        <motion.div
          initial={{ opacity: 0.8, scale: 0.95 }}
          animate={{ opacity: 0, scale: 1.25 }}
          transition={{ duration: 0.3 }}
          className="absolute inset-0 rounded-xl pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${theme.glow} 0%, transparent 80%)`,
          }}
        />
      )}

      {/* Audio Icon with Spinning Disc or Activity Indicator */}
      <div className="relative flex items-center justify-center shrink-0">
        {soundMuted ? (
          <VolumeX className="w-3.5 h-3.5 text-rose-400" />
        ) : (
          <div className="relative flex items-center justify-center">
            <Activity
              className={`w-3.5 h-3.5 transition-transform duration-100 ${theme.text} ${
                isPeakBeat ? 'scale-125' : 'scale-100'
              }`}
            />
            {isPeakBeat && (
              <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#fff] animate-ping" />
            )}
          </div>
        )}
      </div>

      {/* Frequency Equalizer Bars */}
      <div className="flex items-end gap-[2.5px] h-4.5 sm:h-5 w-auto px-0.5">
        {frequencies.map((heightRatio, idx) => {
          const clampedHeight = soundMuted ? 0.08 : Math.max(0.08, Math.min(1, heightRatio));
          const isHighBar = clampedHeight > 0.65;
          const isMidBar = clampedHeight > 0.35;

          return (
            <div
              key={idx}
              className="relative w-[3px] sm:w-[3.5px] rounded-t-sm transition-all duration-75 overflow-hidden flex flex-col justify-end"
              style={{
                height: `${Math.round(clampedHeight * 100)}%`,
                backgroundColor: soundMuted
                  ? 'rgba(255,255,255,0.15)'
                  : isPeakBeat
                  ? idx % 2 === 0
                    ? '#FFFFFF'
                    : theme.primary
                  : isHighBar
                  ? theme.secondary
                  : theme.primary,
                boxShadow: !soundMuted && (isPeakBeat || isHighBar)
                  ? `0 0 8px ${theme.glow}`
                  : undefined,
              }}
            >
              {/* Internal neon bright cap */}
              {!soundMuted && isMidBar && (
                <div
                  className="w-full h-1 rounded-t-sm"
                  style={{
                    backgroundColor: isPeakBeat ? '#FFFFFF' : '#FFFFFF',
                    opacity: isPeakBeat ? 1 : 0.75,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Optional Metadata / Label */}
      {showDetails && (
        <div className="hidden md:flex flex-col text-left pl-0.5 leading-none">
          <div className="flex items-center gap-1 text-[8px] tracking-wider uppercase text-white/50 font-bold">
            <span>BGM EQ</span>
            {isPeakBeat && <Sparkles className="w-2.5 h-2.5 text-yellow-300 animate-spin" />}
          </div>
          <span
            className={`text-[9px] font-black tracking-tight ${
              soundMuted ? 'text-rose-400' : isPeakBeat ? 'text-white' : theme.text
            }`}
          >
            {soundMuted ? 'OFF' : isPeakBeat ? 'PEAK' : isAudioActive ? 'SYNC' : 'IDLE'}
          </span>
        </div>
      )}
    </div>
  );
};
