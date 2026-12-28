import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";

const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const html = '<section><h2 style="color:#123456" onclick="void(0)">부서 소식</h2>' +
  '<script type="application/json">{}</script><a href="javascript:void(0)">제한 링크</a>' +
  '<a href="https://example.org/">안내 링크</a>' +
  '<img alt="외부 그림" src="https://example.invalid/office-test.png">' +
  '<img alt="제한 그림" src="data:text/plain;base64,YQ==">' +
  '<img alt="내장 그림" src="data:image/png;base64,'+png+'"></section>';

test("CORE-181~185 HTML 미리보기 및 저장 후 다시 표시", async ({page}) => {
  const requests=[];
  await page.route(/^https?:/,route=>{
    const url=new URL(route.request().url());
    if (url.hostname==="127.0.0.1") return route.continue();
    if (url.hostname==="example.invalid") requests.push(url.pathname);
    return route.abort();
  });
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({
    name:"notice.html",mimeType:"text/html",buffer:Buffer.from(html),
  });
  const heading = page.getByRole("heading",{name:"부서 소식",exact:true});
  await expect(heading).toBeVisible();
  const preview=heading.locator("..");
  await expect(preview.locator("script,[onclick],[onload]")).toHaveCount(0);
  await expect(preview.getByText("제한 링크")).not.toHaveAttribute("href",/.+/);
  await expect(preview.getByRole("link",{name:"안내 링크"})).toHaveAttribute("rel","noopener noreferrer");
  await expect(preview.locator("img")).toHaveCount(1);
  await expect.poll(()=>preview.locator("img").evaluate(img=>img.naturalWidth)).toBe(1);
  await expect(preview).toContainText("외부 그림");
  await expect(preview).toContainText("제한 그림");
  const input=page.locator("textarea").first();
  await input.fill(html+"<p>저장 확인</p>");
  await page.getByRole("button",{name:"저장",exact:true}).click();
  await expect(page.getByText(/저장 완료/).first()).toBeAttached();
  await page.getByRole("button",{name:"미리보기",exact:true}).click();
  await expect(heading).toBeVisible();
  await expect(preview.locator("script,[onclick]")).toHaveCount(0);
  await expect(page.getByText("저장 확인",{exact:true})).toBeVisible();
  expect(requests).toEqual([]);
});

test("CORE-186 외부 그림 관계는 편집기 실행 전에 차단", async ({page})=>{
  const parts=unzipSync(await readFile("fixtures/docx/korean-official-doc.docx"));
  const name="word/_rels/document.xml.rels";
  const link='<Relationship Id="remoteImage" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" TargetMode="External" Target="https://example.invalid/office-test.png"/>';
  parts[name]=strToU8(strFromU8(parts[name]).replace("</Relationships>",link+"</Relationships>"));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1" ? route.continue() : route.abort());
  await page.goto("/");
  await page.locator("input[type=file]").first().setInputFiles({
    name:"external.docx",mimeType:"application/octet-stream",buffer:Buffer.from(zipSync(parts)),
  });
  await expect(page.getByText(/외부 연결이 있습니다/).last()).toBeVisible();
  await expect(page.locator(".hanabok-office-canvas canvas")).toHaveCount(0);
});

test("CORE-181~185 Markdown 서식과 명시적 링크 유지",async ({page})=>{
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1" ? route.continue() : route.abort());
  await page.goto("/");
  const source="# 주간 안내\n\n**모임** [일정](https://example.org/notice)\n\n[제한](javascript:void)\n\n<img src=\"remote.png\">";
  await page.locator("input[type=file]").first().setInputFiles({
    name:"notice.md",mimeType:"text/markdown",buffer:Buffer.from(source),
  });
  const preview=page.getByRole("heading",{name:"주간 안내",exact:true}).locator("..");
  await expect(preview.locator("strong")).toHaveText("모임");
  await expect(preview.getByRole("link")).toHaveAttribute("href","https://example.org/notice");
  await expect(preview.locator("img,script")).toHaveCount(0);
  await expect(preview).toContainText("[제한]");
});
