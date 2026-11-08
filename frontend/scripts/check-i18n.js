const fs = require("fs");
const path = require("path");

const id = JSON.parse(fs.readFileSync(path.join(__dirname, "../locales/id.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(__dirname, "../locales/en.json"), "utf8"));

const flat = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? flat(v, `${p}${k}.`) : [`${p}${k}`]
  );

const a = new Set(flat(id));
const b = new Set(flat(en));
const missingInEn = [...a].filter((k) => !b.has(k));
const missingInId = [...b].filter((k) => !a.has(k));

if (missingInEn.length || missingInId.length) {
  console.error("i18n validation failed:");
  if (missingInEn.length) console.error("Missing in en.json:", missingInEn);
  if (missingInId.length) console.error("Missing in id.json:", missingInId);
  process.exit(1);
}

console.log(`i18n keys OK! ${a.size} symmetric translation keys verified.`);
