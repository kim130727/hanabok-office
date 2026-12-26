# Office Oracle 기준 검증 가이드 (`CORE-094`)

이 디렉터리는 [하나복오피스_1000기능_호환성_명세_v2.0.md](../../docs/하나복오피스_1000기능_호환성_명세_v2.0.md) 4.3절에 따라 **정식 Windows Microsoft Office**에서 기준 문서를 대조 검증(`unit-tested` → `compatibility-verified`)하기 위한 절차와 결과 기록 형식을 정의한다.

> **주의**: 하나복오피스 실행 자체는 Microsoft Office에 의존하지 않는다. 본 절차는 승인된 로컬 Windows 검증 환경에서만 수동·자동 검증 증거를 수집하기 위해 사용한다.

## Windows에서 다시 검사하기

`npm run verify:oracle`은 Office 없이 OOXML 구조와 저장된 수식·값을 확인한다. 신뢰하는 저장소 샘플만 있는 Windows 테스트 환경에서는 Word, Excel, PowerPoint를 설치한 뒤 `npm run verify:office`를 실행한다. 설치 정보는 Click-to-Run 레지스트리에서 읽는다.

1. 원본 3개에 대한 구조 검사를 통과하면 하나복 XLSX 어댑터로 예산표에 `OfficeBudget` 이름을 추가한다. 저장한 `node_modules/.cache/office-budget.xlsx`의 구조와 계산 캐시를 다시 검사한다.
2. Word와 PowerPoint는 원본, Excel은 편집본을 읽기 전용으로 연다. Word 페이지·표 수, Excel 이름 범위·강제 재계산 5개 셀·인쇄 설정, PowerPoint 슬라이드 수·비율을 확인한다.
3. [최근 실행 결과](../../reports/office-capture.json)에 제품·빌드·채널과 검사 파일 해시, 측정값을 기록한다. 명령이 실패하면 종료 코드와 기록 시각을 확인한다. 사전 검사에서 중단되면 이전 기록이 남는다.

복구 대화상자, 글꼴 대체, 실제 인쇄 미리보기는 별도로 확인한다. 이 명령은 기준 빌드나 계약의 검증 상태를 변경하지 않는다.

## 1. 기준 검증 대상 파일 (`fixtures/`)

1. `fixtures/docx/korean-official-doc.docx` — Word (김정철서체, `Heading1`, 가운데/양쪽 맞춤, 글머리 기호, 셀 병합 표, 쪽 나누기)
2. `fixtures/xlsx/budget-summary.xlsx` — Excel (첫 행 틀 고정, `autoFilter`, `#,##0` 서식, `SUM`/`AVERAGE`/`IF` 수식, 가로 1폭 맞춤)
3. `fixtures/pptx/worship-slides.pptx` — PowerPoint (16:9 비율, 김정철서체, 둥근 사각형, 표, 발표자 노트)

## 2. 검증 항목 체크리스트

- [ ] **복구 경고 없음 (`CORE-094`)**: Word / Excel / PowerPoint에서 열었을 때 "파일 내용에 문제가 있습니다 / 복구하시겠습니까?" 경고가 나타나지 않음
- [ ] **한글 글꼴·줄바꿈 (`DOCX-011`, `PPTX-091`)**: 김정철고딕 설치 환경에서 네모칸(`□□□`)이나 비정상 줄바꿈 없음
- [ ] **수식 재계산 일치 (`CORE-095`)**: Excel에서 `Ctrl+Alt+F9` 강제 재계산 후 `B5=6,500,000`, `C5=5,850,000`, `D2=정상`, `D4=초과` 일치
- [ ] **인쇄 미리보기 (`CORE-097`)**: Excel 가로 1페이지 폭 맞춤, Word 2페이지 분할, PowerPoint 2슬라이드 출력 정상

## 3. 검증 통과 후 계약 승격 절차

검증을 완료한 계약 파일(`specs/**/*.json`)의 `evidence.referenceOfficeBuild`에 실제 검증한 Microsoft 365 빌드 번호(예: `"Microsoft 365 2411 (Build 18227.20162)"`)를 기록하고, `status: "compatibility-verified"`, `axes.verified: true`로 갱신한 뒤 아래 명령으로 검증한다.

```powershell
npm run verify:contracts
npm run verify:report
```
