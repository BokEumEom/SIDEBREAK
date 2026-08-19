import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PilotProfile,
  PilotAvatarId,
  PILOT_AVATARS,
  NEON_COLORS,
  Player,
} from '../types';
import { PilotAvatarIcon } from './PilotAvatarIcon';
import {
  User,
  Check,
  Sparkles,
  X,
  Shuffle,
  Shield,
  Trophy,
  Zap,
  Save,
  Crosshair,
  Flame,
  Radio,
  Cpu,
  Atom,
  Crown,
  Eye,
  Terminal,
  Skull,
} from 'lucide-react';
import { getLifetimeStats } from '../services/storage';

interface PilotProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PilotProfile;
  onSaveProfile: (profile: Partial<PilotProfile>) => void;
  localPlayer: Player;
}

const CALLSIGN_PRESETS = [
  'CYBER_VIPER',
  'NEON_VALKYRIE',
  'PULSE_RUNNER',
  'CHRONO_GHOST',
  'VOID_HUNTER',
  'APEX_STRYKER',
  'SOLAR_BLAZE',
  'QUANTUM_RAID',
  'NEXUS_PRIME',
  'GLITCH_PHANTOM',
  'TITAN_AEGIS',
  'SYNTH_OVERDRIVE',
];

export const PilotProfileModal: React.FC<PilotProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
  localPlayer,
}) => {
  const [name, setName] = useState(profile.pilotName || 'CyberPilot');
  const [selectedAvatar, setSelectedAvatar] = useState<PilotAvatarId>(profile.avatarId || 'quantum_atom');
  const [selectedColor, setSelectedColor] = useState<string>(profile.neonColor || localPlayer.color || '#00F5FF');
  const [savedBanner, setSavedBanner] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'energy' | 'combat' | 'cyber' | 'apex'>('all');

  const lifetimeStats = getLifetimeStats();

  const handleRandomCallsign = () => {
    const random = CALLSIGN_PRESETS[Math.floor(Math.random() * CALLSIGN_PRESETS.length)];
    setName(random);
    handleApplyChange({ pilotName: random });
  };

  const handleApplyChange = (changes: Partial<PilotProfile>) => {
    const updated = {
      pilotName: changes.pilotName !== undefined ? changes.pilotName : name,
      avatarId: changes.avatarId || selectedAvatar,
      neonColor: changes.neonColor || selectedColor,
      updatedAt: Date.now(),
    };
    onSaveProfile(updated);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  };

  const handleSelectAvatar = (id: PilotAvatarId) => {
    setSelectedAvatar(id);
    handleApplyChange({ avatarId: id });
  };

  const handleSelectColor = (hex: string) => {
    setSelectedColor(hex);
    handleApplyChange({ neonColor: hex });
  };

  const handleNameChange = (val: string) => {
    const sanitized = val.slice(0, 16);
    setName(sanitized);
    handleApplyChange({ pilotName: sanitized });
  };

  const avatarList = Object.values(PILOT_AVATARS).filter(
    (a) => selectedCategory === 'all' || a.category === selectedCategory
  );

  const activeAvatarCfg = PILOT_AVATARS[selectedAvatar] || PILOT_AVATARS.quantum_atom;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id="pilot-profile-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xl overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            id="pilot-profile-modal-card"
            initial={{ opacity: 0, scale: 0.92, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 15 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="relative w-full max-w-3xl bg-[#090b10] border border-cyan-500/40 rounded-3xl p-5 sm:p-7 shadow-[0_0_50px_rgba(0,245,255,0.2)] text-white font-sans overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient Corner Glows */}
            <div
              className="absolute -top-24 -left-24 w-60 h-60 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ backgroundColor: selectedColor }}
            />
            <div className="absolute -bottom-24 -right-24 w-60 h-60 rounded-full blur-3xl opacity-15 bg-cyan-500 pointer-events-none" />

            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10">
              <div className="flex items-center gap-3">
                <div
                  className="p-2.5 rounded-2xl border"
                  style={{
                    backgroundColor: `${selectedColor}20`,
                    borderColor: `${selectedColor}60`,
                    boxShadow: `0 0 15px ${selectedColor}40`,
                  }}
                >
                  <User className="w-5 h-5" style={{ color: selectedColor }} />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black italic tracking-tighter uppercase text-white flex items-center gap-2">
                    PILOT <span style={{ color: selectedColor }}>DOSSIER</span>
                  </h2>
                  <p className="text-white/50 text-xs font-mono">
                    PERSISTENT AVATAR & CALL-SIGN IDENTITY (LOCAL STORAGE)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {savedBanner && (
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-xs font-mono font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>SAVED</span>
                  </motion.div>
                )}

                <button
                  id="close-profile-modal-btn"
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400 text-white/70 hover:text-white transition-colors cursor-pointer"
                  title="Close Profile (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5 relative z-10">
              {/* Left Column: Live Pilot Badge Preview */}
              <div className="md:col-span-5 flex flex-col gap-4">
                <div
                  className="p-5 rounded-3xl border flex flex-col items-center text-center relative overflow-hidden transition-all"
                  style={{
                    background: `linear-gradient(145deg, rgba(0,0,0,0.9) 0%, ${selectedColor}15 100%)`,
                    borderColor: `${selectedColor}50`,
                    boxShadow: `0 0 25px ${selectedColor}25`,
                  }}
                >
                  {/* Avatar Large Showcase */}
                  <div className="relative mb-3 group">
                    <PilotAvatarIcon
                      avatarId={selectedAvatar}
                      color={selectedColor}
                      size="2xl"
                      showGlow={true}
                    />
                    <div
                      className="absolute -inset-2 rounded-3xl blur-md opacity-30 pointer-events-none"
                      style={{ backgroundColor: selectedColor }}
                    />
                  </div>

                  {/* Name and Tagline */}
                  <h3 className="text-xl font-black tracking-tight text-white uppercase font-mono">
                    {name || 'CyberPilot'}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/10 font-mono text-[10px] font-bold text-white/70">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span style={{ color: selectedColor }}>{activeAvatarCfg.name}</span>
                  </div>
                  <p className="text-white/50 text-xs font-mono italic mt-2 max-w-[220px]">
                    "{activeAvatarCfg.tagline}"
                  </p>

                  {/* Lifetime Stat Pill preview */}
                  <div className="w-full mt-4 pt-3 border-t border-white/10 grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
                    <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                      <span className="text-white/40 block text-[8px] uppercase">Elims</span>
                      <span className="text-sm font-black text-rose-400">{lifetimeStats.totalEliminations}</span>
                    </div>
                    <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                      <span className="text-white/40 block text-[8px] uppercase">Wins</span>
                      <span className="text-sm font-black text-amber-400">{lifetimeStats.victories}</span>
                    </div>
                    <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                      <span className="text-white/40 block text-[8px] uppercase">Streak</span>
                      <span className="text-sm font-black text-orange-400 flex items-center justify-center gap-0.5">
                        <Flame className="w-3 h-3 fill-orange-400 text-orange-400" />
                        {lifetimeStats.winStreak || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Neon Color Palette */}
                <div className="bg-black/50 p-4 rounded-2xl border border-white/10">
                  <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50 block mb-2">
                    NEON SIGNATURE COLOR
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {NEON_COLORS.map((nc) => {
                      const isSelected = selectedColor === nc.hex;
                      return (
                        <button
                          key={nc.hex}
                          id={`profile-color-btn-${nc.name.replace(/\s+/g, '-').toLowerCase()}`}
                          type="button"
                          onClick={() => handleSelectColor(nc.hex)}
                          className={`h-8 rounded-xl flex items-center justify-center border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-white scale-105 shadow-[0_0_12px_' + nc.hex + ']'
                              : 'border-transparent opacity-75 hover:opacity-100 hover:scale-102'
                          }`}
                          style={{ backgroundColor: nc.hex }}
                          title={nc.name}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Name Editor & Avatar Symbol Grid */}
              <div className="md:col-span-7 flex flex-col gap-4">
                {/* Call-Sign Input with Randomizer */}
                <div className="bg-black/50 p-4 rounded-2xl border border-white/10">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50">
                      PILOT CALL-SIGN (NAME)
                    </label>
                    <button
                      id="randomize-callsign-btn"
                      type="button"
                      onClick={handleRandomCallsign}
                      className="flex items-center gap-1 text-[11px] font-mono text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <Shuffle className="w-3 h-3" />
                      <span>Randomize</span>
                    </button>
                  </div>
                  <input
                    id="profile-pilot-name-input"
                    type="text"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    maxLength={16}
                    placeholder="Enter call-sign..."
                    className="w-full bg-black/80 border border-white/15 rounded-xl px-4 py-2.5 text-white font-mono font-bold text-sm focus:outline-none focus:border-cyan-400 shadow-inner"
                  />
                  <div className="flex items-center justify-between mt-1 text-[10px] font-mono text-white/40">
                    <span>1-16 Characters</span>
                    <span className="text-emerald-400 flex items-center gap-1">
                      <Check className="w-2.5 h-2.5" /> Auto-persisted to browser storage
                    </span>
                  </div>
                </div>

                {/* Avatar Symbol Selector */}
                <div className="bg-black/50 p-4 rounded-2xl border border-white/10 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/50">
                      SELECT NEON AVATAR SYMBOL ({Object.keys(PILOT_AVATARS).length})
                    </label>

                    {/* Category Filter Chips */}
                    <div className="flex items-center gap-1">
                      {(['all', 'energy', 'combat', 'cyber', 'apex'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2 py-0.5 rounded-lg text-[9px] font-mono uppercase font-bold transition-all cursor-pointer ${
                            selectedCategory === cat
                              ? 'bg-cyan-500/30 border border-cyan-400 text-cyan-300'
                              : 'bg-white/5 border border-white/10 text-white/50 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Avatar Icons Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 sm:max-h-72 overflow-y-auto pr-1">
                    {avatarList.map((avatar) => {
                      const isSelected = selectedAvatar === avatar.id;
                      return (
                        <button
                          key={avatar.id}
                          id={`avatar-choice-${avatar.id}`}
                          type="button"
                          onClick={() => handleSelectAvatar(avatar.id)}
                          className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all group cursor-pointer ${
                            isSelected
                              ? 'bg-white/15 border-cyan-400 shadow-[0_0_15px_rgba(0,245,255,0.3)] scale-[1.02]'
                              : 'bg-black/40 border-white/10 hover:border-cyan-400/60 hover:bg-white/5'
                          }`}
                        >
                          <PilotAvatarIcon
                            avatarId={avatar.id}
                            color={isSelected ? selectedColor : avatar.accentColor}
                            size="md"
                            showGlow={isSelected}
                          />
                          <div className="truncate">
                            <div className="text-xs font-bold text-white truncate group-hover:text-cyan-300 font-mono">
                              {avatar.name}
                            </div>
                            <div className="text-[9px] text-white/40 uppercase font-mono font-medium truncate">
                              {avatar.category}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-2 text-xs font-mono text-white/50">
                <Shield className="w-4 h-4 text-cyan-400" />
                <span>Profile permanently synced to your browser session.</span>
              </div>

              <button
                id="save-profile-modal-btn"
                type="button"
                onClick={onClose}
                className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-black font-mono font-bold text-sm shadow-[0_0_20px_rgba(0,245,255,0.4)] transition-all cursor-pointer hover:scale-105"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>CONFIRM & RETURN TO LOBBY</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
