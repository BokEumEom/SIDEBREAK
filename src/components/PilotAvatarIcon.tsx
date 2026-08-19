import React from 'react';
import { PilotAvatarId, PILOT_AVATARS } from '../types';
import {
  Atom,
  Zap,
  Crown,
  Skull,
  Flame,
  Terminal,
  Sparkles,
  Shield,
  Crosshair,
  Eye,
  Radio,
  Cpu,
  Bot,
  User,
} from 'lucide-react';

interface PilotAvatarIconProps {
  avatarId?: PilotAvatarId | string;
  isBot?: boolean;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  showGlow?: boolean;
  className?: string;
}

export const PilotAvatarIcon: React.FC<PilotAvatarIconProps> = ({
  avatarId = 'quantum_atom',
  isBot = false,
  color = '#00F5FF',
  size = 'md',
  showGlow = true,
  className = '',
}) => {
  const cfg = PILOT_AVATARS[avatarId as PilotAvatarId] || PILOT_AVATARS.quantum_atom;
  const accentColor = color || cfg.accentColor;

  const getSizeClasses = () => {
    switch (size) {
      case 'xs':
        return {
          container: 'w-5 h-5 rounded-md',
          icon: 'w-3 h-3',
        };
      case 'sm':
        return {
          container: 'w-7 h-7 rounded-lg',
          icon: 'w-4 h-4',
        };
      case 'lg':
        return {
          container: 'w-12 h-12 rounded-2xl',
          icon: 'w-6 h-6',
        };
      case 'xl':
        return {
          container: 'w-16 h-16 rounded-3xl',
          icon: 'w-8 h-8',
        };
      case '2xl':
        return {
          container: 'w-20 h-20 rounded-3xl',
          icon: 'w-10 h-10',
        };
      case 'md':
      default:
        return {
          container: 'w-9 h-9 rounded-xl',
          icon: 'w-5 h-5',
        };
    }
  };

  const sz = getSizeClasses();

  const renderIcon = () => {
    if (isBot) {
      return <Bot className={sz.icon} style={{ color: accentColor }} />;
    }

    switch (avatarId) {
      case 'plasma_bolt':
        return <Zap className={sz.icon} style={{ color: accentColor }} />;
      case 'nexus_crown':
        return <Crown className={sz.icon} style={{ color: accentColor }} />;
      case 'cyber_skull':
        return <Skull className={sz.icon} style={{ color: accentColor }} />;
      case 'phoenix_flame':
        return <Flame className={sz.icon} style={{ color: accentColor }} />;
      case 'matrix_terminal':
        return <Terminal className={sz.icon} style={{ color: accentColor }} />;
      case 'cyber_star':
        return <Sparkles className={sz.icon} style={{ color: accentColor }} />;
      case 'neon_shield':
        return <Shield className={sz.icon} style={{ color: accentColor }} />;
      case 'radar_target':
        return <Crosshair className={sz.icon} style={{ color: accentColor }} />;
      case 'void_eye':
        return <Eye className={sz.icon} style={{ color: accentColor }} />;
      case 'hazard_bio':
        return <Radio className={sz.icon} style={{ color: accentColor }} />;
      case 'glitch_cpu':
        return <Cpu className={sz.icon} style={{ color: accentColor }} />;
      case 'quantum_atom':
      default:
        return <Atom className={sz.icon} style={{ color: accentColor }} />;
    }
  };

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center border transition-all ${sz.container} ${className}`}
      style={{
        backgroundColor: `${accentColor}18`,
        borderColor: `${accentColor}60`,
        boxShadow: showGlow ? `0 0 12px ${accentColor}35` : 'none',
      }}
      title={isBot ? 'AI Combat Node' : `${cfg.name} • ${cfg.tagline}`}
    >
      {renderIcon()}
      {/* Subtle corner tech accent */}
      <span
        className="absolute top-0.5 right-0.5 w-1 h-1 rounded-full opacity-70"
        style={{ backgroundColor: accentColor }}
      />
    </div>
  );
};
