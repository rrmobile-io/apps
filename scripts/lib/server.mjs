// The review page's server. It writes into this checkout, so it answers this machine only, and only
// its own page: a page of another site that the browser has open cannot use it.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import { extname, join } from "node:path";
import { KINDS, logWork } from "./notes.mjs";
import { root } from "./results.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};
const font = (name, style) =>
  `node_modules/@fontsource-variable/${name}/files/${name}-${style}.woff2`;
/** Every file the page can ask for. */
const FILES = {
  "/": "scripts/page/index.html",
  "/page.js": "scripts/page/page.js",
  "/replay.js": "scripts/page/replay.js",
  "/page.css": "scripts/page/page.css",
  "/convert.js": "node_modules/@rrmobile/convert/dist/convert.js",
  "/player.js": "node_modules/@rrweb/replay/dist/replay.umd.min.cjs",
  "/player.css": "node_modules/@rrweb/replay/dist/style.min.css",
  "/roboto.woff2": font("roboto", "latin-wght-normal"),
  "/roboto-italic.woff2": font("roboto", "latin-wght-italic"),
  "/noto-serif.woff2": font("noto-serif", "latin-wght-normal"),
  "/noto-serif-italic.woff2": font("noto-serif", "latin-wght-italic"),
  "/dancing-script.woff2": font("dancing-script", "latin-wght-normal"),
};
/** Nothing from another place: a recording must not be able to ask for anything either. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/**
 * @param rows of review.mjs
 * @param notes the notebook of notes.mjs
 * @param work the folder that logged work goes to, or null
 * @param run what the page says about the run, or null for one of this machine
 * @param trial whether the baselines are not those of this repo
 */
export async function serve({ port, rows, notes, work, run, trial }) {
  const unsaved = () =>
    trial
      ? 0
      : execFileSync("git", ["status", "--porcelain", "-uall", "--", "baselines"], {
          cwd: root,
          encoding: "utf8",
        })
          .split("\n")
          .filter((line) => line.endsWith(".txt")).length;
  const state = () => {
    const all = notes.all();
    return {
      run,
      trial,
      work: !!work,
      unsaved: unsaved(),
      rows: rows.state().map((row) => ({ ...row, notes: all[row.key] ?? [] })),
    };
  };

  const actions = {
    "/approve": ({ keys }) => rows.approve(keys),
    "/undo": ({ key }) => rows.undo(key),
    "/note": ({ key, kind, text, log }) => {
      const row = rows.find(key);
      if (!KINDS.includes(kind) || typeof text !== "string" || !text.trim())
        throw new Error("A note needs some words");
      if (log && !work)
        throw new Error('Name the folder for work first: "work" in review.local.json');
      const day = new Date().toLocaleDateString("sv");
      const note = { kind, text: text.trim(), day, sdk: row.sdk };
      if (log)
        note.work = logWork(work, { ...row, text: note.text, day, run: { ...run, sdk: row.sdk } });
      notes.add(key, note);
    },
    "/forget": ({ key, index, text }) => notes.remove(key, index, text),
  };

  const server = http.createServer(async (request, response) => {
    const send = (status, body, type = "application/json") =>
      response
        .writeHead(status, {
          "content-type": type,
          "content-security-policy": POLICY,
          "x-content-type-options": "nosniff",
          "cache-control": "no-store",
        })
        .end(body);
    try {
      const here = [`localhost:${server.address().port}`, `127.0.0.1:${server.address().port}`];
      const { host, origin } = request.headers;
      // The name of another site can be led to this machine, and then only its name gives it away.
      if (!here.includes(host)) return send(403, "{}");
      const { pathname, searchParams } = new URL(request.url, `http://${host}`);
      if (request.method === "POST") {
        if (origin !== `http://${host}` || request.headers["content-type"] !== "application/json")
          return send(403, "{}");
        const act = Object.hasOwn(actions, pathname) && actions[pathname];
        if (!act) return send(404, "{}");
        act(JSON.parse(await body(request)));
        return send(200, JSON.stringify(state()));
      }
      if (request.method !== "GET") return send(405, "{}");
      if (Object.hasOwn(FILES, pathname)) {
        const file = FILES[pathname];
        return send(200, readFileSync(join(root, file)), TYPES[extname(file)] ?? TYPES[".js"]);
      }
      const key = searchParams.get("key");
      if (pathname === "/state") return send(200, JSON.stringify(state()));
      if (pathname === "/picture") return send(200, rows.picture(key), "image/png");
      if (pathname === "/recording")
        return send(200, rows.recording(key, searchParams.get("which")), "application/x-ndjson");
      send(404, "{}");
    } catch (error) {
      send(400, JSON.stringify({ error: error.message }));
    }
  });
  await new Promise((done, failed) => {
    server.on("error", failed);
    server.listen(port, "127.0.0.1", done);
  });
  return { url: `http://localhost:${server.address().port}`, close: () => server.close() };
}

async function body(request) {
  const parts = [];
  let length = 0;
  for await (const part of request) {
    length += part.length;
    if (length > 1024 * 1024) throw new Error("That is too long");
    parts.push(part);
  }
  return Buffer.concat(parts).toString();
}
