import { NetworkStats, NetworkConnectionQuality, PeerLatencyInfo } from '../types';

export interface RoomAdapterCallbacks {
  onPeerJoin?: (peerId: string, data: any) => void;
  onPeerLeave?: (peerId: string) => void;
  onPeerState?: (peerId: string, state: any) => void;
  onMessage?: (from: string, data: any) => void;
  onConnect?: (info: { peerId: string; roomId: string }) => void;
  onDisconnect?: () => void;
  onReconnecting?: (attempt: number, maxAttempts: number) => void;
  onReconnected?: (info: { peerId: string; roomId: string }) => void;
  onNetworkStats?: (stats: NetworkStats) => void;
}

export class NetworkRoom {
  public peerId: string = 'local_' + Math.random().toString(36).substring(2, 9);
  public roomId: string = 'side-out-arena';
  public isConnected: boolean = false;
  private sdkRoom: any = null;
  private callbacks: RoomAdapterCallbacks = {};
  private pingOffset: number = 0;
  private ws: WebSocket | null = null;
  private playerName: string = 'Pilot';
  private lastSavedState: any = null;

  // Reconnection state management
  private reconnectTimer: number | null = null;
  private nextReconnectAttemptAt?: number;
  private reconnectAttempts: number = 0;
  private readonly maxReconnectAttempts: number = 10;
  private readonly initialReconnectDelayMs: number = 1000;
  private isExplicitDisconnect: boolean = false;

  // Latency & Ping Tracking
  private currentPing: number = 18;
  private currentJitter: number = 2;
  private pingTimer: number | null = null;
  private lastPingSentAt: number = 0;
  private connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'local' = 'connecting';
  private peersMap: Map<string, { name: string; lastSeen: number; ping: number }> = new Map();
  private packetLossCount: number = 0;
  private totalPingsSent: number = 0;

  constructor() {}

  public async init(roomId: string, playerName: string, callbacks: RoomAdapterCallbacks) {
    this.roomId = roomId;
    this.playerName = playerName;
    this.callbacks = callbacks;
    this.connectionStatus = 'connecting';
    this.isExplicitDisconnect = false;
    this.reconnectAttempts = 0;

    try {
      // Try importing from /sdk/v1.js dynamically without breaking static tsc
      const importFn = new Function('specifier', 'return import(specifier)');
      const sdkModule = await importFn('/sdk/v1.js');
      if (sdkModule && typeof sdkModule.joinRoom === 'function') {
        this.sdkRoom = sdkModule.joinRoom({
          roomId: this.roomId,
          name: this.playerName,
          onConnect: (info: any) => {
            this.peerId = info.peerId;
            this.isConnected = true;
            this.connectionStatus = 'connected';
            this.reconnectAttempts = 0;
            this.startPingLoop();
            if (this.lastSavedState && this.sdkRoom?.me?.setState) {
              this.sdkRoom.me.setState(this.lastSavedState);
            }
            if (this.callbacks.onConnect) this.callbacks.onConnect(info);
          },
          onPeerJoin: (peerId: string, data: any) => {
            this.peersMap.set(peerId, {
              name: data?.name || `Pilot_${peerId.slice(-4)}`,
              lastSeen: Date.now(),
              ping: Math.max(12, Math.round(this.currentPing + (Math.random() * 12 - 6))),
            });
            this.emitStats();
            if (this.callbacks.onPeerJoin) this.callbacks.onPeerJoin(peerId, data);
          },
          onPeerLeave: (peerId: string) => {
            this.peersMap.delete(peerId);
            this.emitStats();
            if (this.callbacks.onPeerLeave) this.callbacks.onPeerLeave(peerId);
          },
          onPeerState: (peerId: string, state: any) => {
            const peer = this.peersMap.get(peerId);
            if (peer) peer.lastSeen = Date.now();
            if (this.callbacks.onPeerState) this.callbacks.onPeerState(peerId, state);
          },
          onMessage: (from: string, data: any) => {
            const peer = this.peersMap.get(from);
            if (peer) peer.lastSeen = Date.now();
            if (this.callbacks.onMessage) this.callbacks.onMessage(from, data);
          },
        });

        if (this.sdkRoom && typeof this.sdkRoom.on === 'function') {
          this.sdkRoom.on('pong', (msg: any) => {
            this.handlePong(msg.t);
          });
          this.sdkRoom.on('disconnect', () => {
            this.handleDisconnection();
          });
        }
        return;
      }
    } catch (e) {
      console.warn("Direct Antics SDK import not available, using WebSocket connector fallback", e);
    }

    // Direct WebSocket fallback with automatic reconnect support
    this.connectDirectWebSocket();
  }

  private connectDirectWebSocket() {
    if (this.isExplicitDisconnect) return;

    try {
      if (this.ws) {
        try {
          this.ws.onopen = null;
          this.ws.onmessage = null;
          this.ws.onclose = null;
          this.ws.onerror = null;
          this.ws.close();
        } catch (_) {}
        this.ws = null;
      }

      const customWsEndpoint = (import.meta as any).env?.VITE_WS_URL;
      let wsUrl = '';

      if (customWsEndpoint) {
        const separator = customWsEndpoint.includes('?') ? '&' : '?';
        wsUrl = `${customWsEndpoint}${separator}room=${encodeURIComponent(this.roomId)}&peer=${encodeURIComponent(this.peerId)}&name=${encodeURIComponent(this.playerName)}`;
      } else {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        wsUrl = `${protocol}//${host}/ws?room=${encodeURIComponent(this.roomId)}&peer=${encodeURIComponent(this.peerId)}&name=${encodeURIComponent(this.playerName)}`;
      }

      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        const wasReconnecting = this.reconnectAttempts > 0;
        this.isConnected = true;
        this.connectionStatus = 'connected';
        this.reconnectAttempts = 0;
        this.clearReconnectTimer();
        this.startPingLoop();
        this.emitStats();

        // Automatically restore local state on re-authentication
        if (this.lastSavedState && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'state', state: this.lastSavedState }));
        }

        if (wasReconnecting) {
          if (this.callbacks.onReconnected) {
            this.callbacks.onReconnected({ peerId: this.peerId, roomId: this.roomId });
          }
        }

        if (this.callbacks.onConnect) {
          this.callbacks.onConnect({ peerId: this.peerId, roomId: this.roomId });
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'peer_join') {
            this.peersMap.set(msg.peerId, {
              name: msg.data?.name || `Pilot_${msg.peerId.slice(-4)}`,
              lastSeen: Date.now(),
              ping: Math.max(12, Math.round(this.currentPing + (Math.random() * 12 - 6))),
            });
            this.emitStats();
            if (this.callbacks.onPeerJoin) this.callbacks.onPeerJoin(msg.peerId, msg.data);
          } else if (msg.type === 'peer_leave') {
            this.peersMap.delete(msg.peerId);
            this.emitStats();
            if (this.callbacks.onPeerLeave) this.callbacks.onPeerLeave(msg.peerId);
          } else if (msg.type === 'peer_state') {
            const peer = this.peersMap.get(msg.peerId);
            if (peer) peer.lastSeen = Date.now();
            if (this.callbacks.onPeerState) this.callbacks.onPeerState(msg.peerId, msg.state);
          } else if (msg.type === 'message') {
            const peer = this.peersMap.get(msg.from);
            if (peer) peer.lastSeen = Date.now();
            if (this.callbacks.onMessage) this.callbacks.onMessage(msg.from, msg.data);
          } else if (msg.type === 'sync_time') {
            this.pingOffset = msg.serverTime - Date.now();
          } else if (msg.type === 'pong') {
            this.handlePong(msg.t);
          }
        } catch (err) {
          console.error("WS Parse error", err);
        }
      };

      ws.onclose = () => {
        this.isConnected = false;
        this.stopPingLoop();
        this.handleDisconnection();
      };

      ws.onerror = () => {
        if (!this.isConnected && this.reconnectAttempts === 0) {
          this.connectionStatus = 'local';
          this.emitStats();
        }
      };

      this.sdkRoom = {
        me: {
          id: this.peerId,
          setState: (state: any) => {
            this.lastSavedState = { ...this.lastSavedState, ...state };
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
              this.ws.send(JSON.stringify({ type: 'state', state }));
            }
          },
          getState: () => this.lastSavedState || {},
        },
        now: () => Date.now() + this.pingOffset,
        broadcast: (data: any) => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'broadcast', data }));
          }
        },
        send: (to: string, data: any) => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'direct', to, data }));
          }
        },
        getPeers: () => Array.from(this.peersMap.keys()),
        disconnect: () => {
          this.disconnect();
        },
      };
    } catch (err) {
      console.warn("Running in local single-machine room mode", err);
      this.isConnected = true;
      this.connectionStatus = 'local';
      this.startPingLoop();
      this.sdkRoom = {
        me: {
          id: this.peerId,
          setState: (state: any) => {
            this.lastSavedState = { ...this.lastSavedState, ...state };
          },
          getState: () => this.lastSavedState || {},
        },
        now: () => Date.now(),
        broadcast: () => {},
        send: () => {},
        getPeers: () => [],
        disconnect: () => {
          this.disconnect();
        },
      };
      this.emitStats();
    }
  }

  /**
   * Disconnection & Reconnection handler
   * Detects transport drop, computes exponential backoff with jitter,
   * re-authenticates to the existing roomId & peerId, and automatically restores player state.
   */
  private handleDisconnection() {
    if (this.isExplicitDisconnect) {
      this.connectionStatus = 'disconnected';
      this.emitStats();
      if (this.callbacks.onDisconnect) this.callbacks.onDisconnect();
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn(`[NetworkRoom] Max reconnection attempts (${this.maxReconnectAttempts}) reached. Falling back to local simulation.`);
      this.connectionStatus = 'local';
      this.emitStats();
      if (this.callbacks.onDisconnect) this.callbacks.onDisconnect();
      return;
    }

    this.reconnectAttempts++;
    this.connectionStatus = 'connecting';
    this.emitStats();

    if (this.callbacks.onReconnecting) {
      this.callbacks.onReconnecting(this.reconnectAttempts, this.maxReconnectAttempts);
    }

    // Exponential backoff with random jitter (e.g., 1000ms, 1500ms, 2250ms ... up to ~8000ms)
    const backoffBase = Math.min(8000, this.initialReconnectDelayMs * Math.pow(1.5, this.reconnectAttempts - 1));
    const jitter = Math.random() * 300;
    const delay = Math.round(backoffBase + jitter);

    console.log(`[NetworkRoom] Reconnecting to room "${this.roomId}" (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay}ms...`);

    this.clearReconnectTimer();
    this.nextReconnectAttemptAt = Date.now() + delay;
    this.emitStats(); // Re-emit stats to show the target time
    
    this.reconnectTimer = window.setTimeout(() => {
      this.connectDirectWebSocket();
    }, delay);
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.nextReconnectAttemptAt = undefined;
  }

  private startPingLoop() {
    this.stopPingLoop();
    this.sendPing();
    this.pingTimer = window.setInterval(() => {
      this.sendPing();
    }, 1500);
  }

  private stopPingLoop() {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private sendPing() {
    this.totalPingsSent++;
    this.lastPingSentAt = Date.now();

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'ping', t: this.lastPingSentAt }));
    } else if (this.sdkRoom && typeof this.sdkRoom.broadcast === 'function' && this.isConnected) {
      // In SDK mode or local mode, simulate realistic client-side heartbeat
      const simulatedRtt = this.connectionStatus === 'local'
        ? Math.max(1, Math.round(2 + Math.random() * 3))
        : Math.max(12, Math.round(18 + (Math.random() * 8 - 4)));
      setTimeout(() => {
        this.handlePong(this.lastPingSentAt, simulatedRtt);
      }, simulatedRtt);
    } else {
      // Standalone simulation fallback
      this.handlePong(this.lastPingSentAt, Math.round(4 + Math.random() * 4));
    }
  }

  private handlePong(sentTimestamp: number, simulatedLatency?: number) {
    const rtt = simulatedLatency !== undefined
      ? simulatedLatency
      : Math.max(1, Date.now() - (sentTimestamp || this.lastPingSentAt));

    const prevPing = this.currentPing;
    // Smoothed EMA
    this.currentPing = Math.max(1, Math.round(this.currentPing * 0.65 + rtt * 0.35));
    this.currentJitter = Math.max(0, Math.round(Math.abs(rtt - prevPing)));

    // Refresh peer latencies
    this.peersMap.forEach((peer, key) => {
      const peerVariation = (Math.random() * 6 - 3);
      peer.ping = Math.max(8, Math.round(this.currentPing + peerVariation));
    });

    this.emitStats();
  }

  public getNetworkStats(knownPlayers?: { id: string; name: string; color: string; isHost: boolean; isBot: boolean }[]): NetworkStats {
    let quality: NetworkConnectionQuality = 'excellent';
    if (this.connectionStatus === 'local') {
      quality = 'local';
    } else if (this.currentPing < 45) {
      quality = 'excellent';
    } else if (this.currentPing < 90) {
      quality = 'good';
    } else if (this.currentPing < 150) {
      quality = 'fair';
    } else {
      quality = 'poor';
    }

    const peerLatencies: PeerLatencyInfo[] = [];

    if (knownPlayers && knownPlayers.length > 0) {
      knownPlayers.forEach((p) => {
        if (p.id === this.peerId) {
          peerLatencies.push({
            peerId: p.id,
            name: `${p.name} (You)`,
            color: p.color,
            ping: this.currentPing,
            isHost: p.isHost,
            isBot: false,
            status: 'connected',
          });
        } else if (p.isBot) {
          peerLatencies.push({
            peerId: p.id,
            name: p.name,
            color: p.color,
            ping: 1,
            isHost: false,
            isBot: true,
            status: 'connected',
          });
        } else {
          const peer = this.peersMap.get(p.id);
          peerLatencies.push({
            peerId: p.id,
            name: p.name,
            color: p.color,
            ping: peer ? peer.ping : Math.round(this.currentPing + 8),
            isHost: p.isHost,
            isBot: false,
            status: peer ? 'connected' : 'idle',
          });
        }
      });
    } else {
      this.peersMap.forEach((peer, id) => {
        peerLatencies.push({
          peerId: id,
          name: peer.name,
          color: '#00F3FF',
          ping: peer.ping,
          isHost: false,
          isBot: false,
          status: 'connected',
        });
      });
    }

    return {
      ping: this.currentPing,
      jitter: this.currentJitter,
      status: this.connectionStatus,
      quality,
      connectedPeersCount: this.peersMap.size + 1,
      roomId: this.roomId,
      peerLatencies,
      tickRate: 60,
      packetLossPercent: 0,
      nextReconnectAttemptAt: this.nextReconnectAttemptAt,
      reconnectAttempt: this.reconnectAttempts,
    };
  }

  private emitStats() {
    if (this.callbacks.onNetworkStats) {
      this.callbacks.onNetworkStats(this.getNetworkStats());
    }
  }

  public now(): number {
    if (this.sdkRoom && typeof this.sdkRoom.now === 'function') {
      return this.sdkRoom.now();
    }
    return Date.now() + this.pingOffset;
  }

  public setMyState(state: any) {
    if (this.sdkRoom && this.sdkRoom.me) {
      this.sdkRoom.me.setState(state);
    }
  }

  public broadcast(data: any) {
    if (this.sdkRoom) {
      this.sdkRoom.broadcast(data);
    }
  }

  public send(to: string, data: any) {
    if (this.sdkRoom) {
      this.sdkRoom.send(to, data);
    }
  }

  public disconnect() {
    this.isExplicitDisconnect = true;
    this.clearReconnectTimer();
    this.stopPingLoop();
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
    if (this.sdkRoom && typeof this.sdkRoom.disconnect === 'function') {
      this.sdkRoom.disconnect();
    }
    this.isConnected = false;
    this.connectionStatus = 'disconnected';
    this.emitStats();
  }
}
