import assert from "node:assert/strict";
import { test } from "node:test";
import { frames, receiver } from "../lib/receiver.mjs";

const until = async (ready) => {
  for (let time = 0; time < 200 && !ready(); time++)
    await new Promise((done) => setTimeout(done, 10));
  assert.ok(ready());
};

test("events come over a WebSocket and by POST", async () => {
  const inbox = await receiver();
  try {
    const socket = new WebSocket(`ws://localhost:${inbox.port}/recordings/a-1/events/ws?token=key`);
    await new Promise((done) => socket.addEventListener("open", done));
    const long = "é".repeat(70_000);
    for (const text of ["short", "x".repeat(300), long]) socket.send(JSON.stringify({ text }));
    await until(() => inbox.recordings.get("a-1")?.events.length === 3);
    assert.equal(inbox.recordings.get("a-1").events[2].text, long);
    socket.close();

    const post = (id, body) =>
      fetch(`http://localhost:${inbox.port}/recordings/${id}/events`, { method: "POST", body });
    assert.equal((await post("b", '{"n":1}\n{"n":2}')).status, 204);
    assert.deepEqual(inbox.recordings.get("b").events, [{ n: 1 }, { n: 2 }]);
    assert.equal((await post("c", "not JSON")).status, 400);
    assert.equal((await fetch(`http://localhost:${inbox.port}/other`)).status, 404);
  } finally {
    inbox.close();
  }
});

test("a message in pieces is put together", () => {
  const seen = [];
  const read = frames({ write() {}, end() {}, destroy: () => assert.fail("closed") }, (text) =>
    seen.push(text),
  );
  const frame = (first, text) => {
    const body = Buffer.from(text).map((byte, i) => byte ^ [1, 2, 3, 4][i % 4]);
    return Buffer.concat([Buffer.from([first, 0x80 | body.length, 1, 2, 3, 4]), body]);
  };
  const all = Buffer.concat([
    frame(0x01, "one "),
    frame(0x89, "ping"),
    frame(0x80, "message"),
    frame(0x81, "next"),
  ]);
  for (const byte of all) read(Buffer.from([byte]));
  assert.deepEqual(seen, ["one message", "next"]);
});
