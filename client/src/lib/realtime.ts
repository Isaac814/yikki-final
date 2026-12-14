import type { ClientMessage, ServerMessage } from "@shared/realtime";

export type SocketStatus = "connecting" | "open" | "closed";

class RealtimeClient {
  private ws: WebSocket | null = null;
  private started = false;
  private ticket: string | null = null;
  private retries = 0;
  private retryTimer: number | null = null;
  private messageHandlers = new Set<(msg: ServerMessage) => void>();
  private statusHandlers = new Set<(status: SocketStatus) => void>();

  status: SocketStatus = "connecting";

  start() {
    if (this.started) return;
    this.started = true;
    this.open();
  }

  setTicket(ticket: string | null) {
    if (this.ticket === ticket) return;
    this.ticket = ticket;
    if (this.ws && this.ws.readyState < WebSocket.CLOSING) this.ws.close();
    else if (this.started) this.open();
  }

  private open() {
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    )
      return;
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ticket = this.ticket ? `?ticket=${encodeURIComponent(this.ticket)}` : "";
    const ws = new WebSocket(`${proto}//${window.location.host}/api/ws${ticket}`);
    this.ws = ws;
    this.setStatus("connecting");

    ws.onopen = () => {
      this.retries = 0;
      this.setStatus("open");
    };
    ws.onmessage = event => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(event.data as string) as ServerMessage;
      } catch {
        return;
      }
      this.messageHandlers.forEach(fn => fn(msg));
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.setStatus("closed");
      this.scheduleReconnect();
    };
    ws.onerror = () => {
      // onclose follows and handles reconnection.
    };
  }

  private scheduleReconnect() {
    if (this.retryTimer !== null) return;
    const delay = Math.min(800 * 2 ** this.retries, 8000);
    this.retries += 1;
    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;
      this.open();
    }, delay);
  }

  private setStatus(status: SocketStatus) {
    if (this.status === status) return;
    this.status = status;
    this.statusHandlers.forEach(fn => fn(status));
  }

  send(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  onMessage(fn: (msg: ServerMessage) => void) {
    this.messageHandlers.add(fn);
    return () => {
      this.messageHandlers.delete(fn);
    };
  }

  onStatus(fn: (status: SocketStatus) => void) {
    this.statusHandlers.add(fn);
    return () => {
      this.statusHandlers.delete(fn);
    };
  }
}

export const realtime = new RealtimeClient();
