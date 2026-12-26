// Takes the recordings of one device, in memory. The SDK sends each event as a message over a
// WebSocket, and by POST while that is not open or when an event is too large for it.
//
// Each run has a receiver of its own on a free port, and the device's port 4100 is led to it. So
// several devices can be tested at once, and nothing else that listens on 4100 gets their recordings.
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const ADDRESS = /^\/recordings\/([\w-]+)\/events(\/ws)?$/;
const MOST = 64 * 1024 * 1024;

export async function receiver() {
  /** By the recording's ID: its events in the order they came, and when the last one did. */
  const recordings = new Map();
  const sockets = new Set();
  const take = (id, text) => {
    const recording = recordings.get(id) ?? { id, events: [], last: 0 };
    for (const line of text.split("\n")) if (line) recording.events.push(JSON.parse(line));
    recording.last = Date.now();
    recordings.set(id, recording);
  };
  const recordingOf = (request) => ADDRESS.exec(new URL(request.url, "http://localhost").pathname);

  const server = createServer((request, response) => {
    const [, id, socket] = recordingOf(request) ?? [];
    if (request.method !== "POST" || !id || socket) return response.writeHead(404).end();
    const parts = [];
    let size = 0;
    request.on("data", (part) => {
      size += part.length;
      if (size > MOST) request.destroy();
      parts.push(part);
    });
    request.on("end", () => {
      try {
        take(id, Buffer.concat(parts).toString("utf8"));
        response.writeHead(204).end();
      } catch {
        response.writeHead(400).end();
      }
    });
  });

  server.on("upgrade", (request, socket, head) => {
    const [, id, ws] = recordingOf(request) ?? [];
    const key = request.headers["sec-websocket-key"];
    if (!id || !ws || !key) return socket.destroy();
    const answer = createHash("sha1")
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${answer}\r\n\r\n`,
    );
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => socket.destroy());
    const read = frames(socket, (text) => take(id, text));
    if (head.length) read(head);
    socket.on("data", read);
  });

  await new Promise((done, failed) => {
    server.on("error", failed);
    server.listen(0, "127.0.0.1", done);
  });
  return {
    port: server.address().port,
    recordings,
    close() {
      for (const socket of sockets) socket.destroy();
      server.close();
    },
  };
}

/** Reads the frames a client sends (RFC 6455) and gives each whole text message to `take`. */
export function frames(socket, take) {
  let waiting = Buffer.alloc(0);
  let message = [];
  return (part) => {
    waiting = Buffer.concat([waiting, part]);
    for (;;) {
      if (waiting.length < 2) return;
      const last = (waiting[0] & 0x80) !== 0;
      const kind = waiting[0] & 0x0f;
      let length = waiting[1] & 0x7f;
      let at = 2;
      if (length === 126) {
        if (waiting.length < 4) return;
        length = waiting.readUInt16BE(2);
        at = 4;
      } else if (length === 127) {
        if (waiting.length < 10) return;
        length = Number(waiting.readBigUInt64BE(2));
        at = 10;
      }
      // Everything a client sends is masked.
      if (!(waiting[1] & 0x80) || length > MOST) return socket.destroy();
      if (waiting.length < at + 4 + length) return;
      const mask = waiting.subarray(at, at + 4);
      const body = Buffer.from(waiting.subarray(at + 4, at + 4 + length));
      for (let i = 0; i < body.length; i++) body[i] ^= mask[i % 4];
      waiting = waiting.subarray(at + 4 + length);

      if (kind === 8) return socket.end(Buffer.from([0x88, 0]));
      if (kind === 9) socket.write(Buffer.concat([Buffer.from([0x8a, body.length]), body]));
      if (kind > 2) continue;
      message.push(body);
      if (!last) continue;
      const text = Buffer.concat(message).toString("utf8");
      message = [];
      try {
        take(text);
      } catch {
        return socket.destroy();
      }
    }
  };
}
