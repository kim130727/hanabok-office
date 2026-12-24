import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function loadTs(relPath) {
  const source = await readFile(new URL(relPath, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  return import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
}

const { createBetterOfficeCommandAdapter: adapter } = await loadTs("../src/adapters/office/commandAdapter.ts");
const { officeCommands } = await loadTs("../src/adapters/office/ribbonCommands.ts");
const {
  defaultBindingKindForDocType,
  formatBoundValue,
  resolveFieldBindings,
} = await loadTs("../src/adapters/office/templateBinder.ts");

test("disabled, missing and refused commands never report success", async () => {
  assert.equal(await adapter("betteroffice-docx", null).undo(), false);
  const calls = [];
  const api = adapter("betteroffice-xlsx", {
    getState(id) {
      if (id === "unknown") throw Error();
      return { enabled: id !== "undo" };
    },
    execute(id) {
      calls.push(id);
      return { ok: false };
    },
  });
  assert.equal(await api.undo(), false);
  assert.equal(await api.execute("unknown"), false);
  assert.equal(await api.redo(), false);
  assert.deepEqual(calls, ["redo"]);
});

test("state and execution use the same payload, subscriptions detach", async () => {
  const payload = { scale: 1.25 };
  let subscribed = false;
  const api = adapter("betteroffice-pptx", {
    subscribe() {
      subscribed = true;
      return () => {
        subscribed = false;
      };
    },
    getState(id, args) {
      return { enabled: args === payload, active: id === "zoom" };
    },
    execute(id, args) {
      return { ok: id === "zoom" && args === payload };
    },
  });
  const detach = api.subscribe(() => {});
  assert.equal(subscribed, true);
  detach();
  assert.equal(subscribed, false);
  assert.equal(api.getCommandState("zoom", payload).active, true);
  assert.equal(await api.execute("zoom", payload), true);
});

test("search results have distinct labels and only viewing commands are available to readers", () => {
  const safe = new Set([
    "copy",
    "zoom",
    "find",
    "findReplace",
    "tableGridlines",
    "print",
    "commentsSidebar",
    "reviewPrevious",
    "reviewNext",
    "exportPng",
    "proposalsPanel",
  ]);
  for (const groups of Object.values(officeCommands)) {
    const actions = Object.values(groups).flat();
    assert.equal(new Set(actions.map(([label]) => label)).size, actions.length);
    for (const [, id, , view] of actions) assert.equal(Boolean(view), safe.has(id));
  }
});

test("templateBinder resolves default binding kinds and formats KRW currency values", () => {
  assert.equal(defaultBindingKindForDocType("DOCX"), "docx_content_control");
  assert.equal(defaultBindingKindForDocType("XLSX"), "xlsx_named_range");
  assert.equal(defaultBindingKindForDocType("PPTX"), "pptx_placeholder");
  assert.equal(defaultBindingKindForDocType("HWPX"), "hwp_field");
  assert.equal(defaultBindingKindForDocType("HTML"), "html_slot");

  assert.equal(formatBoundValue(300000, "currency_krw"), "300,000원");
  const resolved = resolveFieldBindings(
    { event_name: "여름 수련회", amount_krw: 1500000, empty_field: null },
    {
      event_name: { target: "행사명" },
      amount_krw: { target: "예산", format: "currency_krw" },
      empty_field: { target: "비고" },
    },
  );
  assert.deepEqual(resolved, { 행사명: "여름 수련회", 예산: "1,500,000원" });
});
