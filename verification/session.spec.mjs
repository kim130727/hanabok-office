import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Serve the same adapter sources against real browser storage without an external identity provider.
test("CORE-175~177 조직·계정·권한별 초안과 캐시 분리", async ({page}) => {
  const modules = new Map();
  for (const name of ["session","hostHttpAdapter","localWorkspaceMeta","recovery","saveIntegrity"]) {
    const source = await readFile("src/adapters/office/"+name+".ts","utf8");
    modules.set(name,ts.transpileModule(source,{compilerOptions:{
      target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.ESNext,
    }}).outputText);
  }
  await page.route("**/session-test/*", route => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    if (name === "index") return route.fulfill({contentType:"text/html", body:"<!doctype html><title>Office session</title>"});
    if (!modules.has(name)) return route.abort();
    return route.fulfill({contentType:"text/javascript",body:modules.get(name)});
  });
  await page.goto("/session-test/index");
  const result = await page.evaluate(async () => {
    const {createOfficeSession} = await import("./session");
    const {createHostOfficeAdapter} = await import("./hostHttpAdapter");
    const {createWorkspaceMeta} = await import("./localWorkspaceMeta");
    const {stageDraft,listDrafts} = await import("./recovery");
    const profile = {userId:7,organizationId:2,permissionVersion:1};
    function connect(values) {
      const session = createOfficeSession({...profile,...values});
      const api = createHostOfficeAdapter({session});
      return {session, scope:api.recoveryScope, meta:createWorkspaceMeta(api.recoveryScope)};
    }
    const account = connect({});
    account.meta.saveFolders(["테스트 부서"]);
    account.meta.saveDocFolderMap({"42":"테스트 부서"});
    account.meta.saveTrashMap({"42":{docId:42,trashedAt:"2026-12-28"}});
    await account.meta.saveRevisionSnapshot({docId:42,version:1,content:"저장본"});
    await stageDraft(account.scope,"draft",{id:42,version:1,title:"테스트",doc_type:"DOCX",remote_etag:"1"},
      "original",new Uint8Array([1,2,3]),1);
    account.session.end();
    const hidden = [];
    for (const values of [{userId:8},{organizationId:3},{permissionVersion:2}]) {
      const {scope,meta} = connect(values);
      hidden.push([meta.loadFolders().includes("테스트 부서"),!!meta.loadDocFolderMap()["42"],
        !!meta.loadTrashMap()["42"],(await listDrafts(scope)).length,(await meta.listRevisionSnapshots(42)).length]);
      await meta.saveRevisionSnapshot({docId:42,version:1,content:"다른 계정"});
      await meta.deleteRevisionSnapshots(42);
    }
    const back = connect({});
    return {hidden, state:account.session.getState(), drafts:(await listDrafts(back.scope)).length,
      records:(await back.meta.listRevisionSnapshots(42)).map(row=>row.content)};
  });
  expect(result).toEqual({hidden:Array(3).fill([false,false,false,0,0]),state:"logout",drafts:1,records:["저장본"]});
});
