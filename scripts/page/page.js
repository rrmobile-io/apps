// The review page. Everything a recording or a note says is put in as text, never as HTML.
import { differ, play } from "./replay.js";

const $ = (id) => document.getElementById(id);
/** Makes an element: `h("p", { className: "lead" }, "text")`. */
function h(name, given = {}, ...inside) {
  const element = Object.assign(document.createElement(name), given);
  element.append(...inside.filter((one) => one !== null && one !== undefined && one !== false));
  return element;
}

const WORDS = {
  same: "Same",
  changed: "Changed",
  new: "New",
  missing: "Row is gone",
  unstable: "Unstable",
  leaked: "Leaked",
  crashed: "Crashed",
  silent: "No recording",
  unfinished: "Unfinished",
  error: "SDK error",
  broken: "Broken",
  covered: "Covered",
};
const GROUPS = { todo: "To review", follows: "Settled by another app", same: "Same", all: "All" };
const usual = (row) => ["same", "changed", "new", "missing"].includes(row.status);
const groupOf = (row) =>
  row.approved ? "todo" : row.follows ? "follows" : row.status === "same" ? "same" : "todo";
/** What needs a look most comes first. */
const rank = (row) =>
  !usual(row) ? 0 : row.status === "changed" || row.status === "missing" ? 1 : row.approved ? 3 : 2;

let state;
const chosen = { group: "todo", app: "", device: "" };
/** The card of each row. It stays when the state changes, because its replays take time to draw. */
const cards = new Map();

async function ask(path, given) {
  $("problem").hidden = true;
  const answer = await fetch(
    path,
    given && {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(given),
    },
  ).catch(() => null);
  const said = await answer?.json();
  if (!answer?.ok) {
    $("problem").textContent = said?.error ?? "The review has ended. Start review.mjs again.";
    $("problem").hidden = false;
    // A part of it may have been done.
    if (answer && given) return ask("/state");
    return;
  }
  state = said;
  show();
}

/** The screens of a row, each with its caption. Replays are drawn when `draw` is called. */
function screens(row) {
  const query = new URLSearchParams({ key: row.key });
  const waiting = [];
  const figure = (caption, inside) => h("figure", {}, inside, h("figcaption", {}, caption));
  /** A place that `start` fills once the row is near the window. */
  const later = (start) => {
    const place = h("div", { className: "screen" });
    waiting.push(() =>
      start(place).catch((error) =>
        place.replaceChildren(h("p", {}, `The replay cannot be drawn: ${error.message}`)),
      ),
    );
    return place;
  };
  const replay = (which, boxes) => later((place) => play(place, row.key, which, boxes));
  const picture = row.has.picture ? `/picture?${query}` : null;
  const all = [];
  if (picture)
    all.push(figure("Real screen", h("img", { src: picture, alt: "", loading: "lazy" })));
  else if (row.status !== "missing")
    all.push(
      figure("Real screen", h("p", { className: "screen none" }, "This run has no picture of it.")),
    );
  if (row.status === "changed" || row.status === "missing")
    all.push(
      figure(
        "Approved replay",
        row.has.before
          ? replay("before", row.boxes.before)
          : h("p", { className: "screen none" }, "No recording was kept."),
      ),
    );
  if (row.has.now)
    all.push(
      figure(row.status === "changed" ? "New replay" : "Replay", replay("now", row.boxes.now)),
    );
  // What changed since the approval, or for a row with none, how the replay differs from the screen.
  const approved = row.status === "changed" && row.has.before;
  if (row.has.now && (approved || picture))
    all.push(
      figure(
        approved ? "Approved and new, difference" : "Screen and replay, difference",
        later((place) => differ(place, row.key, { picture, approved })),
      ),
    );
  return {
    element: h("div", { className: "screens" }, ...all),
    draw: () => Promise.all(waiting.splice(0).map((start) => start())),
  };
}

const seen = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) {
        seen.unobserve(target);
        target.draw();
      }
  },
  { rootMargin: "600px" },
);

function card(row) {
  const { element, draw } = screens(row);
  Object.assign(element, { title: "Enlarge", role: "button", tabIndex: 0 });
  element.ariaLabel = `Enlarge ${row.row} of ${row.app} on ${row.device}`;
  element.onclick = () => enlarge(row.key);
  element.onkeydown = ({ key }) => key === "Enter" && enlarge(row.key);
  const badge = h("span", { className: "badge" });
  const why = h("p", { className: "why" });
  const notes = h("ul", { className: "notes" });
  const actions = h("div", { className: "actions" });
  const article = h(
    "article",
    { draw },
    h("header", {}, h("h2", {}, row.title ?? row.row), badge),
    h("p", { className: "about" }, `${row.row} · ${row.app} · ${row.device}`),
    why,
    element,
    row.diff && h("details", {}, h("summary", {}, "What differs, as text"), h("pre", {}, row.diff)),
    notes,
    actions,
  );
  seen.observe(article);
  return { article, badge, why, notes, actions };
}

const button = (text, click, className = "") =>
  h("button", { type: "button", className, onclick: click }, text);
const approveButton = (row) =>
  row.approved
    ? button("Undo", () => ask("/undo", { key: row.key }))
    : row.approvable &&
      button(
        row.status === "missing" ? "Remove its baseline" : "Approve",
        () => ask("/approve", { keys: [row.key] }),
        "main",
      );

function reason(row) {
  if (row.follows)
    return `The same screen as in ${row.follows}. Approving that one settles this one.`;
  if (row.waits) return `It differs from ${row.waits}. Approve that one first.`;
  if (row.status === "missing") return "It has a baseline, and the app has no such row any more.";
  return usual(row) ? "" : (row.why ?? "");
}

function update(row) {
  const { article, badge, why, notes, actions } = cards.get(row.key);
  badge.textContent = row.approved ? "Approved" : WORDS[row.status];
  badge.dataset.kind = row.approved || row.status === "same" ? "good" : usual(row) ? "new" : "bad";
  why.textContent = reason(row);
  why.hidden = !why.textContent;
  notes.replaceChildren(
    ...row.notes.map((note, index) =>
      h(
        "li",
        { className: note.kind },
        h("strong", {}, note.kind === "fault" ? "Fault: " : "Known limit: "),
        note.text,
        note.work && h("span", { className: "about" }, ` Logged in ${note.work}.`),
        " ",
        button("Remove", () => ask("/forget", { key: row.key, index, text: note.text }), "link"),
      ),
    ),
  );
  notes.hidden = !row.notes.length;
  const log = button("Log work", () => write(row, actions, true));
  log.disabled = !state.work;
  if (!state.work) log.title = 'Name a folder first: "work" in review.local.json';
  actions.replaceChildren(
    ...[approveButton(row), button("Mark as fault", () => write(row, actions, false)), log].filter(
      Boolean,
    ),
  );
  article.dataset.status = row.status;
}

/** The form for a note, in the place of the buttons. */
function write(row, actions, log) {
  const text = h("textarea", { rows: 3, required: true });
  const kind = h(
    "select",
    {},
    h("option", { value: "fault" }, "A fault"),
    h("option", { value: "limit" }, "A known limit"),
  );
  const form = h(
    "form",
    {
      onsubmit(event) {
        event.preventDefault();
        ask("/note", { key: row.key, kind: kind.value, text: text.value, log });
      },
    },
    h("label", {}, log ? "What is to be done?" : "What is wrong?", text),
    !log && h("label", {}, "It is ", kind),
    h(
      "div",
      { className: "actions" },
      h("button", { className: "main" }, log ? "Log it" : "Save"),
      button("Cancel", () => update(row)),
    ),
  );
  actions.replaceChildren(form);
  text.focus();
}

const shown = () =>
  state.rows
    .filter(
      (row) =>
        (chosen.group === "all" || groupOf(row) === chosen.group) &&
        (!chosen.app || row.app === chosen.app) &&
        (!chosen.device || row.device === chosen.device),
    )
    .sort((a, b) => rank(a) - rank(b) || a.row.localeCompare(b.row) || a.key.localeCompare(b.key));

function filter(name, options) {
  const place = document.querySelector(`[data-filter=${name}]`);
  place.replaceChildren(
    place.firstElementChild,
    ...options.map(([value, text]) => {
      const one = button(text, () => {
        chosen[name] = value;
        show();
      });
      one.setAttribute("aria-pressed", chosen[name] === value);
      return one;
    }),
  );
}

function show() {
  const { run, rows, unsaved, trial } = state;
  const sdks = [...new Set(rows.map((row) => row.sdk))].join(", ");
  $("about").replaceChildren(
    ...(run
      ? [
          h("a", { href: run.url, target: "_blank", rel: "noreferrer" }, `Run ${run.id}`),
          ` of ${run.day}, on ${run.branch} at ${run.commit}: “${run.title}”. `,
        ]
      : ["A run of this machine. "]),
    `SDK ${sdks}. `,
    trial ? "These are baselines of your own, not those of the repo. " : "",
    unsaved ? h("strong", {}, `${unsaved} changed baselines are not committed yet.`) : "",
  );
  const count = (test) => rows.filter(test).length;
  filter(
    "group",
    Object.entries(GROUPS).map(([value, text]) => [
      value,
      `${text} ${count((row) => value === "all" || groupOf(row) === value)}`,
    ]),
  );
  for (const name of ["app", "device"])
    filter(name, [
      ["", "All"],
      ...[...new Set(rows.map((row) => row[name]))].map((one) => [one, one]),
    ]);

  const now = shown();
  for (const row of now) {
    if (!cards.has(row.key)) cards.set(row.key, card(row));
    update(row);
  }
  const wanted = now.map((row) => cards.get(row.key).article);
  for (const one of $("cards").children) one.hidden = !wanted.includes(one);
  // One that is there stays where it is, and only its order changes: moved, its frames would load again.
  $("cards").append(...wanted.filter((one) => one.parentElement === null));
  wanted.forEach((one, i) => {
    one.style.order = i;
  });

  $("empty").hidden = now.length > 0;
  $("empty").textContent =
    chosen.group === "todo"
      ? "Nothing to review: every row is the same as its baseline."
      : "No row.";
  const open = now.filter((row) => row.approvable && !row.approved);
  $("approve-all").hidden = open.length < 2;
  $("approve-all").textContent = `Approve these ${open.length}`;
  $("approve-all").onclick = () => {
    const faults = open.filter((row) => row.notes.some((note) => note.kind === "fault")).length;
    const words = `Approve ${open.length} rows?${faults ? ` ${faults} of them have a fault noted.` : ""}`;
    if (confirm(words)) ask("/approve", { keys: open.map((row) => row.key) });
  };
}

/** One row as large as the window, with the next one a key away. */
function enlarge(key) {
  const all = shown();
  const at = all.findIndex((row) => row.key === key);
  const row = all[at];
  if (!row) return $("large").close();
  const { element, draw } = screens(row);
  const go = (step) => all[at + step] && enlarge(all[at + step].key);
  const back = button("Previous", () => go(-1));
  const next = button("Next", () => go(1));
  back.disabled = at === 0;
  next.disabled = at === all.length - 1;
  const act = approveButton(row);
  act?.addEventListener?.("click", () => (all[at + 1] ? go(1) : $("large").close()));
  $("large").replaceChildren(
    h(
      "header",
      {},
      h("h2", {}, `${row.title ?? row.row} · ${row.app} · ${row.device}`),
      h("p", { className: "about" }, `${WORDS[row.status]}, ${at + 1} of ${all.length}`),
      h(
        "div",
        { className: "actions" },
        act,
        back,
        next,
        button("Close", () => $("large").close()),
      ),
    ),
    element,
  );
  $("large").onkeydown = ({ key: pressed }) => {
    if (pressed === "ArrowLeft") go(-1);
    if (pressed === "ArrowRight") go(1);
  };
  if (!$("large").open) $("large").showModal();
  draw();
}

$("fine").onchange = ({ target }) => document.body.classList.toggle("fine", target.checked);
$("outline").onchange = ({ target }) => document.body.classList.toggle("plain", !target.checked);
ask("/state");
