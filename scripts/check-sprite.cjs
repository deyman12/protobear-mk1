// dev-only: validate sprite frame row lengths
const src = require("fs").readFileSync("src/components/mascot/bearSprite.ts", "utf8");
for (const name of ["PERCH", "FLY1", "FLY2", "FIRE"]) {
  const start = src.indexOf(`const ${name} = [`);
  const end = src.indexOf("];", start);
  const rows = [...src.slice(start, end).matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  const lens = rows.map((r) => r.length);
  const ok = lens.every((l) => l === lens[0]);
  console.log(name, "rows:", rows.length, "width:", lens.join(","), ok ? "OK" : "MISMATCH <<");
  if (!ok) rows.forEach((r, i) => console.log(" ", String(i).padStart(2), r.length, JSON.stringify(r)));
}
