import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!inputName) throw new Error("no .in file found");

const rows = JSON.parse(readFileSync(join(inputDir, inputName), "utf8"));

const needsQuote = /[",\n\r]/;
function escapeCsv(text) {
  return needsQuote.test(text)
    ? '"' + text.replaceAll('"', '""') + '"'
    : text;
}

// Column names get a discovery id once; rows store ids, not strings,
// so the output pass is pure array indexing with no string hashing.
const columnIds = new Map();
const columnNames = [];

function flattenInto(obj, prefix, out) {
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    const path = prefix ? prefix + "." + key : key;
    if (value === null) {
      pushCell(out, path, "");
    } else if (typeof value === "object") {
      if (Array.isArray(value)) {
        pushCell(out, path, escapeCsv(JSON.stringify(value)));
      } else {
        flattenInto(value, path, out);
      }
    } else if (typeof value === "string") {
      pushCell(out, path, escapeCsv(value));
    } else if (typeof value === "number") {
      pushCell(out, path, JSON.stringify(value));
    } else {
      pushCell(out, path, String(value));
    }
  }
}

function pushCell(out, path, text) {
  let id = columnIds.get(path);
  if (id === undefined) {
    id = columnNames.length;
    columnIds.set(path, id);
    columnNames.push(path);
  }
  out.push(id, text);
}

const flatRows = new Array(rows.length);
for (let i = 0; i < rows.length; i++) {
  const flat = [];
  flattenInto(rows[i], "", flat);
  flatRows[i] = flat;
}

const sortedColumns = [...columnNames].sort();
const width = sortedColumns.length;
const positionById = new Array(width);
for (let i = 0; i < width; i++) {
  positionById[columnIds.get(sortedColumns[i])] = i;
}

const lines = new Array(flatRows.length + 1);
lines[0] = sortedColumns.map(escapeCsv).join(",");
for (let r = 0; r < flatRows.length; r++) {
  const cells = new Array(width).fill("");
  const flat = flatRows[r];
  for (let i = 0; i < flat.length; i += 2) {
    cells[positionById[flat[i]]] = flat[i + 1];
  }
  lines[r + 1] = cells.join(",");
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, inputName.slice(0, -3) + ".out"),
  lines.join("\n") + "\n",
);
