import { test, expect } from "@playwright/test";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { readFile } from "node:fs/promises";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";

const files = { docx: "korean-official-doc.docx", xlsx: "budget-summary.xlsx", pptx: "worship-slides.pptx" };
const values = ["연구 & 기획 <1>", "문서 검토", "테스트 작성자", "검토자", "2026-12-01T02:00:00Z", "2026-12-28T11:00:00+09:00", "설명 & 요약", "기획, 보고"];

test.beforeEach(async ({page}) => {
  await page.route(/^https?:/, route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
});
async function open(page, file, readonly = false) {
  await page.goto(readonly ? "/?readonly=1" : "/");
  await page.locator("input[type=file]").first().setInputFiles(file);
  await expect(page.locator(".hanabok-office-canvas canvas").first()).toBeAttached();
  await page.getByRole("button", { name: "파일", exact: true }).click();
  await page.getByRole("button", { name: "정보", exact: true }).click();
  const dialog = page.getByRole("dialog", {name: "문서 정보"});
  await expect(dialog.getByLabel("제목", {exact:true})).toBeVisible();
  return dialog;
}
async function download(page, name) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", {name, exact:true}).click();
  return readFile(await (await pending).path());
}
for (const [format, file] of Object.entries(files)) {
  test("CORE-121~130 " + format + " 저장·재열기·선택 삭제", async ({page}, info) => {
    const dialog = await open(page, "fixtures/" + format + "/" + file);
    const field = i => dialog.locator('[data-command-id="core.' + (121 + i) + '"]');
    await field(0).fill("취소");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await page.getByRole("button", {name:"정보", exact:true}).click();
    await expect(field(0)).not.toHaveValue("취소");
    for (const [i, value] of values.entries()) await field(i).fill(value);
    await dialog.getByText("+ 속성 추가").click();
    await dialog.getByLabel("속성 이름").last().fill("부서");
    await dialog.getByLabel("속성 값").last().fill("연구개발");
    if (format === "xlsx") {
      await page.setViewportSize({ width: 480, height: 650 });
      await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      const apply = dialog.getByRole("button", {name:"적용",exact:true});
      await expect(apply).toBeInViewport();
      await expect(apply).toHaveCSS("color", "rgb(255, 255, 255)");
      await field(4).fill("2026-02-30T00:00:00Z");
      await apply.click();
      await expect(dialog.getByRole("alert")).toBeVisible();
      await field(4).fill(values[4]);
      await field(0).focus();
      await page.keyboard.press("Tab");
      await expect(field(1)).toBeFocused();
      await dialog.screenshot({path: "verification/ribbon-snapshots/" + info.project.name + "/properties-narrow.png"});
      await page.setViewportSize({ width: 1440, height: 900 });
      await dialog.screenshot({path: "verification/ribbon-snapshots/" + info.project.name + "/properties.png"});
    }
    await dialog.getByText("적용", {exact:true}).click();
    await page.getByRole("button", {name:"빠른 저장", exact:true}).click();
    await expect(page.getByText("v2", { exact: true }).first()).toBeVisible();
    const bytes = await download(page, "원본 다운로드");
    expect(inspectOoxmlPackage(bytes, format).errors).toEqual([]);
    await open(page, {name:"reopen."+format, mimeType:"application/octet-stream", buffer:bytes});
    for (const [i, value] of values.entries()) await expect(field(i)).toHaveValue(value);
    await expect(dialog.getByLabel("속성 값").last()).toHaveValue("연구개발");
    await field(2).fill("");
    await dialog.getByText("삭제", {exact:true}).last().click();
    await dialog.getByText("적용", {exact:true}).click();
    const copy = await download(page, "편집본 저장");
    const report = inspectOoxmlPackage(copy, format);
    expect(report.errors).toEqual([]);
    expect(report.readPartText("docProps/core.xml")).not.toContain("테스트 작성자");
    expect(report.readPartText("docProps/core.xml")).toContain("검토자");
    expect(report.readPartText("docProps/custom.xml")).not.toContain("연구개발");
  });
}

test("CORE-121~130 읽기 전용 문서 정보", async ({page}, info) => {
  if (info.project.name === "demo") {
    await page.goto("/?readonly=1");
    await page.getByText("2026년 교육부 수련회 계획서 (샘플)").first().click();
    await page.getByRole("button", { name:"파일",exact:true }).click();
    await page.getByRole("button", { name:"정보",exact:true }).click();
  } else await open(page, "fixtures/docx/" + files.docx, true);
  const dialog = page.getByRole("dialog", {name:"문서 정보"});
  await expect(dialog.getByLabel("제목",{exact:true})).toHaveJSProperty("readOnly",true);
  await expect(dialog.getByText("적용",{exact:true})).toHaveCount(0);
});

test("CORE-129 숫자 속성 형식 보존", async ({page}) => {
  const parts = unzipSync(await readFile("fixtures/docx/" + files.docx));
  parts["docProps/custom.xml"] = strToU8(strFromU8(parts["docProps/custom.xml"]).replace("/>",
    '><property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="7" name="회차"><vt:i4>42</vt:i4></property></Properties>'));
  const dialog = await open(page, { name:"typed.docx", mimeType:"application/octet-stream", buffer:Buffer.from(zipSync(parts)) });
  await expect(dialog.getByLabel("속성 값")).toHaveValue("42");
  await expect(dialog.getByLabel("속성 값")).toHaveJSProperty("readOnly", true);
  await dialog.getByLabel("제목", {exact:true}).fill("형식 보존");
  await dialog.getByText("적용", {exact:true}).click();
  const copy = await download(page, "편집본 저장");
  const report = inspectOoxmlPackage(copy, "docx");
  expect(report.errors).toEqual([]);
  expect(report.readPartText("docProps/custom.xml")).toContain("<vt:i4>42</vt:i4>");
});
