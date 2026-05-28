/**
 * WebSocket client for the Hobby Hive backend.
 * Falls back to REST polling if WebSocket is unavailable.
 *
 * Backend: ws://localhost:8000/ws/chat/{session_id}
 * REST fallback: POST http://localhost:8000/api/chat
 */

import { WSMessage, Phase } from "./types";

const BACKEND_WS = process.env.NEXT_PUBLIC_BACKEND_WS ?? "ws://localhost:8000";
const BACKEND_REST = process.env.NEXT_PUBLIC_BACKEND_REST ?? "http://localhost:8000";

type MessageHandler = (msg: WSMessage) => void;

export class HobbyHiveClient {
  private ws: WebSocket | null = null;
  private handlers: MessageHandler[] = [];
  readonly sessionId: string;
  private useRest = false;

  constructor(sessionId?: string) {
    this.sessionId =
      sessionId ?? (typeof crypto !== "undefined" ? crypto.randomUUID() : Math.random().toString(36).slice(2));
  }

  // ── Connection ──────────────────────────────────────────────────

  connect(): void {
    if (typeof window === "undefined") return; // SSR guard

    try {
      this.ws = new WebSocket(`${BACKEND_WS}/ws/chat/${this.sessionId}`);

      this.ws.onopen = () => {
        this.useRest = false;
        console.log("[HobbyHive] WebSocket connected");
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const data: WSMessage = JSON.parse(event.data as string);
          this.handlers.forEach((h) => h(data));
        } catch {
          console.warn("[HobbyHive] Failed to parse WS message:", event.data);
        }
      };

      this.ws.onerror = () => {
        console.warn("[HobbyHive] WebSocket error, switching to REST");
        this.useRest = true;
      };

      this.ws.onclose = () => {
        console.log("[HobbyHive] WebSocket closed");
      };
    } catch {
      console.warn("[HobbyHive] WebSocket unavailable, using REST");
      this.useRest = true;
    }
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
  }

  // ── Messaging ───────────────────────────────────────────────────

  /** Send a user message to the agent. */
  send(message: string): void {
    if (!this.useRest && this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(message);
    } else {
      void this.sendRest(message);
    }
  }

  private async sendRest(message: string): Promise<void> {
    try {
      this.handlers.forEach((h) =>
        h({ type: "thinking", phase: "discover" })
      );

      const res = await fetch(`${BACKEND_REST}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: this.sessionId, message }),
      });

      const data = (await res.json()) as { response: string; phase: Phase };

      this.handlers.forEach((h) =>
        h({ type: "message", content: data.response, phase: data.phase })
      );
    } catch (err) {
      this.handlers.forEach((h) =>
        h({ type: "error", content: "Failed to connect to server. Is the backend running?" })
      );
    }
  }

  // ── Event Subscription ─────────────────────────────────────────

  onMessage(handler: MessageHandler): () => void {
    this.handlers.push(handler);
    // Return unsubscribe function
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  // ── Session Management ─────────────────────────────────────────

  async deleteSession(): Promise<void> {
    await fetch(`${BACKEND_REST}/api/session/${this.sessionId}`, {
      method: "DELETE",
    });
  }

  async getPhase(): Promise<Phase> {
    const res = await fetch(`${BACKEND_REST}/api/session/${this.sessionId}/phase`);
    const data = (await res.json()) as { phase: Phase };
    return data.phase;
  }
}
