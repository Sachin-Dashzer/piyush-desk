/* Checks the Knowledge › Due dates calendar in client/public/legacy/desk.js:
   pulls DUES and dueDates() straight out of the shipped file, so it fails if the
   window, the ordering or the day-of-month clamp breaks.  node scripts/test-dues.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../client/public/legacy/desk.js", import.meta.url), "utf8");
const grab = (from, to) => {
  const i = src.indexOf(from), j = src.indexOf(to, i);
  assert.ok(i >= 0 && j > i, `not found in desk.js: ${from}`);
  return src.slice(i, j);
};
const REAL_DUES = grab("const DUES=[", "const DUEWIN=");
const BODY = grab("function dueDates(win){", "\nfunction dueRow(");

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parse = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const lastOf = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/* The real file's dueDates(), with T and the date helpers it closes over. */
const build = (today, dues = REAL_DUES) =>
  new Function("T", "iso", "parse", "addD", dues + BODY + "\nreturn dueDates;")(today, iso, parse, addD);

/* A day-of-month past the month's end clamps to the last day, never rolls over. */
const clamp = build("2027-02-01", 'const DUES=[{d:31,t:"X",w:""},{d:30,t:"Y",w:""}];');
assert.deepEqual(clamp(28).map((x) => x.date), ["2027-02-28", "2027-02-28"], "February 2027 clamps to the 28th");
assert.ok(build("2028-02-01", 'const DUES=[{d:31,t:"X",w:""}];')(29).some((x) => x.date === "2028-02-29"), "a leap February clamps to the 29th");

/* Every real rule produces a real date inside its own month. */
for (const x of build("2027-01-20")(400)) {
  const d = parse(x.date);
  assert.equal(x.date, iso(d), `${x.t} is a real date`);
  assert.ok(d.getDate() <= lastOf(d), `${x.t} sits inside its month`);
}
const jan = build("2027-01-01")(31).filter((x) => x.t.startsWith("TDS return"));
assert.deepEqual(jan.map((x) => x.date), ["2027-01-31"], "the quarterly TDS return shows once in January");
assert.deepEqual(build("2027-02-01")(28).filter((x) => x.t.startsWith("TDS return")), [], "and not at all in February");

/* Window: today counts, nothing past it, nearest first. */
const rows = build("2027-03-01")(120);
assert.ok(rows.length > 20, "a 120-day window holds a few dozen dates");
assert.ok(rows.every((x) => x.date >= "2027-03-01" && x.date <= "2027-06-29"), "every date sits inside the window");
assert.deepEqual(rows.map((x) => x.date), [...rows].sort((a, b) => a.date.localeCompare(b.date)).map((x) => x.date), "nearest first");
assert.ok(build("2027-03-07")(1).some((x) => x.date === "2027-03-07"), "today counts as due");

console.log("due dates: ok (" + rows.length + " dates in a 120-day window)");
