import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";

interface ClientConnection {
  ws: WebSocket;
  roomId: string;
  peerId: string;
  name: string;
}

const app = express();
const server = http.createServer(app);
const PORT = 3000;

app.use(express.json());

// In-memory room management for WebSocket multiplayer
const rooms = new Map<string, Map<string, ClientConnection>>();

// API health endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", activeRooms: rooms.size, timestamp: Date.now() });
});

// Serve Antics SDK mock / fallback script if requested via /sdk/v1.js
app.get("/sdk/v1.js", (_req, res) => {
  res.type("application/javascript");
  res.send(`
// Antics SDK v1 Implementation
export function joinRoom(config = {}) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const roomId = config.roomId || new URLSearchParams(window.location.search).get('room') || 'side-out-default';
  const peerId = 'peer_' + Math.random().toString(36).substr(2, 9);
  
  let ws = null;
  let isConnected = false;
  let peers = new Map();
  let myState = {};
  let pingOffset = 0;
  const eventListeners = new Map();

  function trigger(event, data) {
    const listeners = eventListeners.get(event) || [];
    listeners.forEach(fn => fn(data));
  }

  function connect() {
    try {
      ws = new WebSocket(\`\${protocol}//\${host}/ws?room=\${roomId}&peer=\${peerId}\`);
      ws.onopen = () => {
        isConnected = true;
        trigger('connect', { peerId, roomId });
        if (config.onConnect) config.onConnect({ peerId, roomId });
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'peer_join') {
            peers.set(msg.peerId, msg.data || {});
            if (config.onPeerJoin) config.onPeerJoin(msg.peerId, msg.data);
            trigger('peer_join', msg);
          } else if (msg.type === 'peer_leave') {
            peers.delete(msg.peerId);
            if (config.onPeerLeave) config.onPeerLeave(msg.peerId);
            trigger('peer_leave', msg);
          } else if (msg.type === 'peer_state') {
            if (config.onPeerState) config.onPeerState(msg.peerId, msg.state);
            trigger('peer_state', msg);
          } else if (msg.type === 'message') {
            if (config.onMessage) config.onMessage(msg.from, msg.data);
            trigger('message', msg);
          } else if (msg.type === 'sync_time') {
            const now = Date.now();
            pingOffset = msg.serverTime - now;
          } else if (msg.type === 'pong') {
            trigger('pong', msg);
          }
        } catch (e) {
          console.error("Antics SDK parse error:", e);
        }
      };
      ws.onclose = () => {
        isConnected = false;
        trigger('disconnect', {});
      };
      ws.onerror = (e) => {
        console.warn("WebSocket fallback to local simulation mode:", e);
      };
    } catch (err) {
      console.warn("WebSocket connection failed, running in local mode", err);
    }
  }

  connect();

  const me = {
    id: peerId,
    setState(state) {
      myState = { ...myState, ...state };
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'state', state }));
      }
    },
    getState() {
      return myState;
    }
  };

  return {
    me,
    now() {
      return Date.now() + pingOffset;
    },
    broadcast(data) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'broadcast', data }));
      }
    },
    send(targetPeerId, data) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'direct', to: targetPeerId, data }));
      }
    },
    on(event, callback) {
      if (!eventListeners.has(event)) eventListeners.set(event, []);
      eventListeners.get(event).push(callback);
    },
    getPeers() {
      return Array.from(peers.keys());
    },
    disconnect() {
      if (ws) ws.close();
    }
  };
}
`);
});

// WebSocket Server
const wss = new WebSocketServer({ noServer: true });

wss.on("connection", (ws: WebSocket, req: http.IncomingMessage) => {
  const url = new URL(req.url || "", `http://${req.headers.host || "localhost"}`);
  const roomId = url.searchParams.get("room") || "default";
  const peerId = url.searchParams.get("peer") || `peer_${Math.random().toString(36).substring(2, 9)}`;
  const name = url.searchParams.get("name") || "Player";

  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Map());
  }

  const room = rooms.get(roomId)!;
  const client: ClientConnection = { ws, roomId, peerId, name };
  room.set(peerId, client);

  // Send server time for time synchronization (room.now())
  ws.send(JSON.stringify({ type: "sync_time", serverTime: Date.now() }));

  // Notify current peers about this new peer
  room.forEach((otherClient, otherPeerId) => {
    if (otherPeerId !== peerId && otherClient.ws.readyState === WebSocket.OPEN) {
      otherClient.ws.send(
        JSON.stringify({
          type: "peer_join",
          peerId,
          data: { name },
        })
      );
      // Tell this new client about existing peer
      ws.send(
        JSON.stringify({
          type: "peer_join",
          peerId: otherPeerId,
          data: { name: otherClient.name },
        })
      );
    }
  });

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "state") {
        // Broadcast state update to others in room
        room.forEach((otherClient, otherPeerId) => {
          if (otherPeerId !== peerId && otherClient.ws.readyState === WebSocket.OPEN) {
            otherClient.ws.send(
              JSON.stringify({
                type: "peer_state",
                peerId,
                state: msg.state,
              })
            );
          }
        });
      } else if (msg.type === "broadcast") {
        room.forEach((otherClient, otherPeerId) => {
          if (otherPeerId !== peerId && otherClient.ws.readyState === WebSocket.OPEN) {
            otherClient.ws.send(
              JSON.stringify({
                type: "message",
                from: peerId,
                data: msg.data,
              })
            );
          }
        });
      } else if (msg.type === "direct" && msg.to) {
        const target = room.get(msg.to);
        if (target && target.ws.readyState === WebSocket.OPEN) {
          target.ws.send(
            JSON.stringify({
              type: "message",
              from: peerId,
              data: msg.data,
            })
          );
        }
      } else if (msg.type === "ping") {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: "pong",
              t: msg.t,
              serverTime: Date.now(),
            })
          );
        }
      }
    } catch (err) {
      console.error("WS message parse error:", err);
    }
  });

  ws.on("close", () => {
    room.delete(peerId);
    if (room.size === 0) {
      rooms.delete(roomId);
    } else {
      room.forEach((otherClient) => {
        if (otherClient.ws.readyState === WebSocket.OPEN) {
          otherClient.ws.send(
            JSON.stringify({
              type: "peer_leave",
              peerId,
            })
          );
        }
      });
    }
  });
});

server.on("upgrade", (request, socket, head) => {
  const { pathname } = new URL(request.url || "", `http://${request.headers.host || "localhost"}`);
  if (pathname === "/ws") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Side Out Neon Battle server listening on port ${PORT}`);
  });
}

start();
