import {test,expect} from "@playwright/test";

test("CORE-191~200 폴더·다중 선택·휴지통과 태그",async({page},info)=>{
  test.setTimeout(100000);
  const desktop=info.project.name==="desktop";
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/");
  const names=desktop?["교재","계획"]:["2026년 교육부 수련회 계획서 (샘플)","2026년 상반기 부서 예산 집행표 (샘플)"];
  if (desktop) await page.locator('input[type=file]').first().setInputFiles(names.map(name=>({
    name:name+".txt",mimeType:"text/plain",buffer:Buffer.from("본문"),
  })));
  const panel=page.getByRole("region",{name:"파일함",exact:true});
  const button=name=>panel.getByRole("button",{name,exact:true});
  const folder=panel.getByLabel("폴더 보기");
  const dialog=page.getByRole("dialog");
  const ok=async()=>{await dialog.getByRole("button",{name:"확인",exact:true}).click();await expect(dialog).toHaveCount(0);};
  const select=i=>panel.getByRole("checkbox",{name:names[i]+" 선택",exact:true});
  const both=async()=>{await select(0).check();await select(1).check();};
  for(const name of ["사역","행사"]){
    await button("새 폴더").click();
    await expect(dialog.getByLabel("폴더 이름")).toBeFocused();
    await dialog.getByLabel("폴더 이름").fill(name);
    await page.keyboard.press("Tab");
    await expect(dialog.getByLabel("상위 폴더")).toBeFocused();
    await ok();
  }
  await folder.selectOption({label:"사역"});
  await button("이름·위치 변경").click();
  await dialog.getByLabel("상위 폴더").selectOption({label:"사역 / 행사"});
  await dialog.getByRole("button",{name:"확인"}).click();
  await expect(dialog.getByRole("alert")).toContainText("하위 폴더");
  await page.keyboard.press("Escape");
  await button("이름·위치 변경").click();
  await dialog.getByLabel("폴더 이름").fill("기획");
  await ok();
  await folder.selectOption("");
  await both();
  await button("폴더 이동").click();
  await dialog.getByLabel("대상 폴더").selectOption({label:"기획 / 행사"});
  await ok();
  await folder.selectOption({label:"기획 / 행사"});
  await select(0).check();
  await button("태그 편집").click();
  await dialog.getByLabel(/태그/).fill("여름, 교육, 여름");
  await ok();
  await expect(panel.getByText("#여름",{exact:true})).toHaveCount(1);
  await both();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/library";
  await panel.screenshot({path:prefix+".png"});
  await page.setViewportSize({width:480,height:720});
  await expect.poll(()=>panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await panel.screenshot({path:prefix+"-narrow.png"});
  await button("휴지통 이동").click();
  await ok();
  const trash=panel.getByRole("button",{name:/^휴지통 \(/});
  await expect(trash).toContainText("(2)");
  await trash.click();
  await both();
  await button("선택 복원").click();
  await ok();
  await expect(trash).toContainText("(0)");
  await panel.getByRole("button",{name:/^전체 문서/}).click();
  await folder.selectOption({label:"기획 / 행사"});
  await expect(panel.getByText("#교육",{exact:true})).toBeVisible();
  await button("폴더 삭제").click();
  await dialog.getByRole("button",{name:"취소"}).click();
  await expect(select(0)).toBeVisible();
  await button("폴더 삭제").click();
  await dialog.getByRole("button",{name:"삭제 확인"}).click();
  await folder.selectOption("");
  await expect(panel.getByLabel(names[0]+" 폴더 지정")).toHaveValue("");
  await button("최근 문서").click();
  await select(0).check();
  await button("최근 목록에서 제거").click();
  await ok();
  await expect(select(0)).toHaveCount(0);
  await panel.getByRole("button",{name:/^전체 문서/}).click();
  if (!desktop) {
    await page.reload();
    await expect(panel.getByText("#교육",{exact:true})).toBeVisible();
  }
  await select(0).check();
  await button("휴지통 이동").click();
  await ok();
  await expect(trash).toContainText("(1)");
  await trash.click();
  await button("영구 삭제").click();
  await page.keyboard.press("Escape");
  await expect(select(0)).toBeVisible();
  await button("영구 삭제").click();
  await dialog.getByRole("button",{name:"삭제 확인"}).click();
  await expect(trash).toContainText("(0)");
  await button("변경 기록").click();
  await expect(dialog.getByText("영구 삭제",{exact:true})).toBeVisible();
});

test("CORE-199 문서 저장·닫기·재열기 후 최근 목록 복귀",async({page},info)=>{
  await page.route(/^https?:/, route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  await page.goto("/");
  await page.locator('input[type=file]').first().setInputFiles({
    name:"회의기록.md",mimeType:"text/markdown",buffer:Buffer.from("첫 기록")
  });
  const button=name=>page.getByRole("button",{name,exact:true});
  const input=page.locator("textarea").first();
  await input.fill("저장한 회의 내용");
  await button("저장").click();
  await expect(page.getByText(/저장 완료/).first()).toBeAttached();
  await button("편집기 닫기").click();
  await button("최근 문서").click();
  const selected=page.getByRole("checkbox",{name:"회의기록 선택",exact:true});
  await selected.check();
  await button("최근 목록에서 제거").click();
  await button("확인").click();
  await expect(selected).toHaveCount(0);
  await page.getByRole("button",{name:/^전체 문서/}).click();
  await button("회의기록").click();
  await expect(input).toHaveValue("저장한 회의 내용");
  await button("편집기 닫기").click();
  await button("최근 문서").click();
  await expect(selected).toBeVisible();
  if (info.project.name==="desktop") {
    await page.setViewportSize({width:480,height:540});
    const root=page.locator(".hanabok-office-root").first();
    await root.evaluate(el=>el.scrollTop=0);
    await expect(page.getByText("오프라인 로컬 문서 편집기")).toBeInViewport();
    await selected.scrollIntoViewIfNeeded();
    await expect(selected).toBeInViewport();
  }
});
