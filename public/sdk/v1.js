// Antics SDK v1 Client Library
export function joinRoom(config = {}) {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const roomId = config.roomId || new URLSearchParams(window.location.search).get('room') || 'side-out-default';
  const peerId = 'peer_' + Math.random().toString(36).substring(2, 9);
  
  let ws = null;
  let isConnected = false;
  const peers = new Map();
  let myState = {};
  let pingOffset = 0;
  const eventListeners = new Map();

  function trigger(event, data) {
    const listeners = eventListeners.get(event) || [];
    listeners.forEach(fn => fn(data));
  }

  function connect() {
    try {
      ws = new WebSocket(`${protocol}//${host}/ws?room=${encodeURIComponent(roomId)}&peer=${encodeURIComponent(peerId)}&name=${encodeURIComponent(config.name || 'Player')}`);
      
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
        console.warn("WebSocket fallback mode:", e);
      };
    } catch (err) {
      console.warn("WebSocket connection init error", err);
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
