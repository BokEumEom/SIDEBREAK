import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Player } from '../types';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Award, Zap, ShieldAlert, LogOut, BarChart3 } from 'lucide-react';
import { VictoryEmotes } from './VictoryEmotes';

interface GameOverModalProps {
  winner: Player | null;
  localPlayer?: Player | null;
  totalBounces: number;
  totalTrapsPlaced: number;
  matchDuration: number;
  onRematch: () => void;
  onExitToLobby: () => void;
  onViewSummary: () => void;
  isHost: boolean;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  localPlayer = null,
  totalBounces,
  totalTrapsPlaced,
  matchDuration,
  onRematch,
  onExitToLobby,
  onViewSummary,
  isHost,
}) => {
  useEffect(() => {
    // Launch celebratory fireworks confetti
    const end = Date.now() + 2.5 * 1000;
    const colors = ['#00F5FF', '#FF007F', '#39FF14', '#FFB800', '#9D00FF'];

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors,
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  return (
    <motion.div
      id="game-over-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-xl font-sans overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.88, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.88, opacity: 0, y: 20 }}
        transition={{ type: 'spring', stiffness: 350, damping: 26 }}
        className="w-full max-w-lg max-h-[94dvh] overflow-y-auto bg-[#07090e] border border-white/15 rounded-3xl p-4 sm:p-7 neon-border shadow-2xl text-center text-white flex flex-col items-center"
      >
        {/* Trophy Icon */}
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-cyan-400 to-pink-500 p-0.5 shadow-[0_0_30px_rgba(0,243,255,0.4)] mb-3 animate-bounce">
          <div className="w-full h-full bg-black rounded-[14px] flex items-center justify-center">
            <Trophy className="w-7 h-7 sm:w-8 sm:h-8 text-yellow-400" />
          </div>
        </div>

        <div className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.3em] text-cyan-400 font-bold mb-1">
          ARENA PROTOCOL: COMPLETE
        </div>
        <h2 className="text-2xl sm:text-4xl font-black italic tracking-tighter text-white uppercase mb-1">
          {winner ? `${winner.name} WINS!` : 'DRAW!'}
        </h2>
        <p className="text-white/60 text-xs font-mono max-w-sm mb-3">
          Outlasted all 8 defense walls and endured lethal saboteur traps.
        </p>

        {/* Victory Emotes Stage & Interactive Controls */}
        <VictoryEmotes
          winner={winner}
          localPlayer={localPlayer}
          className="mb-4"
        />

        {/* Stats Bento Grid */}
        <div className="grid grid-cols-3 gap-2.5 w-full mb-4 font-mono">
          <div className="bg-white/5 p-2.5 sm:p-3 rounded-2xl border border-white/10 flex flex-col items-center">
            <Zap className="w-4 h-4 text-cyan-400 mb-0.5" />
            <span className="text-lg sm:text-xl font-black text-white">{totalBounces}</span>
            <span className="text-[9px] text-white/40 uppercase tracking-widest mt-0.5">Bounces</span>
          </div>

          <div className="bg-white/5 p-2.5 sm:p-3 rounded-2xl border border-white/10 flex flex-col items-center">
            <ShieldAlert className="w-4 h-4 text-pink-400 mb-0.5" />
            <span className="text-lg sm:text-xl font-black text-white">{totalTrapsPlaced}</span>
            <span className="text-[9px] text-white/40 uppercase tracking-widest mt-0.5">Traps Set</span>
          </div>

          <div className="bg-white/5 p-2.5 sm:p-3 rounded-2xl border border-white/10 flex flex-col items-center">
            <Award className="w-4 h-4 text-purple-400 mb-0.5" />
            <span className="text-lg sm:text-xl font-black text-white">{formatTime(matchDuration)}</span>
            <span className="text-[9px] text-white/40 uppercase tracking-widest mt-0.5">Duration</span>
          </div>
        </div>

        {/* Primary View Match Breakdown Button */}
        <button
          id="view-summary-btn"
          type="button"
          onClick={onViewSummary}
          className="w-full flex items-center justify-center gap-2 py-3 px-5 mb-3 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 hover:border-cyan-400 text-cyan-300 font-mono font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_15px_rgba(0,245,255,0.2)]"
        >
          <BarChart3 className="w-4 h-4" />
          View Detailed Match Summary & Stats →
        </button>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full font-mono">
          <button
            id="rematch-btn"
            type="button"
            onClick={onRematch}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-500 hover:from-cyan-300 hover:to-pink-400 text-black font-black text-xs sm:text-sm uppercase italic tracking-wider transition-all shadow-[0_0_20px_rgba(0,243,255,0.4)] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 stroke-[3]" />
            Rematch
          </button>
          <button
            id="lobby-return-btn"
            type="button"
            onClick={onExitToLobby}
            className="w-full sm:w-auto py-3 px-6 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs sm:text-sm transition-colors border border-white/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 inline-block mr-1.5" />
            Lobby
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};


