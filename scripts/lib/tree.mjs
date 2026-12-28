// The screen a recording shows at its end, and that screen as lines of text that can be compared.
// The format is in the rrmobile repo: specs/format/events.md and specs/format/wireframes.md.
import { createHash } from "node:crypto";

/**
 * The tree of wireframes after the last event: the last full snapshot, with every change after it.
 * Throws when an event names a wireframe that is not there, or when an ID is used twice.
 */
export function tree(events) {
  let root = null;
  const byId = new Map();
  const index = (node, parent) => {
    if (byId.has(node.id)) throw new Error(`the ID ${node.id} is there twice`);
    byId.set(node.id, { node, parent });
    for (const child of node.children ?? []) index(child, node);
  };
  const forget = (node) => {
    byId.delete(node.id);
    for (const child of node.children ?? []) forget(child);
  };
  const find = (id, what) => {
    const found = byId.get(id);
    if (!found) throw new Error(`${what} names the wireframe ${id}, which is not there`);
    return found;
  };

  for (const { type, data } of events) {
    if (type === 2) {
      byId.clear();
      root = structuredClone(data.node);
      index(root, null);
    }
    if (type !== 3 || !root) continue;
    if (data.source === 0) {
      for (const { id } of data.removes) {
        const { node, parent } = find(id, "a remove");
        if (!parent) throw new Error("a remove names the root");
        parent.children = parent.children.filter((child) => child !== node);
        forget(node);
      }
      for (const { parentId, nextId, node } of data.adds) {
        const parent = find(parentId, "an add").node;
        parent.children ??= [];
        const at =
          nextId === null
            ? parent.children.length
            : parent.children.findIndex((child) => child.id === nextId);
        if (at < 0) throw new Error(`an add goes before ${nextId}, which is not in ${parentId}`);
        const added = structuredClone(node);
        parent.children.splice(at, 0, added);
        index(added, parent);
      }
      for (const { id, value } of data.texts) find(id, "a text").node.text = value;
      for (const { id, attributes } of data.attributes) {
        const { node } = find(id, "a change");
        const { style, ...others } = attributes;
        assign(node, others);
        if (style === null) delete node.style;
        else if (style) assign((node.style ??= {}), style);
      }
    } else if (data.source === 3) {
      assign(find(data.id, "a scroll").node, { scrollX: data.x, scrollY: data.y });
    } else if (data.source === 5) {
      const { node } = find(data.id, "an input");
      if (typeof node.checked === "boolean") node.checked = data.isChecked;
      else node.value = typeof node.value === "number" ? Number(data.text) : data.text;
    }
  }
  return root;
}

function assign(target, values) {
  for (const [key, value] of Object.entries(values)) {
    if (value === null) delete target[key];
    else target[key] = value;
  }
}

/** Every wireframe of a tree, those among the letters of a text included. */
export function* wireframes(node) {
  if (!node) return;
  yield node;
  for (const child of node.children ?? []) yield* wireframes(child);
  for (const box of node.inline ?? [])
    for (const child of box.children ?? []) yield* wireframes(child);
}

/**
 * The tree as text, one line for each wireframe, indented by its depth. What differs between two
 * recordings of the same screen is left out or evened out:
 *
 * - IDs are left out: they mean nothing outside their recording
 * - places and sizes are rounded to half a point
 * - wireframes beside each other that do not overlap go in order of place, because the order the
 *   system kept them in is not seen
 *
 * A drawing or a picture is a line of its own length, so only its size and a hash of it are kept.
 */
export const lines = (root) => placed(root).map(({ line }) => line);

/**
 * The same lines, each with the box its wireframe takes on the screen: left, top, width and height.
 * A rotation or a scale is not in it.
 */
export function placed(root) {
  const out = [];
  const go = (node, depth, left, top) => {
    const { id, type, identifier, x, y, width, height, style, children, ...others } = node;
    const words = [type];
    if (identifier !== undefined) words.push(`#${identifier}`);
    words.push(`at ${half(x ?? 0)},${half(y ?? 0)}`, `size ${half(width)}x${half(height)}`);
    for (const [key, value] of sorted(others)) words.push(`${key}=${short(key, value)}`);
    for (const [key, value] of sorted(style ?? {})) words.push(`style.${key}=${short(key, value)}`);
    const box = [left + (x ?? 0), top + (y ?? 0), width, height];
    out.push({ line: "  ".repeat(depth) + words.join(" "), box });
    for (const child of ordered(children ?? []))
      go(child, depth + 1, box[0] - (node.scrollX ?? 0), box[1] - (node.scrollY ?? 0));
  };
  if (root) go(root, 0, 0, 0);
  return out;
}

const half = (value) => Math.round(value * 2) / 2;
const sorted = (object) => Object.entries(object).sort(([a], [b]) => (a < b ? -1 : 1));
const PLACES = new Set(["scrollX", "scrollY", "contentWidth", "contentHeight"]);

function short(key, value) {
  if (PLACES.has(key)) return half(value);
  const text = JSON.stringify(value, (name, inner) => (name === "id" ? undefined : inner));
  if (key !== "vector" && !(key === "src" && value.startsWith("data:"))) return text;
  const hash = createHash("sha256").update(text).digest("hex").slice(0, 12);
  return `[${text.length} characters, ${hash}]`;
}

/** One that overlaps an earlier one stays after it: it is drawn over it. The others go from the top left. */
function ordered(children) {
  const boxes = children.map(({ x = 0, y = 0, width, height }) => ({
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
  }));
  const overlap = (a, b) =>
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const waiting = children.map((_, i) => i);
  const out = [];
  while (waiting.length) {
    const free = waiting.filter((i) => !waiting.some((j) => j < i && overlap(boxes[i], boxes[j])));
    const next = free.reduce((best, i) => {
      const [a, b] = [boxes[best], boxes[i]];
      return b.top < a.top || (b.top === a.top && b.left < a.left) ? i : best;
    });
    out.push(children[next]);
    waiting.splice(waiting.indexOf(next), 1);
  }
  return out;
}

/** The texts of a whole recording: what a reader of it could see, whatever event it came in. */
export function* texts(value, key) {
  if (typeof value === "string") {
    if (key === "text" || key === "value" || key === "label") yield value;
  } else if (value && typeof value === "object") {
    for (const [name, inner] of Object.entries(value))
      yield* texts(inner, Array.isArray(value) ? key : name);
  }
}
