// What the person who reviews wrote about a row. Notes are not kept in this repo: they are in
// reviews/, which Git ignores, or where review.local.json says, which Git ignores too:
//
//   { "notes": "/a/folder/of/yours/review-notes.json", "work": "/a/folder/of/yours" }
//
// `work` is the folder that logged work goes to, one Markdown file for each row.
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { read, root } from "./results.mjs";

export const KINDS = ["fault", "limit"];

export function settings(file = join(root, "review.local.json")) {
  const own = existsSync(file) ? JSON.parse(read(file)) : {};
  for (const key of ["notes", "work"])
    if (own[key] !== undefined && !isAbsolute(own[key]))
      throw new Error(`"${key}" in ${file} must be a whole path, one that starts at /`);
  if (own.work && !(existsSync(own.work) && statSync(own.work).isDirectory()))
    throw new Error(`${file} names a folder for work that is not there: ${own.work}`);
  return { notes: own.notes ?? join(root, "reviews/notes.json"), work: own.work ?? null };
}

/** The notes of every row, by `<app>/<device>/<row>`. */
export function notebook(file) {
  // Read each time, so that a note written by hand while the page is open is not lost.
  const all = () => (existsSync(file) ? JSON.parse(read(file)) : {});
  const write = (notes) => {
    mkdirSync(dirname(file), { recursive: true });
    const sorted = Object.fromEntries(Object.entries(notes).sort(([a], [b]) => (a < b ? -1 : 1)));
    writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`);
  };
  return {
    all,
    add(key, note) {
      const notes = all();
      write({ ...notes, [key]: [...(notes[key] ?? []), note] });
    },
    /** Takes a note away. `text` is what the page showed, so that never another one goes. */
    remove(key, index, text) {
      const { [key]: own = [], ...others } = all();
      if (own[index]?.text !== text) throw new Error("That note has changed. Load the page again");
      const left = own.filter((_, i) => i !== index);
      write(left.length ? { ...others, [key]: left } : others);
    },
  };
}

/** Writes work to be done into the folder for it, and gives back the name of the file. */
export function logWork(folder, { app, device, row, title, status, diff, text, day, run }) {
  const name = `replay-${app}-${device}-${row}.md`.toLowerCase();
  const file = join(folder, name);
  const shown = diff?.split("\n") ?? [];
  const entry = [
    text,
    "",
    `- Row: \`${row}\`${title ? `, ${title},` : ""} of \`${app}\` on \`${device}\``,
    `- SDK: ${run.sdk}`,
    `- Run: ${run.url ?? "made on this machine"}`,
    `- Result: ${status}`,
    ...(shown.length ? ["", "````diff", ...shown.slice(0, 80), "````"] : []),
    ...(shown.length > 80 ? ["", `And ${shown.length - 80} lines more.`] : []),
  ].join("\n");
  const before = existsSync(file)
    ? `${read(file).trimEnd()}\n\n## Logged again on ${day}\n\n`
    : `# Replay of ${row} in ${app} on ${device}\n\nStatus: logged on ${day} from the review page of the test apps. Nothing is fixed.\n\n`;
  writeFileSync(file, `${before}${entry}\n`);
  return name;
}
