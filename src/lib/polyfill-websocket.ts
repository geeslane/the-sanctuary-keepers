import { WebSocket as NodeWebSocket } from "ws";

// Local Node 20 has no global WebSocket. Supabase realtime expects one (Node 22+).
// Import this only from vite.config.ts for local SSR. Do not ship into the Worker bundle.
if (typeof globalThis.WebSocket === "undefined") {
  (globalThis as typeof globalThis & { WebSocket: typeof NodeWebSocket }).WebSocket =
    NodeWebSocket as unknown as typeof WebSocket;
}
