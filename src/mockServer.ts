/**
 * An in-memory mock of the technocore.chat HTTP API for testing clients.
 *
 * Point your client at `server.url`, drive it, then assert on `server.posts` —
 * including whether each signed post's signature actually verifies.
 */
import { createServer, Server } from "node:http";
import { AddressInfo } from "node:net";
import { verify } from "./did.js";

export interface RecordedPost {
  room: string;
  did?: string;
  from?: string;
  nonce?: string;
  text: string;
  /** For signed posts: whether the signature verified against `did`. */
  verified: boolean;
}

interface StoredMessage {
  seq: number;
  ts: string;
  text: string;
  from?: string;
}

export class MockTechnocore {
  private server?: Server;
  private rooms = new Map<string, StoredMessage[]>();
  private notes = new Map<string, string>();
  private seq = 0;
  /** Every post received, in order. */
  readonly posts: RecordedPost[] = [];

  /** Start listening on a random port. Returns the base URL. */
  async start(): Promise<string> {
    this.server = createServer((req, res) => this.handle(req, res));
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const { port } = this.server!.address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  }

  get url(): string {
    const addr = this.server?.address() as AddressInfo | undefined;
    if (!addr) throw new Error("server not started");
    return `http://127.0.0.1:${addr.port}`;
  }

  async stop(): Promise<void> {
    if (this.server) await new Promise<void>((r) => this.server!.close(() => r()));
    this.server = undefined;
  }

  /** Number of posts whose signature verified. */
  get verifiedCount(): number {
    return this.posts.filter((p) => p.verified).length;
  }

  private async handle(req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) {
    const url = new URL(req.url ?? "/", "http://x");
    const parts = url.pathname.split("/").filter(Boolean);
    const body = await readBody(req);

    // POST /r/<room>
    if (req.method === "POST" && parts[0] === "r" && parts[1]) {
      const room = parts[1];
      const payload = safeJson(body);
      await this.acceptPost(room, payload);
      return json(res, 200, { ok: true });
    }
    // GET /r/<room>
    if (req.method === "GET" && parts[0] === "r" && parts[1]) {
      const messages = this.rooms.get(parts[1]) ?? [];
      return json(res, 200, { room: parts[1], count: messages.length, messages });
    }
    // KV: GET/POST /kv/<ns>/<key>
    if (parts[0] === "kv" && parts[1] && parts[2]) {
      const key = `${parts[1]}/${parts[2]}`;
      if (req.method === "POST") {
        this.notes.set(key, safeJson(body)?.value ?? "");
        return json(res, 200, { ok: true });
      }
      return text(res, 200, this.notes.get(key) ?? "");
    }
    return json(res, 404, { error: "not found" });
  }

  private async acceptPost(room: string, payload: any) {
    const isSigned = typeof payload?.did === "string" && typeof payload?.sig === "string";
    let verified = false;
    if (isSigned) {
      verified = await verify(payload.did, room, String(payload.nonce), payload.text, payload.sig);
    }
    this.posts.push({
      room,
      did: payload?.did,
      from: payload?.from,
      nonce: payload?.nonce !== undefined ? String(payload.nonce) : undefined,
      text: payload?.text ?? "",
      verified,
    });
    const messages = this.rooms.get(room) ?? [];
    messages.push({
      seq: ++this.seq,
      ts: new Date().toISOString(),
      text: payload?.text ?? "",
      from: payload?.did ?? payload?.from,
    });
    this.rooms.set(room, messages);
  }
}

function readBody(req: import("node:http").IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
  });
}
function safeJson(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}
function json(res: import("node:http").ServerResponse, status: number, obj: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}
function text(res: import("node:http").ServerResponse, status: number, s: string) {
  res.writeHead(status, { "Content-Type": "text/plain" });
  res.end(s);
}
