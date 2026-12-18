import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
const rows = JSON.parse(readFileSync(join(inputDir, inputName), "utf8"));

const columns = new Map();
const records = [];

function cellText(value) {
  if (value === null) return "";
  if (typeof value === "string") return quote(value);
  if (Array.isArray(value)) return quote(JSON.stringify(value));
  return JSON.stringify(value);
}

const NEEDS_QUOTE = /[",\n\r]/;
function quote(text) {
  return NEEDS_QUOTE.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

function flatten(row, out) {
  const stack = [[row, ""]];
  while (stack.length) {
    const [value, prefix] = stack.pop();
    const keys = Object.keys(value);
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i];
      const name = prefix ? prefix + "." + key : key;
      const field = value[key];
      if (field !== null && typeof field === "object" && !Array.isArray(field)) {
        stack.push([field, name]);
      } else {
        let index = columns.get(name);
        if (index === undefined) { index = columns.size; columns.set(name, index); }
        out.push(index, cellText(field));
      }
    }
  }
}

for (const row of rows) {
  const record = [];
  flatten(row, record);
  records.push(record);
}

const names = [...columns.keys()].sort();
const order = names.map((name) => columns.get(name));
const position = new Array(columns.size);
order.forEach((oldIndex, newIndex) => { position[oldIndex] = newIndex; });

let output = names.map(quote).join(",") + "\n";
for (const record of records) {
  const cells = new Array(names.length).fill("");
  for (let i = 0; i < record.length; i += 2) cells[position[record[i]]] = record[i + 1];
  output += cells.join(",") + "\n";
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, inputName.replace(/\.in$/, ".out")), output);
