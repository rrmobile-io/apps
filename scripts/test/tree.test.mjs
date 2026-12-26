import assert from "node:assert/strict";
import { test } from "node:test";
import { lines, texts, tree } from "../lib/tree.mjs";

const box = (id, x, y, more = {}) => ({ id, type: "view", x, y, width: 10, height: 10, ...more });
const page = (...children) => ({
  type: 2,
  data: { node: { id: 1, type: "root", width: 100, height: 100, children } },
});
const change = (data) => ({
  type: 3,
  data: { source: 0, removes: [], adds: [], texts: [], attributes: [], ...data },
});

test("changes are put into the last full snapshot", () => {
  const events = [
    page(box(9, 0, 0)),
    page(box(2, 0, 0, { style: { opacity: 1, color: "#ffffff" } }), {
      ...box(3, 0, 20),
      type: "text",
      text: "a",
    }),
    change({
      removes: [{ parentId: 1, id: 3 }],
      adds: [{ parentId: 1, nextId: 2, node: { ...box(3, 0, 40), type: "text", text: "b" } }],
      texts: [{ id: 3, value: "c" }],
      attributes: [{ id: 2, attributes: { y: 5, style: { opacity: null } } }],
    }),
    { type: 3, data: { source: 3, id: 2, x: 0, y: 7 } },
  ];
  const { children } = tree(events);
  assert.deepEqual(
    children.map((one) => one.id),
    [3, 2],
  );
  assert.equal(children[0].text, "c");
  assert.deepEqual(children[1], {
    ...box(2, 0, 5),
    style: { color: "#ffffff" },
    scrollX: 0,
    scrollY: 7,
  });
});

test("an input event changes a value or a tick", () => {
  const input = { ...box(2, 0, 0), type: "input", inputType: "text", value: "" };
  const tick = { ...box(3, 0, 20), type: "checkbox", checked: false };
  const typed = (id, text, isChecked) => ({ type: 3, data: { source: 5, id, text, isChecked } });
  const { children } = tree([page(input, tick), typed(2, "**", false), typed(3, "", true)]);
  assert.equal(children[0].value, "**");
  assert.equal(children[1].checked, true);
});

test("events that do not fit together are an error", () => {
  assert.throws(() => tree([page(box(2, 0, 0), box(2, 0, 20))]), /twice/);
  assert.throws(() => tree([page(), change({ texts: [{ id: 5, value: "a" }] })]), /not there/);
  assert.throws(() => tree([page(), change({ removes: [{ parentId: 1, id: 5 }] })]), /not there/);
});

test("IDs, tiny moves and an order nobody sees make no difference", () => {
  const one = tree([page(box(2, 0, 0), box(3, 0, 20))]);
  const other = tree([page(box(8, 0, 20.1), box(7, 0, 0))]);
  assert.deepEqual(lines(one), lines(other));
});

test("the order of what overlaps, a color, a text and a place make one", () => {
  const usual = lines(tree([page(box(2, 0, 0), box(3, 5, 5, { style: { color: "#000000" } }))]));
  const swapped = lines(tree([page(box(3, 5, 5, { style: { color: "#000000" } }), box(2, 0, 0))]));
  const colored = lines(tree([page(box(2, 0, 0), box(3, 5, 5, { style: { color: "#000001" } }))]));
  const moved = lines(tree([page(box(2, 0, 0), box(3, 5, 6, { style: { color: "#000000" } }))]));
  for (const other of [swapped, colored, moved]) assert.notDeepEqual(usual, other);
});

test("a drawing is kept by its hash", () => {
  const drawing = (d) =>
    lines(box(2, 0, 0, { vector: { width: 1, height: 1, children: [{ type: "path", d }] } }));
  assert.match(drawing("M0 0")[0], /vector=\[\d+ characters, [0-9a-f]{12}\]/);
  assert.notDeepEqual(drawing("M0 0"), drawing("M0 1"));
});

test("a text is found in every event, and a drawing is no text", () => {
  const events = [
    page({ ...box(2, 0, 0), type: "text", text: "in a snapshot" }),
    change({ texts: [{ id: 2, value: "in a change" }] }),
    { type: 3, data: { source: 5, id: 2, text: "typed", isChecked: false } },
    page(box(3, 0, 0, { vector: { d: "M25 25" } })),
  ];
  assert.deepEqual([...texts(events)], ["in a snapshot", "in a change", "typed"]);
});
