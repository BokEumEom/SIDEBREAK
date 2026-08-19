import { Point2D, Ball, TrapInfo, Player, ArenaVertex, PowerUpInfo, PowerUpType, ArenaAestheticId, SupernovaHazard, ChaosObstacle } from './types';

// Distance between point and line segment
export function pointSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { dist: number; closestX: number; closestY: number; t: number } {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;

  if (abLenSq === 0) {
    const dist = Math.hypot(px - ax, py - ay);
    return { dist, closestX: ax, closestY: ay, t: 0 };
  }

  const apx = px - ax;
  const apy = py - ay;
  let t = (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  const closestX = ax + t * abx;
  const closestY = ay + t * aby;
  const dist = Math.hypot(px - closestX, py - closestY);

  return { dist, closestX, closestY, t };
}

// Generate polygon vertices for active players
export function calculateArenaPolygon(
  activePlayers: Player[],
  radius: number,
  center: Point2D
): ArenaVertex[] {
  const count = activePlayers.length;
  if (count < 2) return [];

  const vertices: ArenaVertex[] = [];
  const angleStep = (Math.PI * 2) / count;
  // Start with top flat or symmetrical orientation
  const angleOffset = -Math.PI / 2 - angleStep / 2;

  for (let i = 0; i < count; i++) {
    const angle = angleOffset + i * angleStep;
    vertices.push({
      x: center.x + Math.cos(angle) * radius,
      y: center.y + Math.sin(angle) * radius,
      playerIndex: i,
      playerId: activePlayers[i].id,
    });
  }

  return vertices;
}

// Get the paddle segment for a player on an edge from V0 to V1
export function getPaddleSegment(
  v0: Point2D,
  v1: Point2D,
  paddlePos: number,
  paddleWidth: number
): { p1: Point2D; p2: Point2D; center: Point2D } {
  const halfW = paddleWidth / 2;
  const minT = halfW + 0.02;
  const maxT = 1 - halfW - 0.02;
  const clampedPos = Math.max(minT, Math.min(maxT, paddlePos));

  const t1 = Math.max(0, clampedPos - halfW);
  const t2 = Math.min(1, clampedPos + halfW);

  const dx = v1.x - v0.x;
  const dy = v1.y - v0.y;

  return {
    p1: { x: v0.x + dx * t1, y: v0.y + dy * t1 },
    p2: { x: v0.x + dx * t2, y: v0.y + dy * t2 },
    center: { x: v0.x + dx * clampedPos, y: v0.y + dy * clampedPos },
  };
}

// Check if point is inside polygon
export function isPointInsidePolygon(pt: Point2D, vertices: Point2D[]): boolean {
  if (vertices.length < 3) return false;
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const xi = vertices[i].x, yi = vertices[i].y;
    const xj = vertices[j].x, yj = vertices[j].y;
    const intersect = ((yi > pt.y) !== (yj > pt.y)) &&
      (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi + 0.00001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export interface BallCollisionResult {
  hit: boolean;
  type: 'paddle' | 'wall_goal' | 'shield_deflect' | 'peg' | 'gravity_well' | 'spinner' | 'powerup' | 'chaos_obstacle' | 'none';
  playerId?: string;
  trapId?: string;
  powerupId?: string;
  powerupType?: PowerUpType;
  obstacleId?: string;
  obstacleColor?: string;
  impactX?: number;
  impactY?: number;
  speedRatio?: number;
}

// Step ball physics and return collision events
export function updateBallPhysics(
  ball: Ball,
  dt: number,
  vertices: ArenaVertex[],
  playersMap: Map<string, Player>,
  traps: TrapInfo[],
  arenaCenter: Point2D,
  arenaRadius: number,
  powerups: PowerUpInfo[] = [],
  slowMotionFactor: number = 1.0,
  aestheticId: ArenaAestheticId = 'cybergrid',
  chaosObstacles: ChaosObstacle[] = []
): BallCollisionResult[] {
  const results: BallCollisionResult[] = [];
  if (vertices.length < 2) return results;

  const isFrozen = aestheticId === 'frozen';
  const frictionPaddleBoost = isFrozen ? 1.07 : 1.04;
  const trapBounceFactor = isFrozen ? 1.08 : 1.05;

  // 1. Apply active Traps influence (Gravity Wells pull, Spinners rotate)
  for (const trap of traps) {
    if (trap.type === 'gravity_well') {
      const dx = trap.x - ball.x;
      const dy = trap.y - ball.y;
      const dist = Math.hypot(dx, dy);
      const pullRadius = 140;

      if (dist < pullRadius && dist > 10) {
        const force = (1 - dist / pullRadius) * 450 * dt;
        const angle = Math.atan2(dy, dx);
        ball.vx += Math.cos(angle) * force;
        ball.vy += Math.sin(angle) * force;

        // Add slight vortex spin
        const tangAngle = angle + Math.PI / 2;
        ball.vx += Math.cos(tangAngle) * force * 0.4;
        ball.vy += Math.sin(tangAngle) * force * 0.4;

        if (dist < 90) {
          ball.lastTrapHit = {
            trapType: 'gravity_well',
            placedBy: trap.placedBy,
            timestamp: Date.now(),
          };
        }
      }
    }
  }

  // Ensure minimum and maximum speed limits (modified by Chrono Warp Slowdown & Frozen Void slick dynamics)
  const baseMin = isFrozen ? 250 : 240;
  const baseMax = isFrozen ? 770 : 700;
  const MIN_SPEED = baseMin * slowMotionFactor;
  const MAX_SPEED = baseMax * slowMotionFactor;

  let currentSpeed = Math.hypot(ball.vx, ball.vy);
  if (currentSpeed < MIN_SPEED) {
    const factor = MIN_SPEED / (currentSpeed || 1);
    ball.vx *= factor;
    ball.vy *= factor;
    currentSpeed = MIN_SPEED;
  } else if (currentSpeed > MAX_SPEED) {
    const factor = MAX_SPEED / currentSpeed;
    ball.vx *= factor;
    ball.vy *= factor;
    currentSpeed = MAX_SPEED;
  }
  ball.speed = currentSpeed;

  // Move ball
  const nextX = ball.x + ball.vx * dt;
  const nextY = ball.y + ball.vy * dt;

  // 2. Check collision with Power-ups!
  for (const pup of powerups) {
    const dist = Math.hypot(nextX - pup.x, nextY - pup.y);
    if (dist < ball.radius + pup.radius) {
      results.push({
        hit: true,
        type: 'powerup',
        powerupId: pup.id,
        powerupType: pup.type,
        impactX: pup.x,
        impactY: pup.y,
      });
    }
  }

  // 3. Check collision with Traps (Peg, Spinner)
  for (const trap of traps) {
    if (trap.type === 'peg') {
      const dx = nextX - trap.x;
      const dy = nextY - trap.y;
      const dist = Math.hypot(dx, dy);
      const minDist = ball.radius + trap.radius;

      if (dist < minDist) {
        // Elastic rebound (boosted under Frozen Void low-friction environment)
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx = (ball.vx - 2 * dot * nx) * trapBounceFactor;
          ball.vy = (ball.vy - 2 * dot * ny) * trapBounceFactor;
          ball.x = trap.x + nx * (minDist + 1);
          ball.y = trap.y + ny * (minDist + 1);
          ball.lastTrapHit = {
            trapType: 'peg',
            placedBy: trap.placedBy,
            timestamp: Date.now(),
          };
          results.push({
            hit: true,
            type: 'peg',
            trapId: trap.id,
            impactX: ball.x,
            impactY: ball.y,
          });
        }
      }
    } else if (trap.type === 'spinner') {
      // Spinner is a rotating line segment
      const halfLen = trap.radius;
      const cosA = Math.cos(trap.angle);
      const sinA = Math.sin(trap.angle);
      const sx1 = trap.x - cosA * halfLen;
      const sy1 = trap.y - sinA * halfLen;
      const sx2 = trap.x + cosA * halfLen;
      const sy2 = trap.y + sinA * halfLen;

      const { dist, closestX, closestY } = pointSegmentDistance(nextX, nextY, sx1, sy1, sx2, sy2);
      const thickness = 10;
      if (dist < ball.radius + thickness) {
        const nx = (nextX - closestX) / (dist || 1);
        const ny = (nextY - closestY) / (dist || 1);
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          // Add spinner angular velocity to rebound
          const rHit = Math.hypot(closestX - trap.x, closestY - trap.y);
          const spinVx = -sinA * trap.angularSpeed * rHit * 0.5;
          const spinVy = cosA * trap.angularSpeed * rHit * 0.5;

          const spinBounce = isFrozen ? 1.11 : 1.08;
          ball.vx = (ball.vx - 2 * dot * nx) * spinBounce + spinVx;
          ball.vy = (ball.vy - 2 * dot * ny) * spinBounce + spinVy;
          ball.x = closestX + nx * (ball.radius + thickness + 1);
          ball.y = closestY + ny * (ball.radius + thickness + 1);
          ball.lastTrapHit = {
            trapType: 'spinner',
            placedBy: trap.placedBy,
            timestamp: Date.now(),
          };

          results.push({
            hit: true,
            type: 'spinner',
            trapId: trap.id,
            impactX: ball.x,
            impactY: ball.y,
          });
        }
      }
    }
  }

  // 4. Check collision with Floating Chaos Event Obstacles
  for (const obs of chaosObstacles) {
    const dx = nextX - obs.x;
    const dy = nextY - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.radius + obs.radius;

    if (dist < minDist) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        // Elastic prism collision with 1.10x energetic deflection impulse
        const bounceMultiplier = 1.10;
        ball.vx = (ball.vx - 2 * dot * nx) * bounceMultiplier;
        ball.vy = (ball.vy - 2 * dot * ny) * bounceMultiplier;
        ball.x = obs.x + nx * (minDist + 1);
        ball.y = obs.y + ny * (minDist + 1);
        obs.bounceCount = (obs.bounceCount || 0) + 1;

        results.push({
          hit: true,
          type: 'chaos_obstacle',
          obstacleId: obs.id,
          obstacleColor: obs.color,
          impactX: ball.x,
          impactY: ball.y,
        });
      }
    }
  }

  // 5. Check collision with Arena Walls & Paddles
  const count = vertices.length;
  for (let i = 0; i < count; i++) {
    const v0 = vertices[i];
    const v1 = vertices[(i + 1) % count];
    const player = playersMap.get(v0.playerId);
    if (!player) continue;

    // Edge normal pointing inward
    const edx = v1.x - v0.x;
    const edy = v1.y - v0.y;
    const edgeLen = Math.hypot(edx, edy);
    if (edgeLen === 0) continue;

    // Inward normal
    let inNx = -edy / edgeLen;
    let inNy = edx / edgeLen;

    // Verify it points towards arena center
    const midX = (v0.x + v1.x) / 2;
    const midY = (v0.y + v1.y) / 2;
    const toCenterX = arenaCenter.x - midX;
    const toCenterY = arenaCenter.y - midY;
    if (inNx * toCenterX + inNy * toCenterY < 0) {
      inNx = -inNx;
      inNy = -inNy;
    }

    const { dist, closestX, closestY, t } = pointSegmentDistance(nextX, nextY, v0.x, v0.y, v1.x, v1.y);

    // Get paddle span (accounts for Double Paddle powerup if active)
    const effectiveWidth = player.paddleWidth || 0.25;
    const halfW = effectiveWidth / 2;
    const padMinT = Math.max(0, player.paddlePos - halfW);
    const padMaxT = Math.min(1, player.paddlePos + halfW);

    if (dist <= ball.radius + 6) {
      const dot = ball.vx * inNx + ball.vy * inNy;

      // Ball is moving towards or past the wall
      if (t >= padMinT - 0.05 && t <= padMaxT + 0.05) {
        // HIT PADDLE!
        if (dot < 0) {
          // Angle deflection based on hit location relative to paddle center (-1 to 1)
          const relHit = (t - player.paddlePos) / (halfW || 0.1);
          const clampedRel = Math.max(-1, Math.min(1, relHit));

          // New velocity: reflect along normal, tweak with tangential offset and friction modifier
          const speed = Math.hypot(ball.vx, ball.vy) * frictionPaddleBoost;
          const deflAngle = clampedRel * (isFrozen ? 0.48 : 0.45); // slight extra slick deflection on ice

          // Rotate normal by deflection angle
          const cosD = Math.cos(deflAngle);
          const sinD = Math.sin(deflAngle);
          const outNx = inNx * cosD - inNy * sinD;
          const outNy = inNx * sinD + inNy * cosD;

          ball.vx = outNx * speed;
          ball.vy = outNy * speed;
          ball.x = closestX + inNx * (ball.radius + 8);
          ball.y = closestY + inNy * (ball.radius + 8);
          ball.lastHitPlayerId = player.id;
          ball.lastHitColor = player.color;

          results.push({
            hit: true,
            type: 'paddle',
            playerId: player.id,
            impactX: ball.x,
            impactY: ball.y,
            speedRatio: speed / MIN_SPEED,
          });
          return results;
        }
      } else {
        // MISSED PADDLE -> Check if Shield Protection is active!
        const cross = (nextX - v0.x) * inNx + (nextY - v0.y) * inNy;
        if (cross <= ball.radius + 3) {
          if (player.hasShield && dot < 0) {
            // AEGIS SHIELD DEFLECTION! Repel ball safely without life loss
            const speed = Math.hypot(ball.vx, ball.vy) * 1.08;
            ball.vx = inNx * speed;
            ball.vy = inNy * speed;
            ball.x = closestX + inNx * (ball.radius + 12);
            ball.y = closestY + inNy * (ball.radius + 12);
            ball.lastHitPlayerId = player.id;
            ball.lastHitColor = '#FFB800';

            results.push({
              hit: true,
              type: 'shield_deflect',
              playerId: player.id,
              impactX: closestX,
              impactY: closestY,
            });
            return results;
          }

          // NO SHIELD -> GOAL / WALL BREACH!
          results.push({
            hit: true,
            type: 'wall_goal',
            playerId: player.id,
            impactX: closestX,
            impactY: closestY,
          });
          return results;
        }
      }
    }
  }

  // If no wall collision, apply translation
  ball.x = nextX;
  ball.y = nextY;

  // Emergency safety boundary: if ball escapes arena bounds, reset to center
  const distFromCenter = Math.hypot(ball.x - arenaCenter.x, ball.y - arenaCenter.y);
  if (distFromCenter > arenaRadius * 1.45) {
    results.push({
      hit: true,
      type: 'wall_goal',
      playerId: vertices[0]?.playerId,
      impactX: ball.x,
      impactY: ball.y,
    });
  }

  return results;
}

// Predict ball position forward with lag compensation
export function predictBallPosition(
  serverBall: Ball,
  clientTime: number,
  vertices: ArenaVertex[],
  playersMap: Map<string, Player>,
  traps: TrapInfo[],
  arenaCenter: Point2D,
  arenaRadius: number,
  powerups: PowerUpInfo[] = [],
  slowMotionFactor: number = 1.0
): Ball {
  const ageMs = Math.max(0, Math.min(200, clientTime - serverBall.timestamp));
  if (ageMs <= 2) {
    return { ...serverBall };
  }

  const simBall: Ball = {
    ...serverBall,
    trail: [...serverBall.trail],
  };

  const stepDt = 0.016; // 16ms steps
  const totalSteps = Math.floor(ageMs / 1000 / stepDt);

  for (let i = 0; i < Math.min(totalSteps, 8); i++) {
    updateBallPhysics(simBall, stepDt, vertices, playersMap, traps, arenaCenter, arenaRadius, powerups, slowMotionFactor);
  }

  return simBall;
}

// Step Supernova Hazard State Machine & Pulse Expansion
export function updateSupernovaHazard(
  supernova: SupernovaHazard,
  dt: number,
  arenaRadius: number
): { erupted: boolean; stateChanged: boolean; preWarning: boolean } {
  let erupted = false;
  let stateChanged = false;
  let preWarning = false;

  supernova.maxPulseRadius = arenaRadius * 1.35;

  if (supernova.state === 'charging' || supernova.state === 'critical') {
    supernova.chargeTime += dt;
    const progress = Math.min(1, supernova.chargeTime / supernova.maxChargeTime);
    supernova.pulseProgress = progress;

    // Check pre-warning critical threshold (last 1.2s of charge cycle)
    if (supernova.chargeTime >= supernova.maxChargeTime - 1.2) {
      if (supernova.state !== 'critical') {
        supernova.state = 'critical';
        stateChanged = true;
        preWarning = true;
      }
    }

    // Peak Instability -> ERUPTION TRIGGER!
    if (supernova.chargeTime >= supernova.maxChargeTime) {
      supernova.state = 'erupting';
      supernova.pulseActive = true;
      supernova.pulseRadius = supernova.radius;
      supernova.lastPulseTime = Date.now();
      erupted = true;
      stateChanged = true;
    }
  } else if (supernova.state === 'erupting') {
    // Expanding Supernova Shockwave Pulse
    supernova.pulseRadius += supernova.pulseSpeed * dt;
    supernova.pulseProgress = Math.min(1, supernova.pulseRadius / supernova.maxPulseRadius);

    if (supernova.pulseRadius >= supernova.maxPulseRadius) {
      supernova.state = 'cooldown';
      supernova.pulseActive = false;
      supernova.chargeTime = 0;
      stateChanged = true;
    }
  } else if (supernova.state === 'cooldown') {
    supernova.chargeTime += dt;
    // 1.4s post-blast dissipating cooldown before recharging
    if (supernova.chargeTime >= 1.4) {
      supernova.state = 'charging';
      supernova.chargeTime = 0;
      supernova.pulseRadius = 0;
      stateChanged = true;
    }
  }

  return { erupted, stateChanged, preWarning };
}

export interface SupernovaImpactResult {
  ballPushed: boolean;
  pushedPlayers: string[];
  shockwaveHitPoint?: Point2D;
}

// Apply kinetic shockwave repulsion forces to ball and paddles
export function applySupernovaForces(
  supernova: SupernovaHazard,
  ball: Ball,
  players: Player[],
  vertices: ArenaVertex[],
  dt: number
): SupernovaImpactResult {
  const result: SupernovaImpactResult = {
    ballPushed: false,
    pushedPlayers: [],
  };

  if (!supernova.pulseActive && supernova.state !== 'erupting') {
    return result;
  }

  // 1. Kinetic Blast on Ball
  const ballDx = ball.x - supernova.x;
  const ballDy = ball.y - supernova.y;
  const ballDist = Math.hypot(ballDx, ballDy);

  // Check if shockwave wave front is intersecting or pushing the ball
  const waveThickness = 42;
  const inShockwaveFront = Math.abs(ballDist - supernova.pulseRadius) <= waveThickness;
  const insideCoreDetonation = supernova.pulseRadius < 70 && ballDist <= 85;

  if (inShockwaveFront || insideCoreDetonation) {
    const nx = ballDx / (ballDist || 1);
    const ny = ballDy / (ballDist || 1);

    // Dynamic repulsive impulse based on blast proximity & propagation
    const blastImpulse = Math.max(340, 720 * (1 - (supernova.pulseProgress || 0) * 0.4));
    ball.vx += nx * blastImpulse * dt * 4.2;
    ball.vy += ny * blastImpulse * dt * 4.2;

    // Flare ball speed
    const currentSpeed = Math.hypot(ball.vx, ball.vy);
    ball.speed = currentSpeed;
    result.ballPushed = true;
    result.shockwaveHitPoint = { x: ball.x, y: ball.y };
  }

  // 2. Kinetic Blast on Player Paddles
  const activePlayers = players.filter((p) => !p.isEliminated);
  for (const player of activePlayers) {
    const vIdx = vertices.findIndex((v) => v.playerId === player.id);
    if (vIdx === -1) continue;

    const v0 = vertices[vIdx];
    const v1 = vertices[(vIdx + 1) % vertices.length];
    const paddleSeg = getPaddleSegment(v0, v1, player.paddlePos, player.paddleWidth);

    const padDx = paddleSeg.center.x - supernova.x;
    const padDy = paddleSeg.center.y - supernova.y;
    const padDist = Math.hypot(padDx, padDy);

    if (Math.abs(padDist - supernova.pulseRadius) <= 36) {
      result.pushedPlayers.push(player.id);

      // Impart tangential kinetic shift / paddle inertia wobble
      const edgeDx = v1.x - v0.x;
      const edgeDy = v1.y - v0.y;
      const edgeLen = Math.hypot(edgeDx, edgeDy) || 1;
      
      // Calculate dot product with edge to determine deflection direction
      const blastDotEdge = (padDx * edgeDx + padDy * edgeDy) / (padDist * edgeLen);
      const pushAmount = (blastDotEdge >= 0 ? 1 : -1) * (0.045 + Math.random() * 0.035);

      player.paddlePos = Math.max(0.12, Math.min(0.88, player.paddlePos + pushAmount));
    }
  }

  return result;
}

// Update floating chaos obstacles position, orbital rotation, and breathing pulsation
export function updateChaosObstacles(
  obstacles: ChaosObstacle[],
  dt: number,
  arenaCenter: Point2D,
  arenaRadius: number
): void {
  for (const obs of obstacles) {
    // Increment orbital and rotational angle
    obs.orbitAngle += obs.orbitSpeed * dt;
    obs.rotation += obs.vRot * dt;
    obs.pulsePhase += dt * 3.2;

    // Smooth sinusoidal breathing distance within arena inner zone
    const targetOrbitDist = Math.min(arenaRadius * 0.62, obs.orbitDistance);
    const breathingOffset = Math.sin(obs.pulsePhase * 0.9) * (arenaRadius * 0.06);
    const currentDist = targetOrbitDist + breathingOffset;

    obs.x = arenaCenter.x + Math.cos(obs.orbitAngle) * currentDist;
    obs.y = arenaCenter.y + Math.sin(obs.orbitAngle) * currentDist;
  }
}


