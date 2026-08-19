import { Player, Ball, ArenaVertex, TrapInfo, TrapType, TRAP_CONFIGS } from './types';
import { pointSegmentDistance } from './physics';

export class BotManager {
  private lastTrapTimes: Map<string, Record<TrapType, number>> = new Map();

  constructor() {}

  public updateBots(
    dt: number,
    players: Player[],
    ball: Ball,
    vertices: ArenaVertex[],
    traps: TrapInfo[],
    arenaRadius: number,
    arenaCenter: { x: number; y: number },
    onSpawnTrap: (trap: Omit<TrapInfo, 'id'>) => void
  ) {
    const count = vertices.length;
    const totalCount = players.length;
    const now = Date.now();

    // Dynamic difficulty shrink progress (0.0 = full 8-player arena, 1.0 = final 1v1 duel with 2 players)
    const shrinkProgress = totalCount > 2
      ? Math.max(0, Math.min(1, (totalCount - Math.max(2, count)) / (totalCount - 2)))
      : 0;

    for (const player of players) {
      if (!player.isBot) continue;

      if (!player.isEliminated) {
        // 1. SURVIVOR BOT: Dynamic Scaling Paddle Control
        const vertIndex = vertices.findIndex((v) => v.playerId === player.id);
        if (vertIndex === -1) continue;

        const v0 = vertices[vertIndex];
        const v1 = vertices[(vertIndex + 1) % count];

        // Edge vector & length
        const edx = v1.x - v0.x;
        const edy = v1.y - v0.y;
        const edgeLen = Math.hypot(edx, edy);
        if (edgeLen === 0) continue;

        // Inward normal for this defensive edge
        const midX = (v0.x + v1.x) / 2;
        const midY = (v0.y + v1.y) / 2;
        let inNx = -edy / edgeLen;
        let inNy = edx / edgeLen;
        if (inNx * (arenaCenter.x - midX) + inNy * (arenaCenter.y - midY) < 0) {
          inNx = -inNx;
          inNy = -inNy;
        }

        // Check if ball is moving towards this wall
        const ballSpeed = Math.hypot(ball.vx, ball.vy);
        const ballToMidDot = ball.vx * inNx + ball.vy * inNy;

        let targetT = 0.5;

        // Dynamic Speed & Latency scaling variables based on shrinkProgress
        const diffLevel = player.botDifficulty || 'medium';

        // Base speeds per difficulty
        const baseSpeed = diffLevel === 'hard' ? 4.8 : diffLevel === 'easy' ? 2.5 : 3.5;
        // As arena shrinks to 1v1, speed scales up to +75% to keep pace with hyper-fast balls
        const speedMultiplier = 1.0 + shrinkProgress * (diffLevel === 'hard' ? 0.75 : 0.6);
        const dynamicMoveSpeed = baseSpeed * speedMultiplier;

        // Dynamic noise/jitter reduction (latency precision sharpening)
        const jitterDamping = Math.max(0.12, 1.0 - shrinkProgress * 0.88);
        const baseJitter = diffLevel === 'hard' ? 0.02 : diffLevel === 'easy' ? 0.15 : 0.07;
        const effectiveJitter = baseJitter * jitterDamping;

        // Dynamic lookahead prediction time (sharper reaction as game progresses)
        const lookaheadTime = Math.max(0.25, Math.min(0.75, 0.35 + shrinkProgress * 0.3));

        if (ballSpeed > 15 && ballToMidDot < -20) {
          // Ball is heading toward this wall segment
          const projectedX = ball.x + ball.vx * lookaheadTime;
          const projectedY = ball.y + ball.vy * lookaheadTime;

          const { t } = pointSegmentDistance(projectedX, projectedY, v0.x, v0.y, v1.x, v1.y);

          // Latency/Noise wave
          const noise = Math.sin(now * 0.005 + player.name.length) * effectiveJitter;
          let calculatedTarget = t + noise;

          // 1v1 Endgame Offensive Tactical Offset:
          // In 1v1 showdowns, skilled bots purposely hit near paddle edges to angle vicious slice returns!
          if (count <= 2 && (diffLevel === 'medium' || diffLevel === 'hard')) {
            const offensiveSlice = Math.sin(now * 0.003) * (diffLevel === 'hard' ? 0.08 : 0.04);
            calculatedTarget += offensiveSlice;
          }

          targetT = Math.max(0.16, Math.min(0.84, calculatedTarget));
        } else {
          // Idle tracking: hover dynamically near expected center or shadow ball movement
          const { t: ballT } = pointSegmentDistance(ball.x, ball.y, v0.x, v0.y, v1.x, v1.y);
          const idleCenter = 0.5 * (1 - shrinkProgress) + ballT * shrinkProgress;
          const idleWave = Math.sin(now * 0.002 + player.name.length) * (0.12 * (1 - shrinkProgress * 0.7));
          targetT = Math.max(0.2, Math.min(0.8, idleCenter + idleWave));
        }

        // Interpolate paddle position with dynamic speed
        const diff = targetT - player.paddlePos;
        player.paddlePos += Math.sign(diff) * Math.min(Math.abs(diff), dynamicMoveSpeed * dt);
        player.paddlePos = Math.max(0.14, Math.min(0.86, player.paddlePos));

      } else {
        // 2. ELIMINATED BOT: Dynamic Saboteur AI
        let botTrapRecords = this.lastTrapTimes.get(player.id);
        if (!botTrapRecords) {
          botTrapRecords = { peg: 0, gravity_well: 0, spinner: 0 };
          this.lastTrapTimes.set(player.id, botTrapRecords);
        }

        // In smaller arenas, bots spawn traps more actively to intensify endgame pressure
        const cooldownReduction = shrinkProgress * 2.0; // up to 2 seconds faster in endgame

        const trapTypes: TrapType[] = ['peg', 'gravity_well', 'spinner'];
        for (const type of trapTypes) {
          const cfg = TRAP_CONFIGS[type];
          const lastTime = botTrapRecords[type];
          const minCooldown = Math.max(2.5, cfg.cooldown - cooldownReduction);

          if (now - lastTime > minCooldown * 1000 + Math.random() * 1500) {
            // Drop a tactical trap positioned inside the active arena bounds
            const angle = Math.random() * Math.PI * 2;
            const dist = (0.15 + Math.random() * 0.5) * arenaRadius;
            const tx = arenaCenter.x + Math.cos(angle) * dist;
            const ty = arenaCenter.y + Math.sin(angle) * dist;

            // Check distance from existing traps to avoid overlapping clusters
            const isNearOther = traps.some((tr) => Math.hypot(tr.x - tx, tr.y - ty) < 65);
            if (!isNearOther) {
              botTrapRecords[type] = now;
              onSpawnTrap({
                type,
                x: tx,
                y: ty,
                radius: type === 'peg' ? 18 : type === 'gravity_well' ? 40 : 38,
                angle: Math.random() * Math.PI * 2,
                angularSpeed: (Math.random() > 0.5 ? 1 : -1) * (2.5 + Math.random() * 2),
                duration: cfg.duration,
                maxDuration: cfg.duration,
                placedBy: player.id,
                color: cfg.color,
                pulse: 0,
              });
              break;
            }
          }
        }
      }
    }
  }
}

