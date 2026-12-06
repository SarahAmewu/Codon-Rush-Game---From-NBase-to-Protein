import type { ClientWsMessage, ServerWsMessage } from './multiplayerTypes';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

interface ReconnectCredentials {
  roomCode: string;
  playerId: string;
  reconnectToken: string;
}

export class OnlineRoomClient {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = 'disconnected';
  private pendingQueue: ClientWsMessage[] = [];
  private reconnectCreds: ReconnectCredentials | null = null;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private reconnectAttempt = 0;
  private intentionalClose = false;

  private onMessage: (msg: ServerWsMessage) => void;
  private onStatusChange: (status: ConnectionStatus) => void;

  constructor(
    onMessage: (msg: ServerWsMessage) => void,
    onStatusChange: (status: ConnectionStatus) => void,
  ) {
    this.onMessage = onMessage;
    this.onStatusChange = onStatusChange;
  }

  public setCredentials(creds: ReconnectCredentials | null) {
    this.reconnectCreds = creds;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  private updateStatus(next: ConnectionStatus) {
    if (this.status !== next) {
      this.status = next;
      this.onStatusChange(next);
    }
  }

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws/rooms`;
  }

  public connect() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.intentionalClose = false;
    this.updateStatus(this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting');

    const socket = new WebSocket(this.getWsUrl());
    this.ws = socket;

    socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.updateStatus('connected');

      // Re-authenticate seat automatically if reconnecting after a dropped connection
      if (this.reconnectCreds) {
        socket.send(
          JSON.stringify({
            type: 'RECONNECT_ROOM',
            roomCode: this.reconnectCreds.roomCode,
            playerId: this.reconnectCreds.playerId,
            reconnectToken: this.reconnectCreds.reconnectToken,
          } satisfies ClientWsMessage),
        );
      }

      // Flush queued messages
      while (this.pendingQueue.length > 0 && socket.readyState === WebSocket.OPEN) {
        const queued = this.pendingQueue.shift();
        if (queued) {
          socket.send(JSON.stringify(queued));
        }
      }

      this.startHeartbeat();
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as ServerWsMessage;
        if (msg.type === 'ROOM_JOINED') {
          this.reconnectCreds = {
            roomCode: msg.roomCode,
            playerId: msg.playerId,
            reconnectToken: msg.reconnectToken,
          };
        }
        this.onMessage(msg);
      } catch {
        // Ignore malformed frames
      }
    };

    socket.onclose = () => {
      this.stopHeartbeat();
      this.ws = null;

      if (this.intentionalClose || !this.reconnectCreds) {
        this.updateStatus('disconnected');
        return;
      }

      this.scheduleReconnect();
    };

    socket.onerror = () => {
      // onclose will handle reconnection cleanly
    };
  }

  public send(msg: ClientWsMessage) {
    if (msg.type === 'LEAVE_ROOM') {
      this.reconnectCreds = null;
    }

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return;
    }

    this.pendingQueue.push(msg);
    this.connect();
  }

  public disconnect() {
    this.intentionalClose = true;
    this.reconnectCreds = null;
    this.pendingQueue = [];
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.updateStatus('disconnected');
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.pingTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'PING' } satisfies ClientWsMessage));
      }
    }, 25000);
  }

  private stopHeartbeat() {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer !== null) return;
    this.reconnectAttempt += 1;
    const delayMs = Math.min(1000 * Math.pow(1.6, this.reconnectAttempt - 1), 8000);
    this.updateStatus('reconnecting');
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delayMs);
  }
}
