import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { auditCatalogImport } from "../lib/catalog-import-audit.mjs";

const draftPath = resolve(process.argv[2] || "data/catalog/telegram-import-draft.json");
const manifestPath = resolve(process.argv[3] || "data/catalog/telegram-media-manifest.json");
const report = auditCatalogImport(
  JSON.parse(readFileSync(draftPath, "utf8")),
  JSON.parse(readFileSync(manifestPath, "utf8"))
);
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (report.counts.error > 0) process.exitCode = 1;
