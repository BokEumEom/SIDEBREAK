/**
 * Cloudflare Workers (Durable Objects) Realtime Multiplayer Backend
 * for Side Out Neon Octagon Battle.
 *
 * Deploy with Wrangler:
 * 1. npx wrangler deploy
 * 2. Set VITE_WS_URL in Cloudflare Pages Environment Variables:
 *    VITE_WS_URL=wss://<your-worker-name>.<your-subdomain>.workers.dev/ws
 */

export interface Env {
  GAME_ROOMS: DurableObjectNamespace;
  ASSETS: Fetcher;
}

export class GameRoom {
  private state: DurableObjectState;
  private sessions: Map<WebSocket, { peerId: string; name: string }>;

  constructor(state: DurableObjectState, _env: Env) {
    this.state = state;
    this.sessions = new Map();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected Upgrade: websocket", { status: 426 });
    }

    const peerId = url.searchParams.get("peer") || `peer_${Math.random().toString(36).substring(2, 9)}`;
    const name = url.searchParams.get("name") || "Pilot";

    const webSocketPair = new WebSocketPair();
    const [client, server] = Object.values(webSocketPair);

    // Accept WebSocket connection on Durable Object
    server.accept();
    this.sessions.set(server, { peerId, name });

    // Send initial time sync packet to the new client
    server.send(JSON.stringify({ type: "sync_time", serverTime: Date.now() }));

    // Notify other peers in this room
    this.broadcastExcept(server, {
      type: "peer_join",
      peerId,
      data: { name },
    });

    // Notify the new client about existing peers in this room
    for (const [otherWs, otherSession] of this.sessions.entries()) {
      if (otherWs !== server) {
        server.send(
          JSON.stringify({
            type: "peer_join",
            peerId: otherSession.peerId,
            data: { name: otherSession.name },
          })
        );
      }
    }

    server.addEventListener("message", (event) => {
      try {
        const msg = JSON.parse(event.data as string);

        if (msg.type === "state") {
          // Broadcast paddle / position update
          this.broadcastExcept(server, {
            type: "peer_state",
            peerId,
            state: msg.state,
          });
        } else if (msg.type === "broadcast") {
          // Broadcast game event (traps, elimination, ghost whispers, chat)
          this.broadcastExcept(server, {
            type: "message",
            from: peerId,
            data: msg.data,
          });
        } else if (msg.type === "direct" && msg.to) {
          // Direct message to a specific peer
          for (const [otherWs, otherSession] of this.sessions.entries()) {
            if (otherSession.peerId === msg.to) {
              otherWs.send(
                JSON.stringify({
                  type: "message",
                  from: peerId,
                  data: msg.data,
                })
              );
              break;
            }
          }
        } else if (msg.type === "ping") {
          // Heartbeat ping / pong RTT calculation
          server.send(
            JSON.stringify({
              type: "pong",
              t: msg.t,
              serverTime: Date.now(),
            })
          );
        }
      } catch (err) {
        console.error("Worker message parse error:", err);
      }
    });

    const closeHandler = () => {
      this.sessions.delete(server);
      this.broadcastExcept(server, {
        type: "peer_leave",
        peerId,
      });
    };

    server.addEventListener("close", closeHandler);
    server.addEventListener("error", closeHandler);

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  private broadcastExcept(excludeWs: WebSocket, message: object) {
    const raw = JSON.stringify(message);
    for (const [ws] of this.sessions.entries()) {
      if (ws !== excludeWs) {
        try {
          ws.send(raw);
        } catch (e) {
          this.sessions.delete(ws);
        }
      }
    }
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === "/health" || url.pathname === "/api/health") {
      return new Response(JSON.stringify({ status: "ok", service: "side-out-worker", timestamp: Date.now() }), {
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }

    // WebSocket Room Ingress: /ws?room=side-out-1234&peer=xyz&name=Alice
    if (url.pathname === "/ws") {
      const roomId = url.searchParams.get("room") || "default-room";
      const id = env.GAME_ROOMS.idFromName(roomId);
      const roomObject = env.GAME_ROOMS.get(id);
      return roomObject.fetch(request);
    }

    // SPA Fallback Route for React Frontend
    // With `[assets]` in wrangler.toml, static files matching /dist/* are automatically served first.
    // If a request reaches this point, it's not a recognized API/WS route, and not a direct static file.
    // We serve the index.html from ASSETS to allow React Router / client-side routing to handle it.
    if (env.ASSETS) {
      try {
        const indexUrl = new URL("/", request.url);
        return await env.ASSETS.fetch(new Request(indexUrl, request));
      } catch (err) {
        console.error("Asset fallback error:", err);
      }
    }

    return new Response("Not found", { status: 404 });
  },
};
