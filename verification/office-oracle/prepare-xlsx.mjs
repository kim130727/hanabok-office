import fs from "node:fs";
import { importTsModule } from "../import-ts.mjs";
import { compareOoxmlRoundTrip } from "../roundtrip-comparator.mjs";
import { compareXlsxCalculations } from "../calculation-comparator.mjs";

const baseline = JSON.parse(fs.readFileSync(new URL("./oracle-baseline.json", import.meta.url)));
const fixture = baseline.fixtures.find(f => f.format === "xlsx");
const root = new URL("../../", import.meta.url);
const original = fs.readFileSync(new URL(fixture.path, root));
const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
const edited = Buffer.from(await transformXlsxWorkbook(new Uint8Array(original), {
  kind: "defineNamedRange", name: "OfficeBudget",
}));
const structure = compareOoxmlRoundTrip(original, edited, { expectedFormat: "xlsx" });
if (!structure.ok) throw new Error(structure.errors.join("\n"));
const calc = compareXlsxCalculations(edited, fixture.oracleCells);
if (!calc.ok) throw new Error(calc.failures.join("\n"));
fs.writeFileSync(new URL("node_modules/.cache/office-budget.xlsx", root), edited);
