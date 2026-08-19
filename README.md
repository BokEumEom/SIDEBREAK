# ⚡ SIDE BREAK: 8-Player Neon Survival Pong

> **Defend your wall. When eliminated, become a Saboteur and bend the rules of physics.**

**SIDE BREAK** is an intense, fast-paced 8-player real-time neon survival pong arena battle with shrinking geometric polygons, multi-ball kinetic physics, interactive saboteur trap deployment, customizable pilot identities, ranked leaderboards, and 7 immersive atmospheric realms.

---

## 🎮 Core Gameplay & Rules

- **8-Player Survival Polygon**: Up to 8 human players and AI bots battle inside a regular octagon. Each player controls a paddle defending their dedicated perimeter wall.
- **Shrinking Arena**: Whenever a player loses all lives, their wall collapses and the arena morphs dynamically (8-gon ➔ 7-gon ➔ ... ➔ 3-gon triangle ➔ 2-player showdown duel).
- **Life Pips & Ping Telemetry**: Each player's live status, call-sign, life pips (수명), and real-time network latency (Ping in ms) are displayed cleanly around their arena wall perimeter without obstructing the active play area.
- **Power-Ups & Buffs**:
  - 🛡️ **Aegis Shield**: Deploys a shimmering hex-barrier over your wall that deflects incoming lethal balls once.
  - ⚡ **Double Paddle (2X)**: Doubles your paddle width with electric neon plasma for impenetrable defense.
  - 🚀 **Hyper Ball**: Increases ball speed and adds kinetic trail distortion.

---

## 💀 Saboteur Trap Arsenal (Eliminated Player Mode)

When eliminated, you are not just a spectator — you become an active **Saboteur** with energy points to deploy lethal traps directly into the arena:

1. 📍 **Kinetic Bouncing Pegs**: Rigid neon posts that violently deflect balls in unpredictable angles.
2. 🌀 **Gravity Well Singularity**: Vortex core that pulls incoming balls toward its swirling event horizon.
3. ⚔️ **Kinetic Blade Spinners**: High-speed revolving energy bars that accelerate balls on contact.
4. 👻 **Ghost Paddle Defense**: Ethereal phantom paddle traces providing subtle residual tactical feedback without blocking the gameplay screen.

---

## 🌌 7 Dynamic Atmospheric Realms

Players can cycle through or battle across 7 distinct arena environments, each featuring unique visuals, background soundscapes, and physics alterations:

| Realm | Aesthetics & Effects | Environmental Hazards |
|---|---|---|
| **Cyber Grid** | Holographic PCB traces, micro-traces, crosshairs | Digital coordinate grid interference |
| **Synthwave Sunset** | Retro 80s sun wireframes, palm neon vectors, horizon glow | Outrun retro friction modifiers |
| **Supernova Cosmic** | Stellar plasma corona, accretion disk, gravity lensing | **Thermonuclear Shockwaves** that blast balls outward |
| **Volcanic Magma** | Molten rock cracks, glowing lava veins, floating embers | Heat turbulence & magma velocity spikes |
| **Frozen Void** | Sub-zero crystalline ice dendrites, frost fractal branches | Sub-zero ice friction & drifting ice crystals |
| **Abyssal Deep** | Bioluminescent deep-sea trenches, sonar pulse rings | High fluid drag & hydrodynamic curvature |
| **Glitch Terminal** | CRT phosphor scanlines, memory corruptions, matrix rain | **Chaos Inversion Events** shifting ball vectors |

---

## 🕹️ Controls & Keybindings

### 🖥️ Desktop / Keyboard & Mouse
- **Paddle Movement**: Move Mouse left/right along your wall boundary, or use **`A` / `D`** / **`←` / `→`** arrow keys.
- **Saboteur Trap Placement**: Hover cursor into arena and **Left-Click** to drop selected trap.
- **Trap Selection**: Keys **`1`** (Peg), **`2`** (Gravity Well), **`3`** (Spinner).
- **Spectator / Saboteur Toggle**: Press **`V`** to switch between Free-Cam Spectator Mode and Saboteur Arsenal.
- **In-Game Chat**: Press **`C`** or **`Enter`** to open real-time peer chat.
- **Room Diagnostics Telemetry**: Press **`P`** to view latency, jitter, and P2P synchronization diagnostics.

### 📱 Mobile & Touch Devices
- **Paddle Movement**: Touch and drag anywhere on your wall quadrant.
- **Trap Placement**: Tap trap icon from bottom tray and tap canvas location to deploy.
- **Responsive UI**: Optimized single-row navigation tabs (`Arena`, `Leaderboard`, `Achievements`) adapted for all mobile aspect ratios.

---

## 🏆 Pilot Customization, Progression & Anti-Desertion

- **Custom Pilot Profiles**: Choose custom pilot call-signs, neon chassis colors, avatar icons, and holographic profile banners.
- **Milestones & Badges**: Unlock achievements including *"100 Bounces in a Match"*, *"5 Consecutive Wins"*, *"Aegis Sentinel"*, and *"Master Saboteur"*.
- **Live Leaderboard**: Real-time ranked leaderboards tracking total wins, bounce volume, win streaks, and match records.
- **Anti-Desertion / Rage Quit Penalty**: Persistent deterrent system resetting forfeited win streaks and recording match abandonment logs to encourage fair, completed matches.
- **In-Game Chat**: Integrated peer-to-peer messaging system with low-latency broadcasts and acoustic sound alerts.

---

## 🛠️ Technology Stack

- **Framework**: React 18 with TypeScript & Vite
- **Rendering**: Canvas 2D HTML5 High-Performance Custom Rendering Engine (60+ FPS)
- **Styling**: Tailwind CSS with custom neon glassmorphism utilities & Lucide Icons
- **Animation**: `motion/react` (Framer Motion)
- **Audio**: Web Audio API Procedural Synthesizer & Sound FX Engine (zero external audio asset latency)
- **Networking**: Peer-to-Peer Real-Time WebSocket / WebRTC Protocol with Client Prediction & Hermite Interpolation
