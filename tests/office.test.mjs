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

test("DOCX Korean fallback uses local font weights without replacing Latin or Japanese faces", async (t) => {
  const { createKimjungchulMeasurementProvider } = await loadTs("../src/adapters/office/kimjungchulFontProvider.ts");
  // The data URL test module cannot resolve the optional BetterOffice provider.
  const provider = await createKimjungchulMeasurementProvider();
  const rules = ["400 500", "600 900"].map((weight, i) => ({
    type: 5,
    style: { getPropertyValue: key => ({
      "font-family": "KimjungchulGothic", "font-weight": weight, src: `url(./${i}.otf)`,
    })[key] },
  }));
  t.after(() => { delete globalThis.document; delete globalThis.CSSRule; });
  globalThis.CSSRule = { FONT_FACE_RULE: 5 };
  globalThis.document = { styleSheets: [{ href: "https://local.test/fonts/main.css", cssRules: rules }] };
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(new Uint8Array([1])));
  assert.equal(provider.resolve("Calibri", false, false), undefined);
  assert.equal(provider.resolveScriptFallback("cjk-jp", false, false, "Calibri"), undefined);
  await provider.resolveScriptFallback("cjk-kr", false, false, "Calibri")();
  await provider.resolveScriptFallback("cjk-kr", true, false, "Noto Sans CJK KR")();
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]),
    ["https://local.test/fonts/0.otf", "https://local.test/fonts/1.otf"]);
});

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
    "selectAll",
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

test("localWorkspaceMeta saves, lists, and deletes version snapshots and round-trips base64", async () => {
  const {
    encodeBytesToBase64,
    decodeBase64ToBytes,
    saveRevisionSnapshot,
    listRevisionSnapshots,
    deleteRevisionSnapshots,
  } = await loadTs("../src/adapters/office/localWorkspaceMeta.ts");

  const sample = Uint8Array.of(80, 75, 3, 4, 255, 0, 128);
  assert.deepEqual(decodeBase64ToBytes(encodeBytesToBase64(sample)), sample);

  await saveRevisionSnapshot({
    docId: 9001,
    version: 1,
    fileSize: sample.byteLength,
    note: "초안",
    createdAt: "2026-12-26T00:00:00.000Z",
    encoding: "base64",
    content: encodeBytesToBase64(sample),
  });
  await saveRevisionSnapshot({
    docId: 9001,
    version: 2,
    fileSize: sample.byteLength,
    note: "수정본",
    createdAt: "2026-12-26T01:00:00.000Z",
    encoding: "base64",
    content: encodeBytesToBase64(sample),
  });
  const list = await listRevisionSnapshots(9001);
  assert.equal(list.length, 2);
  assert.equal(list[0].version, 2);
  assert.equal(list[1].version, 1);

  await deleteRevisionSnapshots(9001);
  assert.equal((await listRevisionSnapshots(9001)).length, 0);
});

test("ribbon preserves mixed selections and current field values", () => {
  const store = adapter("betteroffice-docx", {
    getState: id => ({ enabled: true, active: "mixed", value: id === "fontSize" ? 10.5 : null }),
  });
  assert.equal(store.getCommandState("bold").mixed, true);
  assert.equal(store.getCommandState("bold").active, false);
  assert.equal(store.getCommandState("fontSize").value, 10.5);
});

test("ribbon expansion exposes XLSX line styles and PPTX shape tools", () => {
  const choices = (engine, name) => Object.values(officeCommands[engine]).flat()
    .filter(([,id]) => id === name).map(([, ,args]) => args.value);
  assert.deepEqual(choices("betteroffice-xlsx", "borderStyle"), ["solid","double","dotted","dashed"]);
  const tools = choices("betteroffice-pptx", "tool");
  for (const shape of ["parallelogram","trapezoid","rtTriangle","hexagon","octagon",
    "rightArrow","leftArrow","upArrow","downArrow"]) assert.ok(tools.includes("shape:" + shape));
});

test("DOCX contextual editing uses the SDK selection and transform identifiers", () => {
  const actions = Object.values(officeCommands["betteroffice-docx"]).flat();
  const args = id => actions.filter(a => a[1] === id).map(a => a[2]);
  assert.deepEqual(args("tableAction").filter(a => a.startsWith("select")), ["selectRow","selectColumn","selectTable"]);
  assert.deepEqual(args("imageTransform").map(a => a.action), ["flipH","flipV","rotateCW","rotateCCW"]);
  assert.deepEqual(args("setRtl"), [null]);
});

test("XLSX non-home ribbon commands resolve by SDK id independent of Korean labels", () => {
  const actions = Object.values(officeCommands["betteroffice-xlsx"]).flat();
  const byId = id => actions.filter(a => a[1] === id);
  for (const id of [
    "insertRows", "deleteRows", "insertColumns", "deleteColumns",
    "insertSheet", "renameSheet", "deleteSheet", "moveSheet",
    "findReplace", "proposalsPanel", "zoom", "exportPng", "print",
  ]) {
    assert.ok(byId(id).length >= 1, `missing XLSX SDK command: ${id}`);
  }
  assert.deepEqual(byId("insertRows").map(a => a[2].position), ["above", "below"]);
  assert.deepEqual(byId("insertColumns").map(a => a[2].position), ["left", "right"]);
  assert.deepEqual(byId("moveSheet").map(a => a[2].direction), ["left", "right"]);
});

test("PPTX non-home ribbon commands resolve by SDK id independent of Korean labels", () => {
  const actions = Object.values(officeCommands["betteroffice-pptx"]).flat();
  const byId = id => actions.filter(a => a[1] === id);
  for (const id of [
    "insertSlide", "duplicateSlide", "deleteSlide", "tool", "insertImage",
    "tableInsert", "tableDelete", "shapeFill", "shapeStrokeColor", "zOrder",
    "deleteObject", "proposalsPanel", "zoom", "exportPng",
  ]) {
    assert.ok(byId(id).length >= 1, `missing PPTX SDK command: ${id}`);
  }
  assert.ok(byId("tool").some(a => a[2].value === "textBox"));
  assert.ok(byId("zoom").some(a => a[2].scale === "fit"));
});

test("biblicalLanguages converts Koine Greek, Biblical Hebrew/Aramaic, and Akkadian transliteration cleanly", async () => {
  const {
    transliterateGreek,
    transliterateHebrew,
    transliterateAkkadian,
    formatBiblicalInsert,
    BIBLICAL_PRESETS,
  } = await loadTs("../src/adapters/office/biblicalLanguages.ts");

  assert.equal(transliterateGreek("lo/gos"), "λόγος");
  assert.equal(transliterateGreek("a)ga/pee"), "ἀγάπη");
  assert.equal(transliterateGreek("e(brai=os"), "ἑβραῖος");

  const hebrew = transliterateHebrew("shalom");
  assert.ok(hebrew.startsWith("ש"));
  assert.ok(hebrew.includes("\u05C1"));
  assert.ok(hebrew.endsWith("ם"));
  assert.equal(formatBiblicalInsert("חֶסֶד", "hebrew"), "\u2067חֶסֶד\u2069");
  assert.equal(formatBiblicalInsert("חֶסֶד", "hebrew", { isolateRtl: false }), "חֶסֶד");

  assert.equal(transliterateAkkadian("shulmu"), "šulmu");
  assert.equal(transliterateAkkadian("mi-sharu"), "mīšaru");
  assert.equal(transliterateAkkadian("s.t.h.'`"), "ṣṭḫʾʿ");

  assert.ok(BIBLICAL_PRESETS.greek.some(p => p.text === "λόγος"));
  assert.ok(BIBLICAL_PRESETS.hebrew.some(p => p.text === "חֶסֶד"));
  assert.ok(BIBLICAL_PRESETS.akkadian.some(p => p.text === "𒀭"));
});

test("CORE-231~235 명령 별칭, 비활성 사유와 권한 거부",async()=>{
  const {searchRibbon,disabledReason}=await loadTs("../src/adapters/office/commandRouting.ts");
  const commands=Object.values(officeCommands["betteroffice-docx"]).flat();
  for(const term of ["굵 게","진하게".normalize("NFD"),"볼드","STRONG","Bold"]) {
    assert.deepEqual(searchRibbon(commands,term).map(row=>row[1]),["bold"]);
  }
  assert.equal(searchRibbon(commands,"   ").length,0);
  assert.equal(searchRibbon(commands,"insert image")[0][1],"insertImage");
  assert.match(disabledReason(undefined,true,true),/저장/);
  assert.match(disabledReason({enabled:true},false,false),/권한/);
  const api=adapter("betteroffice-xlsx",{
    getState:id=>id==="undo"?{enabled:false,disabledReason:{code:"nothing-to-undo",message:"취소할 기록 없음"}}:{enabled:true},
    execute:id=>{
      if(id==="paste") throw {status:403};
      return {ok:false,failure:{code:"permission-denied",message:"Denied"}};
    },
  });
  assert.equal(api.getCommandState("undo").disabledReason,"취소할 기록 없음");
  for(const id of ["paste","bold"]) assert.match((await api.executeWithFeedback(id)).reason,/권한/);
});

test("CORE-236~240 활성 탭의 같은 버전만 한 번에 편집",async()=>{
  const {applyCommandGroup,composing}=await loadTs("../src/adapters/office/commandRouting.ts");
  assert.ok(composing({isComposing:true}));
  assert.ok(composing({keyCode:229}));
  const commits=[];
  const editor={applyEdits:async request=>{commits.push(request);return {ok:true};}};
  const group=[{expectVersion:"v1",steps:["bold"]},{expectVersion:"v1",steps:["italic"]}];
  assert.throws(()=>applyCommandGroup(editor,group,()=>false),/편집 탭/);
  assert.throws(()=>applyCommandGroup(editor,[...group,{expectVersion:"v2",steps:["copy"]}],()=>true),/버전/);
  await applyCommandGroup(editor,group,()=>true);
  assert.deepEqual(commits,[{expectVersion:"v1",history:"separate",steps:["bold","italic"]}]);
});
