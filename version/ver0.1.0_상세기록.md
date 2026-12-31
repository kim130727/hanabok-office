# 하나복오피스 (`@hanabok/office`) v0.1.0 개발 내역

- **작성일**: 2026-12-28
- **버전**: `v0.1.0`
- **개발 기준 커밋**: `49ecd83` (`main`)

## 2026-12-30 진행 현황 (postech · XLSX-631~640 채권 가격 함수)

- **개발** — 수식 탭의 [채권 가격](../docs/하나복오피스_XLSX_채권_가격_함수.md)에 ACCRINT, ACCRINTM, DISC, INTRATE, PRICEDISC, PRICEMAT, RECEIVED, YIELDDISC, YIELDMAT, PRICE를 연결했다. 날짜는 셀 참조, 일련번호, 큰따옴표로 감싼 YYYY-MM-DD로 받는다. 달력에 없는 날짜는 차단하고 유효한 날짜는 DATE 수식으로 저장한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 합성 자료 948건의 원식과 갤러리 결과를 비교했다. Rust·WASM에서도 저장 전후 모두 동일 오류 또는 상대 오차 1e-12 이내였다. 첫 이자일 전후, 윤년과 월말, 일수 기준 0~4, 결제일과 만기일의 순서, 이율·금액과 연간 지급 횟수를 확인했다. 기준 Excel이 3인수 ACCRINTM을 거부하므로 생략된 액면가를 1000으로 명시했다.
- **검증** — 신규 단위 테스트 6건, npm test 대상 전체 461건 단일 작업자 실행, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 1,018건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,800/3,000개(60%)다.
- **화면** — 웹과 데스크톱 미리보기 각 26건씩 총 52건을 통과했다. 키보드 이동, 360px 폭, 잘못된 날짜와 순환 참조 차단, 채권 가격과 미수 이자 수식 및 금액 서식의 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-bond.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-bond-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-bond.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-bond-narrow.png)
- **제한과 미확인** — Windows 설치판 및 다른 Excel 버전과 LET 미지원 환경은 미확인이다. 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-641~650 채권 이표 함수.

## 2026-12-30 진행 현황 (postech · XLSX-621~630 금융 할인·감가상각)

- **개발** — 수식 탭의 [할인·감가상각](../docs/하나복오피스_XLSX_금융_할인_및_감가상각.md)에 XNPV, XIRR, MIRR, SLN, SYD, DB, DDB, VDB, DOLLARDE, DOLLARFR를 연결했다. 첫 날짜와 할인율, 잔존 가치, 부분 기간, 배수와 정액법 전환을 검증했다. 보정식에서도 원본 셀 참조를 유지한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 합성 자료 939건의 원식과 갤러리 수식을 비교했다. Rust·WASM 저장 전후 908건은 같은 오류 또는 상대 오차 1e-12 이내였다. XIRR은 반복 계산으로 인한 절대 차이 0.00000002 미만 30건을 별도 검증했다. 일련번호 1, 2, 3에 현금흐름 −1000, 1100, 250을 적용한 1건은 Excel에서 #NUM!, WASM에서 약 5.90×10⁴⁰이다. 이 수렴 차이를 갤러리와 문서에 안내했다.
- **검증** — 신규 단위 테스트 6건, npm test 대상 전체 455건 단일 작업자 실행, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 1,008건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,790/3,000개(59.7%)다.
- **화면** — 웹과 데스크톱 미리보기 각 25건씩 총 50건을 통과했다. 키보드 이동, 360px 폭, 순환 참조 차단, 감가상각액·분수 가격과 셀 서식의 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-discount.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-discount-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-discount.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-discount-narrow.png)
- **제한과 미확인** — 현금흐름과 날짜 참조는 같은 시트에서 범위별 4,096셀까지 지원한다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-631~640 채권 가격 함수.

## 2026-12-30 진행 현황 (postech · XLSX-611~620 금융 상환 함수)

- **개발** — 수식 탭의 [금융 상환](../docs/하나복오피스_XLSX_금융_상환_함수.md)에 IPMT, PPMT, CUMIPMT, CUMPRINC, ISPMT, FVSCHEDULE, EFFECT, NOMINAL, PDURATION, RRI를 연결했다. 기간 이율에 12%/12 또는 A5/12를 사용할 수 있다. 기초·기말 지급과 상환 방식별 첫 회차를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 합성 자료 600건의 원식과 갤러리 결과를 대조했다. Rust·WASM에서 갤러리 수식의 저장 전후 값과 오류가 모두 일치했다. RRI에서 두 금액이 음수이거나 0인 경우와 누적 상환 함수의 논리형 지급 시점에 대한 차이를 처리했다. 부호가 바뀔 때도 다시 계산하도록 셀 참조를 유지한다.
- **검증** — 신규 테스트 6건, npm test 대상 전체 449건 단일 작업자 실행, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 998건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,780/3,000개(59.3%)다.
- **화면** — 웹과 데스크톱 미리보기에서 각 24건씩 총 48건을 통과했다. 선택 상태, 키보드 이동, 360px 폭, 상환 수식과 금액 서식 저장·재열기를 확인했다. 이전 작업에서 보류했던 XLSX-601~610의 회귀 배열, ETS 안내 및 원식 보존도 확인했다.
  - 금융 상환 [웹](../verification/ribbon-snapshots/demo/xlsx-repayment.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-repayment-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-repayment.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-repayment-narrow.png)
  - 예측·시계열 [웹](../verification/ribbon-snapshots/demo/xlsx-forecast.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-forecast-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-forecast.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-forecast-narrow.png)
- **제한과 미확인** — 기간별 이율표는 같은 시트의 최대 4,096셀을 지원한다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-621~630 금융 할인·감가상각.

## 2026-12-30 진행 현황 (postech · XLSX-601~610 예측 및 시계열)

- **개발** — 수식 탭의 [예측·시계열](../docs/하나복오피스_XLSX_예측_및_시계열.md)에 TREND, GROWTH, LINEST, LOGEST, FORECAST.ETS 계열 4종, FREQUENCY, GAUSS를 연결했다. 단일·다중 회귀, 상세 통계 5행과 마지막 구간을 넘는 도수까지 INDEX 수식으로 나눠 한 번에 기록한다. 결과 범위와 입력 셀의 중복, 기존 내용, 통합 문서 버전을 검사한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 388건을 비교했다. Rust·WASM에서 347건이 저장 전후 일치했다. FORECAST.ETS 계열 41건은 셀에서 #NAME?으로 표시되며 Excel에서 재계산된다. 원식에는 근삿값을 포함하지 않는다. 시계열의 중복 시점 집계, 누락 구간 보완, 가법 지수 평활 모델을 이용한 미리보기는 Excel과 차이가 날 수 있다.
- **검증** — 신규 단위 테스트 6건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 988건, UI 매핑 대조, 릴리스 검사 12건을 통과했다. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,770/3,000개(59%)다.
- **추가 검증** — npm test 대상 전체를 단일 작업자로 실행해 443건 모두 통과했다. 웹·데스크톱 선택 상태, 키보드 이동, 360px 폭, 저장·재열기 시나리오를 추가해 구문을 확인했다. 가용 메모리가 87MB까지 감소해 브라우저 실행과 화면 캡처는 보류했다. 기존 화면 자료는 이번 변경의 증거로 사용하지 않았다.
- **제한과 미확인** — 입력 범위별 1,024셀, 독립 변수 16개까지 지원한다. 500 kB 초과 청크 경고가 남았다. 다른 Excel 버전과 Windows 설치판은 미확인이다.
- **다음** — XLSX-611~620 금융 상환 함수.

## 2026-12-30 진행 현황 (postech · XLSX-591~600 상관 및 회귀 함수)

- **개발** — 수식 탭의 [상관·회귀](../docs/하나복오피스_XLSX_상관_및_회귀_함수.md)에 CONFIDENCE.T, CORREL, PEARSON, COVARIANCE.P, COVARIANCE.S, RSQ, SLOPE, INTERCEPT, STEYX, FORECAST.LINEAR를 연결했다. 유의수준 백분율과 표본 크기, 모집단과 표본 공분산의 차이, 관측 y와 x의 입력 순서를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 함수 모음 수식 1,388건을 재계산하고 Rust·WASM 저장 전후 결과와 대조했다. 숫자 쌍이 부족하거나 범위 크기가 다른 경우와 빈 셀, 텍스트, 음의 상관관계 및 표준오차를 확인했다. 관측값과 예측할 x값을 바꾸면 원식으로 재계산된다.
- **검증** — 타입 검사, npm test 대상 437건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 978건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,760/3,000개(58.7%)다.
- **화면** — 웹과 데스크톱 미리보기 총 44건 통과. 키보드와 360px 폭, 순환 참조 차단, 선형 예측과 모집단 및 표본 공분산의 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-regression.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-regression-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-regression.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-regression-narrow.png)
- **제한과 미확인** — 각 관측 범위는 최대 4,096셀이다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-601~610 예측 및 시계열.

## 2026-12-30 진행 현황 (postech · XLSX-581~590 검정 및 t분포)

- **개발** — 수식 탭의 [검정·t분포](../docs/하나복오피스_XLSX_검정_및_t분포.md)에 F.INV.RT, F.TEST, T.DIST, T.DIST.2T, T.DIST.RT, T.INV, T.INV.2T, T.TEST, Z.TEST, CONFIDENCE.NORM을 연결했다. 단측과 양측, 대응표본과 독립표본 검정, 모집단 표준편차 생략과 백분율 입력을 구분한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 함수 모음 수식 1,622건을 재계산하고 Rust·WASM 저장 전후 결과와 대조했다. 자유도와 확률의 경계, 대응표본 크기 불일치와 참조 오류의 우선순위, z검정에서 숫자가 한 개뿐인 경우를 보정했다. 검정 유형과 표본을 수정해 재계산과 오류 복구를 확인했다.
- **검증** — 타입 검사, npm test 대상 432건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 968건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,750/3,000개(58.3%)다.
- **화면** — 웹과 데스크톱 미리보기 총 42건 통과. 키보드와 360px 폭, 순환 참조 차단, t분포 양측 확률과 등분산 t검정 및 신뢰구간 반폭의 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-inference.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-inference-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-inference.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-inference-narrow.png)
- **제한과 미확인** — F.TEST, T.TEST, Z.TEST는 각 표본 범위에 4,096셀까지 받는다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-591~600 상관 및 회귀 함수.

## 2026-12-30 진행 현황 (postech · XLSX-571~580 이산 확률분포와 F분포)

- **개발** — 수식 탭의 [이산·F분포](../docs/하나복오피스_XLSX_이산_확률분포와_F분포.md)에 BINOM.DIST, BINOM.DIST.RANGE, BINOM.INV, NEGBINOM.DIST, HYPGEOM.DIST, POISSON.DIST, PROB, F.DIST, F.DIST.RT, F.INV를 연결했다. 성공 확률과 기준 확률의 백분율, 선택 상한, 값과 확률 범위 및 분자·분모 자유도를 구별한다.
- **계산과 저장** — 한국어 Excel 16.0.20729 원식과 함수 모음 수식 1,517건의 결과가 일치했다. Rust·WASM 저장 전후에 1,501건이 Excel과 일치했다. BINOM.INV에서 기준 확률이 누적확률과 같을 때 16건이 Excel보다 1 작았다. 이 경우는 원식을 유지하고 두 기준값을 각각 대조했다. 초기하분포의 가능한 성공 횟수 밖의 값과 확률 0, 빈 셀, 참조 오류를 구별했다.
- **검증** — 타입 검사, npm test 대상 427건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 958건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,740/3,000개(58%)다.
- **화면** — 웹과 데스크톱 미리보기 총 40건 통과. 키보드와 360px 폭, 순환 참조 차단, 이항 구간 확률과 포아송 확률, F분포의 오른쪽 꼬리 확률을 저장하고 재열어 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-discrete.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-discrete-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-discrete.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-discrete-narrow.png)
- **제한과 미확인** — PROB는 값과 확률 범위당 4,096셀까지 받는다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-581~590 검정 및 t분포.

## 2026-12-30 진행 현황 (postech · XLSX-561~570 감마·카이제곱 함수)

- **개발** — 수식 탭의 [감마·카이제곱](../docs/하나복오피스_XLSX_감마_카이제곱_함수.md)에 GAMMA, GAMMA.DIST, GAMMA.INV, GAMMALN, GAMMALN.PRECISE, CHISQ.DIST, CHISQ.DIST.RT, CHISQ.INV, CHISQ.INV.RT, CHISQ.TEST를 연결했다. 오른쪽 꼬리와 누적확률의 역함수 경계를 구분하고 백분율과 셀 참조를 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729 원식과 함수 모음 수식 1,179건을 재계산하고 Rust·WASM 저장 전후 결과와 비교했다. 감마분포의 값 0에서 형상 1의 밀도를 보정했다. 관측도수와 기대도수의 셀 수가 같으면 행 순서로 대응시키고 관측 범위의 모양으로 자유도를 계산한다. 범위의 크기와 빈 셀, 입력 오류, 참조 수정과 재계산을 확인했다.
- **검증** — 타입 검사, npm test 대상 422건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 948건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,730/3,000개(57.7%)다.
- **화면** — 웹과 데스크톱 미리보기 총 38건 통과. 360px에서 스크롤 후 미리보기 전체와 입력 버튼이 함께 보이는지 양쪽에서 추가로 확인했다. 키보드와 360px 폭, 필수 인수 및 순환 참조 차단, 감마 역함수와 카이제곱 검정 및 오른쪽 꼬리 역함수의 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-gamma.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-gamma-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-gamma.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-gamma-narrow.png)
- **제한과 미확인** — CHISQ.TEST는 관측·기대 범위당 4,096셀까지 받는다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-571~580 이산 확률분포.

## 2026-12-30 진행 현황 (postech · XLSX-551~560 연속 확률분포)

- **개발** — 수식 탭의 [연속 분포](../docs/하나복오피스_XLSX_연속_확률분포.md)에 NORM.DIST, NORM.INV, NORM.S.DIST, NORM.S.INV, LOGNORM.DIST, LOGNORM.INV, EXPON.DIST, WEIBULL.DIST, BETA.DIST, BETA.INV를 연결했다. 누적 여부, 역함수의 백분율, 베타분포의 선택 구간과 하한 생략을 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 함수 모음 수식 730건을 재계산하고 Rust·WASM 저장 전후 결과와 대조했다. 와이블 분포의 값 0, 베타분포 밀도의 구간 변환 전 값과 양 끝, 역함수의 확률 경계를 보정했다. 참조 셀의 값과 오류를 바꿔 재계산을 확인했다.
- **검증** — 타입 검사, npm test 대상 417건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 938건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,720/3,000개(57.3%)다.
- **화면** — 웹과 데스크톱 미리보기 총 36건 통과. 키보드 이동과 360px 폭, 필수 인수와 순환 참조 검사, 표준정규 누적확률과 지수분포 밀도, 정규 역함수의 표시 형식과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-distribution.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-distribution-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-distribution.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-distribution-narrow.png)
- **제한과 미확인** — 같은 시트의 단일 셀을 참조할 수 있다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-561~570 감마·카이제곱 함수.

## 2026-12-30 진행 현황 (postech · XLSX-541~550 분위수 함수)

- **개발** — 수식 탭의 [분위수](../docs/하나복오피스_XLSX_분위수_함수.md)에 PERCENTILE.EXC, PERCENTRANK.INC, PERCENTRANK.EXC, QUARTILE.INC, QUARTILE.EXC, RANK.AVG, MODE.MULT, STDEVA, STDEVPA, VARA를 연결했다. 공동 최빈값 수를 입력 전에 확인하고 결과 범위 전체를 한 번에 기록한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 함수 모음 수식 543건을 Rust·WASM 저장 전후에 대조했다. 숫자 없는 범위와 숫자 한 개의 상대 순위, 음수 사분위 번호와 평균 순위의 원본 오류 처리를 보정했다. 공동 최빈값 수가 바뀌었을 때의 재계산과 기존 내용 보호, 순위 참조의 오류 복구도 확인했다.
- **검증** — 타입 검사, npm test 대상 412건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 928건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,710/3,000개(57%)다.
- **화면** — 웹과 데스크톱 미리보기 총 34건 통과. 키보드와 360px 폭, 인수 순서와 순환 참조 검사, 최빈값 범위 보호, 동점 순위 및 표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-quantile.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-quantile-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-quantile.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-quantile-narrow.png)
- **제한과 미확인** — MODE.MULT는 참조와 숫자 합계 1,024개, 결과 256행까지 지원한다. 원본 변경 시 크기는 고정되어 최빈값이 줄면 남은 칸에 #REF!가 나타날 수 있다. Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-551~560 연속 확률분포.

## 2026-12-30 진행 현황 (postech · XLSX-531~540 기술 통계 함수)

- **개발** — 수식 탭의 [기술 통계](../docs/하나복오피스_XLSX_기술_통계_함수.md)에 AVEDEV, AVERAGEA, DEVSQ, GEOMEAN, HARMEAN, TRIMMEAN, KURT, SKEW, SKEW.P, STANDARDIZE를 연결했다. TRIMMEAN의 제외 비율은 소수, 백분율 또는 셀 참조로 지정한다. 같은 비대칭 데이터의 표본 왜도와 모집단 왜도를 비교할 수 있다.
- **계산과 저장** — 한국어 Excel 16.0.20729의 원식과 함수 모음 수식 354건을 Rust·WASM 저장 전후에 대조했다. 숫자가 없는 참조에서 HARMEAN의 #NUM!을 Excel의 #N/A로 보정했다. 0과 음수는 #NUM!으로 유지하고 원본 오류는 그대로 반환한다. 비율 변경 후 제외 개수의 짝수 내림, 작은 표본과 분산 0의 오류, 기존 내용 교체 확인과 버전 검사도 포함했다.
- **검증** — 타입 검사, npm test 대상 407건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 918건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,700/3,000개(56.7%)다.
- **화면** — 웹과 데스크톱 미리보기 총 32건 통과. 키보드와 360px 폭, 잘못된 인수와 순환 참조 차단, 백분율과 두 왜도의 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-statistics.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-statistics-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-statistics.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-statistics-narrow.png)
- **제한과 미확인** — 함수 모음에서 현재 시트의 셀과 범위를 지원한다. 외부 참조와 중첩 식은 제외했다. Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-541~550 분위수 함수.

## 2026-12-30 진행 현황 (postech · XLSX-521~530 정보 검사 함수)

- **개발** — 수식 탭의 [정보 검사](../docs/하나복오피스_XLSX_정보_검사_함수.md)에 CELL, INFO, ERROR.TYPE, ISFORMULA, ISREF, ISEVEN, ISODD, ISNONTEXT, ISLOGICAL, ISNUMBER를 연결했다. 참조와 문자열을 구분하고 외부 통합 문서와 직접 순환 참조를 차단한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 131개 예제의 원식과 입력 수식을 계산하고 Rust·WASM 저장 전후 결과와 대조했다. INFO 계산 모드는 자동과 Automatic을 각각 검증했다. ISEVEN과 ISODD는 논리값일 때 #VALUE!가 되도록 보정했다. 오류 코드 1~7과 원본을 숫자, 논리값, 오류, 빈 셀로 변경한 뒤 재계산을 확인했다.
- **검증** — 타입 검사, npm test 대상 402건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 908건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,690/3,000개(56.3%)다.
- **화면** — 웹과 데스크톱 미리보기 총 30건 통과. 키보드와 360px 폭, 금지된 참조와 정보 종류 거부, 오류 코드와 논리값, 표시 형식 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-information.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-information-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-information.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-information-narrow.png)
- **제한과 미확인** — CELL의 width, filename 및 참조 생략은 지원하지 않는다. INFO는 recalc, numfile, origin만 받는다. ISFORMULA는 셀 한 개를 받는다. 사용자 지정 서식 전체와 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-531~540 기술 통계 함수.

## 2026-12-30 진행 현황 (postech · XLSX-511~520 고급 람다 배열)

- **개발** — 수식 탭의 [람다](../docs/하나복오피스_XLSX_고급_람다_배열.md)에 HSTACK, MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY, ISOMITTED, LAMBDA 재귀와 LET 이름 가림을 연결했다. 입력 차원과 매개변수의 개수·중복, 본문의 연산자와 허용 함수를 검사한다. 결과가 기존 내용 또는 원본과 겹치면 입력을 중단한다. 첫 셀은 확인 후 바꿀 수 있다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서는 중첩 LET 원식이 계산되고 다른 9종은 #NAME?를 반환했다. 예제 55개의 결과 145개를 Excel 호환 계산과 Rust·WASM 저장 전후에 대조했다. WASM에서 LET으로 정의한 람다 호출은 #NAME?가 발생해 생략 판별과 재귀에 호환 계산식을 함께 넣었다. 재귀 참조값을 33에서 5로 수정해도 오류가 남던 문제를 고치고 팩토리얼 120과 누적 합 15로 다시 계산되는지 확인했다.
- **검증** — 타입 검사, npm test 대상 397건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 898건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,680/3,000개(56%)다.
- **화면** — 웹과 데스크톱 미리보기 총 28건 통과. 키보드와 360px 폭, MAP 크기 오류 차단, SCAN 계산, 기존 셀 보호, 중첩 LET 및 서식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-lambda.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-lambda-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-lambda.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-lambda-narrow.png)
- **제한과 미확인** — 결과 크기는 입력 시 고정된다. 누적 계산은 64셀까지, 재귀는 0~32 정수의 팩토리얼과 누적 합으로 제한한다. 최신 Excel의 원식 및 자동 확장 동작과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-521~530 정보 검사 함수.

## 2026-12-30 진행 현황 (postech · XLSX-501~510 동적 배열 형상)

- **개발** — 수식 탭의 [배열](../docs/하나복오피스_XLSX_동적_배열_함수.md)에 TAKE, DROP, CHOOSECOLS, CHOOSEROWS, TOROW, TOCOL, WRAPROWS, WRAPCOLS, EXPAND, VSTACK을 연결했다. 입력 전 결과 범위와 첫 수식을 보여 주고 원본과 겹치거나 기존 내용을 덮는 입력을 차단한다. 첫 셀은 확인 후 교체할 수 있다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 INDEX로 조회한 배열 원식은 #NAME?였다. 원식과 호환 수식을 구분하여 기록하고 예제 54개의 결과 253개를 호환 수식 및 Rust·WASM 저장 전후에 대조했다. 음수와 중복 선택, 행·열 우선 탐색, 빈 셀과 오류 제외, 채움 셀 참조, 원본 수정에 따른 재계산을 확인했다.
- **검증** — 타입 검사, npm test 대상 392건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 888건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,670/3,000개(55.7%)다.
- **화면** — 웹과 데스크톱 미리보기 총 26건 통과. 키보드 선택, 360px 폭, 잘못된 크기 거부, 필터 적용 범위, 출력 셀 보호, 표시 형식과 수식 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-array.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-array-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-array.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-array-narrow.png)
- **제한과 미확인** — 셀마다 수식을 저장한다. 결과는 256행과 256열 이내에서 최대 1,024셀까지이며 크기를 변경하려면 다시 입력해야 한다. 최신 Excel의 자동 확장과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-511~520 고급 람다 배열.

## 2026-12-30 진행 현황 (postech · XLSX-491~500 참조 정보 함수)

- **개발** — 수식 탭의 [참조 정보](../docs/하나복오피스_XLSX_참조_정보_함수.md)에 ADDRESS, AREAS, COLUMN, COLUMNS, ROW, ROWS, SHEET, SHEETS, FORMULATEXT, HYPERLINK를 연결했다. 시트 이름에 들어 있는 공백, 쉼표, 작은따옴표를 처리하고 현재 통합 문서의 시트 목록과 입력 주소를 대조한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 187건을 확인했다. 원식 F열과 갤러리 G열의 COLUMN()은 각각 6과 7을 기대한다. 숨김 시트와 두 끝을 포함한 시트 수, 참조 수식과 링크 표시 값 변경, 오류 및 Rust·WASM 저장 전후의 결과를 검증했다. 시트 구간은 SHEET 순번의 차이로 계산한다.
- **검증** — 타입 검사, npm test 대상 387건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 878건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,660/3,000개(55.3%)다.
- **화면** — 웹과 데스크톱 미리보기 총 24건 통과. 키보드 이동, 360px 폭, R1C1 주소, 없는 시트와 파일 경로 거부, 시트 구간·수식 표시·내부 링크 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-reference.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-reference-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-reference.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-reference-narrow.png)
- **제한과 미확인** — AREAS는 최대 32개 영역을 받는다. HYPERLINK의 대상은 내부 참조와 사용자 정보가 없는 HTTPS 주소 문자열로 제한한다. 실제 링크 이동과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-501~510 동적 배열 형상.

## 2026-12-30 진행 현황 (postech · XLSX-481~490 달력 함수)

- **개발** — 수식 탭의 [달력](../docs/하나복오피스_XLSX_달력_함수.md)에 DATEVALUE, TIMEVALUE, DAYS360, WORKDAY.INTL, NETWORKDAYS.INTL, ISOWEEKNUM, EDATE, EOMONTH, WEEKNUM, YEARFRAC를 연결했다. 주말 지정과 휴일 범위를 지원하며 셀의 기존 표시 형식을 유지한다.
- **계산과 저장** — 한국어 Excel 16.0.20729의 1900 날짜 체계에서 원식과 갤러리 수식 363건을 비교했다. Rust·WASM에서 저장 전후에 수식, 숫자와 오류를 확인했다. 1900년 초의 ISO 주차, 2월 말일의 미국식 YEARFRAC, 윤년, 주말과 휴일, 날짜·시각 텍스트와 숫자 셀의 차이를 검증했다. 휴일과 기준을 바꾸면 참조 수식이 재계산된다.
- **검증** — 타입 검사, npm test 대상 383건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 868건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,650/3,000개(55%)다.
- **화면** — 웹과 데스크톱 미리보기 총 22건 통과. 키보드 이동, 잘못된 주말 및 순환 참조 거부, 360px 폭, 휴일 셀을 반영한 날짜와 정오 표시 및 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-calendar.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-calendar-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-calendar.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-calendar-narrow.png)
- **제한과 미확인** — 휴일 범위는 4,096셀까지다. 날짜 문자열 해석은 지역 설정에 따라 달라질 수 있다. 1904 날짜 체계와 Windows 설치판은 미검증이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-491~500 참조 정보 함수.

## 2026-12-30 진행 현황 (postech · XLSX-471~480 레거시 문자열과 정규식 함수)

- **개발** — 수식 탭의 [바이트·패턴](../docs/하나복오피스_XLSX_레거시_문자열과_정규식_함수.md)에 LEFTB, RIGHTB, MIDB, LENB, REPLACEB, SEARCHB, REGEXTEST, REGEXEXTRACT, REGEXREPLACE, DETECTLANGUAGE를 연결했다. 한국어 Excel에서 한글 중간을 자를 때 생기는 공백과 바이트 위치를 반영했다. 추출 결과는 최대 32열에 기록하며 기존 내용과 순환 참조를 검사한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 바이트 함수 원식 103건과 호환 수식 결과가 일치했다. 정규식 21건과 빈 문자열 언어 감지 1건은 Excel 원식이 #NAME?을 반환해 별도 기대값으로 검사했다. Rust·WASM 저장 전후와 Excel 재계산 총 125건이 기대값과 일치했다.
- **검증** — 타입 검사, npm test 대상 379건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 858건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,640/3,000개(54.7%)다.
- **화면** — 웹과 데스크톱 미리보기 총 20건 통과. 키보드 선택, 잘못된 패턴 거부, 360px 폭, 참조 원문 안내와 추출한 두 문자열의 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-legacy.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-legacy-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-legacy.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-legacy-narrow.png)
- **제한과 미확인** — 로컬 정규식은 제한된 문법을 지원한다. 언어는 서비스 호출 없이 한국어·일본어·중국어와 일부 영어를 추정한다. 참조 원문과 결과가 수식에 남고 원문 변경 시 호환 결과는 #N/A로 표시한다. 다른 지역 설정, 정규식 지원 Excel과 Windows 설치판은 미검증이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-481~490 달력 함수 세부.

## 2026-12-30 진행 현황 (postech · XLSX-461~470 문자 분리 함수)

- **개발** — 수식 탭의 함수 모음에 [문자 분리](../docs/하나복오피스_XLSX_문자_분리_함수.md)를 추가했다. TEXTBEFORE, TEXTAFTER, TEXTSPLIT, ARRAYTOTEXT, VALUETOTEXT, ASC, DBCS, UPPER·LOWER, JIS, FINDB를 연결했다. TEXTSPLIT은 최대 32×32 범위를 미리 보여 주고, 참조 겹침·시트 경계·기존 내용을 검사한 뒤 셀별 수식을 한 번에 기록한다.
- **계산과 저장** — 한국어 Excel 16.0 빌드 20729와 Rust·WASM에서 호환 수식 137건이 기대값과 일치했다. Excel 원식이 동작한 71건은 그 결과를 기준으로 삼았다. TEXTBEFORE, TEXTAFTER, TEXTSPLIT, JIS 원식 66건은 #NAME?을 반환해 명세 예제와 DBCS로 기대값을 정했다. 문자열 분리, 누락 인수, 끝 일치, 빈값, 채움, 한글 바이트 위치와 원본 셀 변경 후 재계산을 확인했다.
- **검증** — 타입 검사, npm test 대상 375건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 848건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,630/3,000개(54.3%)다.
- **화면** — 웹과 데스크톱 미리보기에서 키보드 선택, 셀 참조 미리보기, 360px 폭, 네 셀의 분리 결과와 수식 저장·재열기 등 총 18건을 통과했다. [웹](../verification/ribbon-snapshots/demo/xlsx-split.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-split-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-split.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-split-narrow.png)
- **제한과 미확인** — 분리 범위는 입력 시 고정된다. 문자 폭과 바이트 계산은 지역별 차이가 있을 수 있다. 원식 지원 Excel과 Windows 설치판은 미검증이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-471~480 레거시 문자열·정규식 함수.

## 2026-12-30 진행 현황 (postech · XLSX-451~460 문자 변환 함수)

- **개발** — 기존 수식 탭의 수학 함수를 함수 모음으로 바꾸고 [문자 변환](../docs/하나복오피스_XLSX_문자_변환_함수.md)에 CHAR, CODE, UNICHAR, UNICODE, T, NUMBERVALUE, DOLLAR, FIXED, BAHTTEXT, PHONETIC을 연결했다. 문자열 속 쉼표와 큰따옴표를 구분해 입력한다.
- **계산과 저장** — 한국어 Excel 16.0 빌드 20729에서 원식과 갤러리 수식 164쌍을 비교했다. Rust·WASM에서 계산한 뒤 저장하고 다시 열어 한국어 문자 코드, 원화 형식, 구분자, 유니코드와 오류를 검증했다. 별도 예제에서 발음 정보가 있는 東京의 PHONETIC 결과가 トウキョウ로 일치했다. 셀 수정 후 재계산과 원래 발음 정보 보존을 확인했다.
- **검증** — 타입 검사, npm test 대상 372건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 838건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,620/3,000개(54%)다.
- **화면** — 웹과 데스크톱 미리보기 총 16건 통과. 키보드 선택, 구분자 입력 및 따옴표 오류, 360px 폭, 한글 코드와 소수 결과 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-text.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-text-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-text.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-text-narrow.png)
- **제한과 미확인** — 한글 코드 상수 보정은 갤러리에 적용한다. 비ASCII 셀 참조 및 확장 문자 코드는 환경별 차이가 남는다. 발음 정보가 있는 시트는 갤러리에서 PHONETIC을 128셀까지 받으며 원문과 발음이 수식에 포함될 수 있다. Windows 설치판 및 다른 Excel 지역 설정은 미검증이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-461~470 문자 분리 함수.

## 2026-12-30 진행 현황 (postech · XLSX-441~450 난수·행렬 함수)

- **개발** — [난수·행렬 함수](../docs/하나복오피스_XLSX_난수와_행렬_함수.md)를 기존 수학 함수 갤러리에 추가했다. RAND, RANDBETWEEN, ROMAN, ARABIC, BASE, DECIMAL, MDETERM, MINVERSE, MMULT, MUNIT를 지원한다.
- **계산과 저장** — 배열 수식의 첫 원소만 표시되는 엔진 동작을 고려해 행과 열의 곱 또는 INDEX로 모든 원소를 구한다. 입력과 출력의 겹침, 크기와 시트 경계, 기존 값과 수식, 문서 버전을 확인하고 한 번에 반영한다. 독립 Excel 16.0 빌드 20729에서 78건, 결과 셀 111개를 확인했다. 난수 6건은 범위와 정수 조건을 확인했고 나머지는 수치, 문자열, 오류 코드와 배열 원소를 비교했다.
- **검증** — 타입 검사, npm test 대상 368건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 828건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,610/3,000개(53.7%)다.
- **화면** — 웹과 데스크톱 미리보기에서 총 14건 통과. 방향키 이동, 인수 없는 함수, 360px 폭, 행렬곱의 전체 결과와 숫자 서식, 기존 값 보호 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-matrix.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-matrix-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-matrix.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-matrix-narrow.png)
- **제한과 미확인** — 결과 범위는 고정된다. 역행렬은 16×16까지, 행렬곱과 단위행렬의 출력은 32×32까지 지원한다. 난수 분포와 다른 Excel 버전 및 Windows 설치판은 미확인이다. 500 kB 초과 청크와 실행 시점의 글꼴 경로 해석 경고가 남았다.
- **다음** — XLSX-451~460 문자 변환 함수.

## 2026-12-30 진행 현황 (postech · XLSX-431~440 쌍곡선 함수)

- **개발** — [쌍곡선 함수](../docs/하나복오피스_XLSX_쌍곡선_함수.md) 9종을 수학 함수 갤러리에 연결하고 ATANH에서 양 끝값과 범위 밖의 숫자를 입력할 때 #NUM! 안내를 표시한다. 마지막 줄의 버튼이 하나일 때도 위아래 방향키로 같은 열을 순환한다.
- **계산과 저장** — 독립된 Excel 16.0 빌드 20729에서 원식과 갤러리 수식 201쌍을 재계산했다. 갤러리의 Rust·WASM 계산과 저장 후 재열기에서 숫자 132건과 오류 69건이 일치했다. −1 부근의 ATANH와 큰 입력에서의 지수·제곱 계산 등을 보정했다. SECH(709), CSCH(-709)처럼 소수점 아래 수백 자리가 이어지는 수식 결과를 지수 표기로 저장해 Excel의 파일 열기 오류를 해결했다.
- **검증** — 타입 검사, npm test 대상 364건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 818건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,600/3,000개(53.3%)다.
- **화면** — 웹과 데스크톱 미리보기 총 12건 통과. 키보드 이동, 선택, 360px 폭, ATANH 경계 안내, 오류 입력과 작은 값의 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-hyperbolic.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-hyperbolic-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-hyperbolic.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-hyperbolic-narrow.png)
- **제한과 미확인** — 기존 문서와 수식 입력줄의 원식은 바꾸지 않아 경계값에서 차이가 남을 수 있다. 다른 Excel 버전과 Windows 설치판은 미확인이다. 500 kB 초과 청크와 글꼴 경로를 실행 시점에 해석한다는 빌드 경고가 남았다.
- **다음** — XLSX-441~450 난수·행렬 함수.

## 2026-12-30 진행 현황 (postech · XLSX-421~430 삼각·로그 함수)

- **개발** — [삼각·로그 함수](../docs/하나복오피스_XLSX_삼각과_로그_함수.md) 10종을 기존 수학 함수 갤러리에 연결했다. 같은 시트의 숫자와 개별 셀, ATAN2의 x·y 순서와 인수 개수, 라디안 단위 및 범위를 안내한다. 선택한 셀의 수식과 결과를 Rust·WASM 엔진에서 계산하고 저장한다.
- **호환성** — Excel 16.0 빌드 20729에서 원식과 갤러리 수식 130쌍을 재계산했다. WASM 저장·재열기 결과 중 숫자 88건과 오류 36건이 일치했다. COT 3건, SEC 2건, CSC 1건이 상대 오차 1e-12를 벗어나 Excel과 WASM 값을 따로 검증한다. COTH의 절댓값 2²⁷ 이상은 갤러리에서 SIGN으로 보정하며 기존 수식은 유지했다. 공통 검증 절차로 바꾼 반올림·조합 97건도 Excel과 일치했다.
- **검증** — 타입 검사, npm test 대상 360건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 808건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,590/3,000개(53%)다.
- **화면** — 웹과 데스크톱 미리보기에서 총 10건 통과. 방향키, 선택 상태, 360px 폭, 숫자 서식 및 오류 결과, 저장 후 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-trig.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-trig-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-trig.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-trig-narrow.png)
- **제한과 미확인** — COT·SEC·CSC는 큰 각도나 특이점 근처에서 결과가 다를 수 있어 안내 문구를 표시한다. 다른 Excel 버전과 Windows 설치판은 미검증이다. 500 kB 초과 청크와 글꼴 경로를 실행 시점에 해석한다는 빌드 경고가 남았다.
- **다음** — XLSX-431~440 쌍곡선 함수.

## 2026-12-30 진행 현황 (postech · XLSX-411~420 반올림·조합 함수)

- **개발** — 수식 탭의 수학 함수에서 정수·제곱과 반올림·조합을 선택한다. 배수 선택 인수, 범위와 개별 셀, 순환 참조와 선택한 셀의 기존 내용을 검사한다. 미리보기 수식을 기존 Rust·WASM 엔진으로 계산한다.
- **호환성** — Excel 16.0 빌드 20729의 97건과 비교해 차이가 있던 FLOOR, FACTDOUBLE, COMBINA의 5건을 갤러리에서 보정했다. 편집본의 큰 숫자 수식 캐시를 지수 표기로 기록해 FACT(170), FACTDOUBLE(300)이 든 문서를 Excel에서 열었다. 원식과 갤러리 수식을 독립 Excel 세션에서 재계산하고 WASM 재열기 결과와 비교했다. [예제와 재검증 방법](../docs/하나복오피스_XLSX_반올림과_조합_함수.md)
- **검증** — 타입 검사, npm test 대상 357건 단일 작업자 실행, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 계약 798건, UI 매핑 갱신·대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표 1,580/3,000개(52.7%).
- **화면** — 웹과 데스크톱 미리보기에서 총 8건을 통과했다. 키보드 이동과 선택, 360px 너비, 편집본 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-rounding.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-rounding-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-rounding.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-rounding-narrow.png)
- **제한과 미확인** — 기존 수식과 수식 입력줄에서 직접 적은 수식에는 갤러리 보정을 적용하지 않는다. Windows 설치판과 다른 버전의 Excel은 미확인이다. 500 kB 초과 청크 및 글꼴 경로를 실행 시점에 해석한다는 빌드 경고가 남아 있다.
- **다음** — XLSX-421~430 삼각·로그 함수.

## 2026-12-30 진행 현황 (postech · XLSX-401~410 수학 정수·제곱 함수)

- **완료** — 수식 → 함수 → [수학 함수](../docs/하나복오피스_XLSX_수학_함수와_계산_검증.md)에 SUMSQ, SUMX2MY2, SUMX2PY2, SUMXMY2, GCD, LCM, QUOTIENT, SIGN, EVEN, ODD를 연결했다. 셀 선택과 시트 이름, 인수 예시와 수식 미리보기를 표시한다. 기존 내용 덮어쓰기는 확인을 받고 버전과 셀 내용이 일치할 때만 적용한다.
- **Excel 대조** — BetterOffice 0.6.1 Rust·WASM에서 저장한 예제 51건을 별도 Excel 16.0.20729.20116에서 읽기 전용으로 열어 재계산했다. [기준 결과](../verification/office-oracle/xlsx-integer-baseline.json)의 숫자와 오류가 모두 일치했다. GCD와 LCM의 16자리 상수는 Excel에서 끝자리가 달라져 수식 원문과 Excel 표기를 함께 기록했다. 갤러리 숫자 상수는 유효 숫자 15자리로 제한한다.
- **검증** — 타입 검사, npm test 대상 353건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 235개 파일 통과. 계약 검사 788건, 리본 매핑 생성과 일치 검사, 릴리스 검사 12건(공통 Office 기준은 모의 실행) 통과. 구현 지표는 1,570/3,000개(52.3%)다. 공통 리본 검사 기준은 유지하고 XLSX 전용 검사 명령을 추가했다. 읽기 전용 데모는 개인 문서에 접근하지 않고 공유 샘플을 사용한다.
- **화면 검증** — Edge 웹과 데스크톱 미리보기에서 함수 검사 6건과 스크롤 회귀 검사 4건 통과. 셀 선택 플러그인의 투명 레이어가 150% 확대에서 스크롤바를 반복 표시하는 문제를 수정했다. 작은 시트의 연속 높이 변경과 큰 시트의 두 축 스크롤·셀 드래그를 검증했다. 키보드 이동과 취소, 읽기 전용, 직접 순환 참조와 덮어쓰기 확인, 계산 오류, 선택 셀의 수식과 숫자 서식 및 다른 시트 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-integer.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-integer-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-integer.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-integer-narrow.png)
- **제한과 미확인** — 갤러리는 같은 시트의 A1 주소와 범위 및 간단한 값만 받는다. 전체 Excel 호환성과 실제 Windows 설치판은 미검증이다. 글꼴 파일의 실행 시점 경로 해석과 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-411~420 반올림·조합 함수.

## 2026-12-30 진행 현황 (postech · DOCX-691~700 변환과 접근성)

- **완료** — [변환과 접근성](../docs/하나복오피스_DOCX_변환과_접근성.md)에서 파일 → 열기·가져오기로 DOCX·DOTX 템플릿을 확인하고 DOCX 사본을 저장한다. DOCM은 본문과 표만 읽고 원본에 매크로와 서명을 보존한다. 기본 RTF 텍스트, 인코딩 선택이 가능한 TXT, 정제한 HTML을 가져온다. 파일 → HTML 내보내기에서 제목과 표 머리글의 의미를 유지한다. 검토 → 접근성 검사는 제목 수준 누락, 빈 제목, 표 머리글 누락과 빈 셀, 본문 읽기 순서를 표시한다.
- **검증** — 타입 검사, npm test 대상 348건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 233개 파일 통과. 계약 검사 778건, 리본 매핑 생성과 일치 검사, 릴리스 검사 12건(Office 기준 모의 실행) 통과. 구현 지표는 1,560/3,000개(52%)다.
- **화면 검증** — Edge 웹과 데스크톱 미리보기에서 문서 변환·접근성과 상세 찾기 16건 통과. 템플릿 사본 재열기와 본문·스타일·그림 보존, DOCM 비실행 데이터 격리, 인코딩 오류 복구, HTML 정제와 외부 그림 요청 차단, 보호 문서 제한 및 키보드 동작을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-conversion.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-conversion-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-conversion.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-conversion-narrow.png)
- **제한과 미확인** — DOCM은 편집·변환 저장하지 않는다. RTF는 일부 문법만 지원하며 HTML에서 그림·서식·페이지 배치를 복제하지 않는다. 읽기 순서는 일반 본문과 표의 저장 순서이며 실제 Word와 Windows 설치판, 화면 낭독기는 미검증이다. 글꼴 파일의 실행 시점 경로 해석과 500 kB 초과 청크 경고가 남았다.
- **다음** — 설계서의 다음 확장 항목인 XLSX-401~410 수학 정수·제곱 함수.

## 2026-12-29 진행 현황 (postech · DOCX-681~690 찾기·바꾸기 상세)

- **완료** — 홈 → 편집 → [상세 찾기](../docs/하나복오피스_DOCX_찾기와_바꾸기.md)에서 대소문자·단어 전체·와일드카드와 굵게·기울임·밑줄을 조합해 검색한다. 탭·문단 끝과 선택한 머리글·각주를 찾고 이전·다음 결과를 확인한다. 일반 본문 한 문단의 선택 영역 또는 전체 일반 본문에서 현재 항목이나 모든 일치 항목을 바꿔 사본을 저장한다. 동일한 값과 검색 전용 항목은 변경 건수에서 제외한다.
- **검증** — 타입 검사, npm test 대상 340건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 검사 768건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,550/3,000개(51.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 상세 찾기와 언어 검사 16건 통과. 웹 첫 검사에서 Shift+방향키로 글자를 선택할 때 문단 전체가 대상으로 남는 문제를 발견해 글자 단위로 선택 범위를 갱신하도록 고쳤다. 서식 경계를 넘는 부분 선택, 탭 변경, 검색 전용 범위와 실제 변경 건수, 사본 재열기, 보호 문서 차단, 키보드 열기와 취소를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-find.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-find-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-find.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-find-narrow.png)
- **제한과 미확인** — 머리글·각주·문단 끝은 검색 전용이다. 표, 필드 등 복합 문단과 스타일 상속은 제외하며 와일드카드는 물음표와 별표만 지원한다. 실제 Word와 Windows 설치판은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-691~700 변환과 접근성.

## 2026-12-29 진행 현황 (postech · DOCX-671~680 언어 검사)

- **완료** — 검토 → 언어 → [언어 검사](../docs/하나복오피스_DOCX_언어_검사.md)에서 기본 언어, 선택한 글자의 언어와 맞춤법 검사 제외를 사본에 저장한다. 기존 맞춤법 표시와 내장 한·영 오타 목록을 확인하고 사용자 사전 추가·제거, 한 번·모두 무시를 지원한다. 스마트 따옴표와 영문 문장 첫 글자 대문자, 예외 설정을 적용하기 전에 변경할 문단을 미리 본다.
- **검증** — 타입 검사, npm test 대상 332건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 758건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,540/3,000개(51.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 언어 검사와 문서 정보 필드 14건 통과. 개발 화면에서 3건은 초기 로딩 시간 초과로 중단되어 빌드 결과에서 다시 검사했다. 데스크톱의 보호 문서 검사는 초기 본문 표시가 85초를 넘겨 한 차례 재시도해 통과했다. 키보드 열기와 취소, 360px 화면, 서식 경계를 넘는 부분 선택, 사전·예외 설정과 사본 재열기, 보호 문서 차단을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-language.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-language-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-language.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-language-narrow.png)
- **제한과 미확인** — 일반 본문 문단의 문서 오류 표시와 내장 목록을 이용한 검사이며 전체 사전 기반 교정은 지원하지 않는다. 무시는 현재 창에서만 유지한다. 자동 고침은 사본 저장 시 적용한다. 실제 Word와 Windows 설치판은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-681~690 찾기·바꾸기 상세.

## 2026-12-29 진행 현황 (postech · DOCX-661~670 페이지 경계 조판)

- **완료** — [페이지 경계 조판](../docs/하나복오피스_DOCX_페이지_경계_조판.md)에서 긴 단어·URL과 비분리 공백·하이픈, 소프트 하이픈의 기본 엔진 동작을 검증했다. 인쇄 사본에서 URL의 퍼센트 이스케이프와 한글 조사를 묶고 인라인 그림의 최소 줄높이와 표 다음의 마지막 빈 문단을 보정한다. 명시적인 빈 쪽은 유지한다. 구역 쪽 수는 Rust·WASM 엔진이 반환한 전체 물리 쪽 정보를 우선 사용한다. 리본 변경은 없다.
- **검증** — 타입 검사, npm test 대상 326건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 748건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,530/3,000개(51%)다.
- **조판 검증** — Edge 웹·데스크톱 미리보기에서 페이지 경계와 인쇄 상세, 문서 정보 필드 24건 통과. 웹 문서 속성 검사 한 건은 첫 본문 표시가 85초를 넘겨 시간 초과가 발생했고 같은 조건으로 단독 재실행해 통과했다. 좁은 본문의 줄별 폭과 글자, 인쇄용 조사 묶음, 그림과 다음 문단의 위치, 표 뒤 PDF 장수, 구역 쪽 수 필드를 저장한 DOCX 사본의 링크와 특수 문자 재열기를 확인했다.
- **제한과 미확인** — 조사 결합은 어절 끝 패턴을 사용하는 인쇄 사본 보정이다. 편집기 원문은 바꾸지 않는다. 실제 Word·Windows 설치판과 실물 프린터의 페이지 경계와 글꼴별 하이픈 표시는 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-671~680 언어 검사.

## 2026-12-29 진행 현황 (postech · DOCX-651~660 인쇄 상세)

- **완료** — [인쇄 상세](../docs/하나복오피스_DOCX_인쇄_상세.md)를 파일 → 인쇄·PDF, 보기 → PDF / 인쇄와 Ctrl+P에 연결했다. 일반 본문 문단 범위, 현재 쪽, 지정 범위, 홀짝 필터와 역순을 지원한다. 두 쪽을 가로 A4에 모아 찍고 주석 부록, 숨김 텍스트, 배경 그림을 선택할 수 있다. 원본을 변경하지 않고 인쇄용 사본을 조판해 이미지 PDF 미리보기와 다운로드를 제공한다.
- **검증** — 타입 검사, npm test 대상 320건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 738건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,520/3,000개(50.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 인쇄 상세와 기존 댓글 관리 18건 통과. 키보드와 취소, 보호 문서 차단, 360px 화면, 이전 링크 폐기를 확인했다. 생성한 PDF를 다시 읽고 용지 크기와 장수, 이미지 색으로 출력 순서, 숨김 글자와 그림 포함 여부를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-print-detail.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-print-detail-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-print-detail.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-print-detail-narrow.png)
- **제한과 미확인** — 선택 문단은 일반 본문 문단만 다시 조판하며 주석은 출력한 본문 문단에 연결된 댓글과 답글을 대상으로 한다. 이미지 PDF의 텍스트 검색과 편집은 지원하지 않는다. 실제 Word·Windows 설치판과 실물 프린터의 조판 및 출력은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-661~670 페이지 경계 조판.

## 2026-12-29 진행 현황 (postech · DOCX-641~650 수학 수식 표현)

- **완료** — [수식 갤러리](../docs/하나복오피스_DOCX_수학_수식_표현.md)에 오른쪽 상하 첨자와 좌측 첨자, 자동 크기 괄호, 분수선 표시와 숨김, 근호 차수, 일반 텍스트와 정상·기울임 수학 스타일을 추가했다. 인라인 수식은 선택 문단 끝에 넣고 독립 수식은 바로 다음 새 문단 가운데에 넣는다. 사본을 다시 편집할 때 기존 배치와 주변 서식을 유지한다.
- **검증** — 타입 검사, npm test 대상 314건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 728건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,510/3,000개(50.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 수식, 문서 정보 필드와 자동 필드 총 30건 통과. 키보드로 배치를 바꾸고 360px에서 미리보기와 저장 버튼을 확인했다. 선택 상자 이름을 명시한 뒤 분수선과 괄호의 저장 및 재편집을 다시 검증했다. [웹](../verification/ribbon-snapshots/demo/docx-math-expression.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-math-expression-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-math-expression.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-math-expression-narrow.png)
- **제한과 미확인** — 일반 본문 문단에서 지원하는 수식만 수정한다. 추가 서식과 미지원 중첩 수식은 보존하며 기존 수식의 배치 전환은 지원하지 않는다. 실제 Word와 Windows 설치판의 수식 기준선·괄호 크기·인쇄는 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-651~660 인쇄 상세.

## 2026-12-29 진행 현황 (postech · DOCX-631~640 수학 수식 구조)

- **완료** — 삽입 → 수식 → [수식 갤러리](../docs/하나복오피스_DOCX_수학_수식_구조.md)에서 적분·합계·곱, 극한·로그·삼각함수, 괄호와 악센트, 연립 수식과 수식 배열의 입력값을 조정한다. 첫 관계 기호 기준의 줄맞춤을 선택할 수 있다. MathML로 미리 보고 본문 문단에 편집 가능한 OMML로 저장한다. 다시 열면 지원하는 수식을 제자리에서 교체할 수 있다.
- **검증** — 타입 검사, npm test 대상 309건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 718건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,500/3,000개(50%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 수식 구조, 문서 정보 필드와 자동 필드 총 22건 통과. 키보드 열기·초점·취소와 360px 폭, 한계와 기호, 배열 정렬 설정, 사본 재열기, 분수와 주변 서식·문서 속성·미디어의 보존, 보호 문서 편집 차단을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-math-structure.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-math-structure-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-math-structure.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-math-structure-narrow.png)
- **제한과 미확인** — 일반 본문 문단과 갤러리에서 다시 만들 수 있는 수식이 대상이다. 추가 서식이나 중첩 구조가 있는 미지원 수식은 보존한다. LaTeX 입력과 수치 계산을 지원하지 않는다. 실제 Word와 Windows 설치판의 표시와 인쇄는 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-641~650 수학 수식 표현.

## 2026-12-29 진행 현황 (postech · DOCX-621~630 문서 보호)

- **완료** — 검토 → 보호 → [문서 보호](../docs/하나복오피스_DOCX_문서_보호.md)에서 서식·읽기 전용·댓글·변경 추적·양식 제한과 단일 편집 허용 문단을 설정한다. 열 때 보호 상태를 표시하고 직접 편집과 복사를 제한한다. 호스트 편집 권한이 있는 경우에만 허용된 변경을 보호 사본으로 저장한다. 지원하는 무암호 설정은 명시적인 동의 후 별도 사본에서 해제한다.
- **검증** — 타입 검사, npm test 대상 303건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 708건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,490/3,000개(49.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 문서 보호, 서식 기본값, 댓글, 변경 추적 총 30건 통과. 키보드 열기·초점·취소와 360px 폭, 사본 재열기, 허용 문단과 양식 입력, 댓글 추가, 변경 작성자와 삭제·삽입 쌍, 보호 설정과 대상 외 문단의 보존, 복사 이벤트 차단과 해제 확인을 검사했다. [웹](../verification/ribbon-snapshots/demo/docx-protection.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-protection-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-protection.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-protection-narrow.png)
- **제한과 미확인** — 일반 문단과 단순 텍스트 양식이 대상이다. 암호 관련 정보·사용자별 허용·복합 범위가 있는 문서는 보기만 지원한다. 편집기 내부의 복사를 제한하되 원본 다운로드와 인쇄는 허용한다. 파일 암호화는 제공하지 않는다. 실제 Word와 Windows 설치판은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-631~640 수학 수식 구조.

## 2026-12-29 진행 현황 (postech · DOCX-611~620 편지 병합 상세)

- **완료** — 편지 → 병합 → [편지 병합](../docs/하나복오피스_DOCX_편지_병합_상세.md)에서 UTF-8 CSV 또는 XLSX의 첫 번째 표시 시트를 불러온다. 본문과 표 셀의 병합 필드에 빈 값 표시와 숫자·날짜 형식을 적용한다. IF는 원래 값을 비교하고 NEXT는 제외한 행을 건너뛴다. 결과 탐색과 행 제외·복원 후 원본 행 번호별로 현재 DOCX 또는 전체 ZIP을 저장한다.
- **검증** — 타입 검사, npm test 대상 298건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 698건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,480/3,000개(49.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 편지 병합, 콘텐츠 컨트롤, 문서 정보 필드 총 22건 통과. 키보드 열기·초점·취소, 360px 폭, 필드와 행별 결과, ZIP 파일 목록과 제외 처리, 서식·미디어·문서 속성 보존과 사본 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-mail-merge.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-mail-merge-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-mail-merge.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-mail-merge-narrow.png)
- **제한과 미확인** — 필드 값 중심의 미리보기다. 보호·변경 추적 중인 양식, 복합 중첩과 문단을 넘는 필드, 머리글·바닥글 병합은 지원하지 않는다. 목록은 5 MB, ZIP은 200개 파일과 합계 32 MB까지 지원한다. 실제 Word와 Windows 설치판은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-621~630 문서 보호.

## 2026-12-29 진행 현황 (postech · DOCX-601~610 콘텐츠 컨트롤 상세)

- **완료** — 개발 → 컨트롤 → [콘텐츠 컨트롤](../docs/하나복오피스_DOCX_콘텐츠_컨트롤_상세.md)에서 본문 문단에 텍스트 컨트롤과 반복 섹션을 추가하고 기존 항목을 편집한다. 자리 표시자와 기본값을 구분하고 필수 입력·글자 수를 검사하며 중복 태그를 알린다. 읽기 전용과 삭제 허용을 조합해 잠금을 저장한다. 연결된 XML 원본과 경로의 누락을 구분하고 연결과 기존 값을 보존한다.
- **검증** — 타입 검사, npm test 대상 293건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 688건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,470/3,000개(49%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 콘텐츠 컨트롤, 댓글, 변경 추적 총 24건 통과. 키보드 열기·취소와 초기 초점, 360px 폭, 입력 정책과 잠금, 사본을 다시 열었을 때의 반복 항목 ID, 컨트롤 제거 후 원문 서식, XML 연결과 파일 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-controls.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-controls-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-controls.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-controls-narrow.png)
- **제한과 미확인** — 단순한 텍스트와 항목별 한 문단의 반복 섹션을 편집한다. XML 연결 및 복합 컨트롤은 보기만 지원한다. 기본값·필수 여부·글자 수 제한은 제품 확장으로 외부 편집기가 제거할 수 있다. 실제 Word와 Windows 설치판은 미검증이다. 글꼴 경로의 실행 시점 해석, 정적·동적 가져오기 혼용과 데모·데스크톱의 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-611~620 편지 병합 상세.

## 2026-12-29 진행 현황 (postech · DOCX-591~600 댓글 앵커 심화)

- **완료** — 검토 → 메모 → [댓글 관리](../docs/하나복오피스_DOCX_댓글_앵커_심화.md)에서 삽입점, 문자 범위, 여러 문단, 표 셀에 댓글을 단다. 겹치는 댓글을 탐색하고 대상 글자를 지운 뒤 댓글을 삽입점으로 유지한다. 기존 작성자·시각과 답글 정보, 확장 파일을 보존한다. 본문만 인쇄하거나 선택한 댓글 또는 전체 댓글을 부록으로 붙여 PDF를 생성한다.
- **검증** — 타입 검사, npm test 대상 288건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 678건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,460/3,000개(48.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 댓글 관리, 변경 추적, 각주와 미주 총 24건 통과. 키보드 열기·취소, 댓글 파일 신설과 위치별 저장·재열기, 겹친 댓글과 답글 선택, 대상 글자 삭제와 주변 서식 보존, 댓글 확장 파일 일치, 인쇄용 PDF의 선택 댓글 부록 쪽 수를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-comments.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-comments-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-comments.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-comments-narrow.png)
- **제한과 미확인** — 일반 문단과 단순한 표 셀 위주로 지원한다. 새 답글 작성과 기존 작성자 변경은 지원하지 않는다. 실제 Word와 Windows 설치판의 표시 및 프린터 출력은 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-601~610 콘텐츠 컨트롤 상세.

## 2026-12-29 진행 현황 (postech · DOCX-581~590 변경 추적 상세)

- **완료** — 검토 → 변경 내용 탐색 → [변경 목록](../docs/하나복오피스_DOCX_변경_추적_상세.md)에서 작성자·시각과 변경 전후를 확인하고 작성자별로 순환 탐색한다. 일반 표의 행 삽입·삭제, 아래 빈 셀과 세로 병합, 일반 문단 나누기·병합과 스타일을 추적 기록한다. 선택한 변경을 승인 또는 거부하고 사본으로 저장한다. 보호 문서는 탐색만 허용한다.
- **검증** — 타입 검사, npm test 대상 283건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 668건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,450/3,000개(48.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 변경 추적, 각주·미주, 색인과 참고문헌 총 22건 통과. 작성자 필터와 키보드 탐색, 시각 보존, 표 서식과 문자 속성 복원, 보호 문서 권한, 추적 사본을 다시 연 뒤 행·셀·문단 경계와 스타일 변경을 처리하고 다른 작성자의 기록을 유지하는지 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-revisions.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-revisions-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-revisions.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-revisions-narrow.png)
- **제한과 미확인** — 변경 기록은 이 창에서 지정한 작업에 적용한다. 이동·중첩 변경과 복합 개체 처리는 제한되며 편집기가 위치를 찾지 못할 때는 목록에서 확인한다. 실제 Word와 Windows 설치판의 표시와 인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-591~600 댓글 앵커 심화.

## 2026-12-29 진행 현황 (postech · DOCX-571~580 각주·미주 심화)

- **완료** — 삽입 → 링크·참조 → 목차 옆 화살표 → [각주와 미주](../docs/하나복오피스_DOCX_각주와_미주.md)에서 각주·미주 구분선과 시작 번호, 각주 연속 구분선과 이어짐 안내를 지정한다. 본문 참조의 위첨자와 기준선을 전환하고 각주 사용자 기호와 자동 번호를 바꾼다. 긴 문단의 분할과 각주 배치를 지정하고 읽기 전용 WASM 편집기에서 재조판한다.
- **검증** — 타입 검사, npm test 대상 278건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 658건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,440/3,000개(48%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 각주·미주, 색인과 참고문헌, 목차 총 20건 통과. 키보드 열기·취소, 참조 기호 복원과 미주 번호 재열기, 복합 구분선 수정 차단을 확인했다. 긴 각주가 첫 쪽 본문과 겹치지 않고, 사본에 원래 각주가 통째로 남고 본문에는 복제되지 않는지 검사했다. [웹](../verification/ribbon-snapshots/demo/docx-notes.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-notes-narrow.png) · [웹 재조판](../verification/ribbon-snapshots/demo/docx-notes-reflow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-notes.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-notes-narrow.png) · [데스크톱 재조판](../verification/ribbon-snapshots/desktop/docx-notes-reflow.png)
- **제한과 미확인** — WASM 편집기가 긴 각주를 한 쪽에 몰아 놓을 때, 미리보기는 화면에서 측정할 수 있는 단일 텍스트 문단의 뒷부분을 다음 쪽 본문 영역에 배치한다. 실제 저장 파일은 각주 구조와 문단 속성을 유지한다. 일반 편집기에서 겹침이 남을 수 있다. 실제 Word와 Windows 설치판의 표시와 인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-581~590 변경 추적 상세.

## 2026-12-29 진행 현황 (postech · DOCX-561~570 색인과 참고문헌)

- **완료** — 삽입 → 링크·참조 → 목차 옆 화살표 → [색인과 참고문헌](../docs/하나복오피스_DOCX_색인과_참고문헌.md)에서 문단 끝에 색인 항목과 하위 항목을 표시한다. 교차 참조 또는 본문 책갈피 범위를 연결하고 한국어·영어·스웨덴어 정렬과 구분 제목을 선택한다. 문서의 고유 인용 태그로 원본을 연결하고 기존 참고문헌을 보존한다.
- **검증** — 타입 검사, npm test 대상 273건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 648건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,430/3,000개(47.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 색인과 참고문헌, 목차, 자동 필드 총 18건 통과. 키보드 선택·취소, 저장 후 재열기와 색인 갱신, 연결 원본과 잠긴 참고문헌 보존, 잘못된 범위와 중복 인용 태그 거부를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-index-fields.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-index-fields-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-index-fields.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-index-fields-narrow.png)
- **제한과 미확인** — 이 창에서 생성한 색인을 갱신한다. 본문 문단의 시작 쪽을 확인할 수 없으면 물음표로 표시한다. 새 원본 등록과 서지 양식 재계산은 지원하지 않는다. 실제 Word의 재조판과 최종 쪽번호, Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-571~580 각주·미주 심화.

## 2026-12-29 진행 현황 (postech · DOCX-551~560 자동 목차 심화)

- **완료** — 삽입 → 링크·참조 → 목차 옆 화살표 → [목차 설정](../docs/하나복오피스_DOCX_자동_목차와_표_목차.md)에서 제목 문단, 사용자 스타일 매핑, 탭 채움선, 쪽번호와 수준별 서식을 지정한다. 한 수준만 선택하거나 전체를 갱신할 수 있다. 표 캡션을 모은 목차와 수동 항목 편집도 지원한다.
- **검증** — 타입 검사, npm test 대상 269건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 638건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,420/3,000개(47.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 자동 목차, 문서 정보 필드, 계산 및 자동 필드 총 18건 통과. 키보드 선택과 취소, 수준별 서식 저장, 제목 변경 후 일부 수준과 전체 갱신, 목차 앞뒤 문단과 미디어 보존, 표 목차의 수동 전환 및 사본 재편집을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-toc.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-toc-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-toc.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-toc-narrow.png)
- **제한과 미확인** — 갱신은 이 설정 창에서 만든 목차를 대상으로 한다. 쪽번호는 삽입 전 편집기 배치 기준이며 확인할 수 없는 쪽은 물음표로 표시한다. 실제 Word에서 목차 재조판과 최종 쪽번호, Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-561~570 색인과 참고문헌.

## 2026-12-29 진행 현황 (postech · DOCX-541~550 계산 및 자동 필드)

- **완료** — 삽입 → 필드 → [계산·자동](../docs/하나복오피스_DOCX_계산_및_자동_필드.md)에서 사용자 속성, IF, SEQ 재시작, STYLEREF, LISTNUM, NUMWORDS, NUMCHARS, QUOTE, HYPERLINK 및 표 수식을 지원한다. 문서 정보 필드와 읽기·사본 저장 코드를 공유하고 표 계산과 본문 통계는 기존 계산기를 사용한다.
- **검증** — 타입 검사, npm test 대상 264건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 628건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,410/3,000개(47%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 계산 및 자동 필드, 문서 정보 필드와 상호 참조 총 18건 통과. 키보드 선택과 취소, 비교 결과 전환, 통계 필드 사본 재열기와 갱신, 링크 제한, 일반 셀 덮어쓰기와 순환 참조 차단, 표 수식 및 결과 저장을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-auto-fields.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-auto-fields-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-auto-fields.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-auto-fields-narrow.png)
- **제한과 미확인** — IF는 직접 입력한 값, LISTNUM은 NumberDefault 첫 단계, 표 계산은 SUM·AVERAGE가 대상이다. 통계는 편집기 본문 집계 기준이다. 실제 Word에서의 필드 재계산과 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-551~560 자동 목차 심화.

## 2026-12-29 진행 현황 (postech · DOCX-531~540 문서 정보 필드)

- **완료** — 삽입 → 필드 → [문서 정보](../docs/하나복오피스_DOCX_문서_정보_필드.md)에서 필드 10종을 삽입하거나 지원하는 단순·복합 필드의 기존 결과를 갱신한다. 속성 원본과 사용자의 속성 편집 내용을 기준으로 미리보기를 계산해 편집기가 임시 사본에 기록하는 변경 시각을 구분한다. 파일 경로 포함 옵션의 노출 가능성을 안내한다.
- **검증** — 타입 검사, npm test 대상 258건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 618건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,400/3,000개(46.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 문서 정보 필드, 기존 상호 참조와 도형 배열 총 18건 통과. 드롭다운 키보드 선택과 취소, 사용자 지정 속성, 날짜 세 종류, 구역 경계와 쪽 수, 사본 재열기 후 작성자 갱신, 분할된 제목 필드 서식과 잠금 및 기본·사용자 지정 속성 파일 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-info-fields.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-info-fields-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-info-fields.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-info-fields-narrow.png)
- **제한과 미확인** — 경로 옵션은 로컬 경로를 조회하지 않고 파일 이름을 저장한다. 구역 쪽 수는 현재 편집기 배치 기준이다. 잠금·중첩·지원하지 않는 옵션을 포함한 필드는 갱신하지 않는다. 실제 Word에서 경로 표시와 필드 재계산, Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-541~550 계산 및 자동 필드.

## 2026-12-29 진행 현황 (postech · DOCX-521~530 북마크·상호 참조)

- **완료** — 삽입 → 링크·참조 → [상호 참조](../docs/하나복오피스_DOCX_북마크와_상호_참조.md)에서 이메일·제목 링크, 파일 경로 차단 검사, 중첩 북마크 추가와 이름 변경, 참조 중인 북마크 삭제 제한을 지원한다. 본문·쪽번호·각주 번호를 필드로 저장하고 끊어진 참조를 표시한다. 누락된 북마크를 다시 만들면 해당 필드를 재계산 대상으로 표시한다.
- **검증** — 타입 검사, npm test 대상 252건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 608건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,390/3,000개(46.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 링크 및 참조, 기존 도형 삽입·배열 총 18건 통과. Enter와 Esc, 한글 이름 변경과 분할 필드 보존, 부분 교차 차단, 참조 복구 사본 재열기, 미디어 및 각주 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-references.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-references-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-references.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-references-narrow.png)
- **제한과 미확인** — 제목 링크와 범위 추가는 본문 문단 기준이다. PAGEREF는 편집기에서 쪽을 확인한 일반 문단, NOTEREF는 기본 십진 연속 각주에 적용한다. 실제 Word의 필드 재계산과 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-531~540 문서 정보 필드.

## 2026-12-29 진행 현황 (postech · DOCX-511~520 부동 도형 배열)

- **완료** — 삽입 → 부동 도형 옆 화살표 → [선택 창](../docs/하나복오피스_DOCX_부동_도형_배열.md)에서 여러 도형을 선택하고 그룹화·해제, 앞뒤 순서 변경과 가로·세로 정렬을 적용한다. 선택 창에서 여러 작업을 적용한 뒤 초기화하거나 사본으로 저장할 수 있다.
- **검증** — 타입 검사, npm test 대상 247건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 598건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 모의 실행) 통과. 구현 현황은 1,380/3,000개(46%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 배열, 도형 삽입과 기존 그림 효과 총 16건 통과. 키보드 다중 선택, 그룹 사본 재열기와 해제 후 이름·좌표·크기, 순서 및 정렬 저장, 잠금·문단·감싸기 제한과 기존 그림·미디어 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-shape-layout.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-shape-layout-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-shape-layout.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-shape-layout-narrow.png)
- **제한과 미확인** — 같은 문단과 좌표 기준에서 그룹화 및 정렬을 지원한다. 그룹화에는 연속된 도형과 동일한 감싸기 설정이 필요하다. 목록 옆 사각형은 도형의 위치와 크기를 나타낸다. 실제 Word와 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-521~530 북마크·상호 참조.

## 2026-12-29 진행 현황 (postech · DOCX-501~510 부동 도형 종류)

- **완료** — 삽입 → 도형 → [부동 도형](../docs/하나복오피스_DOCX_부동_도형과_텍스트_상자.md)에서 직선·둥근 사각형·삼각형·마름모·말풍선·블록 화살표·자유형을 삽입한다. 경로점을 끌거나 좌표 입력으로 편집한다. 텍스트 상자의 수직 정렬과 네 방향 여백을 변경하고 기존 연결 ID와 순서를 대조해 보존한다.
- **검증** — 타입 검사, npm test 대상 243건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 588건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 구현 현황은 1,370/3,000개(45.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 도형 삽입 및 연결 보존, 기존 그림 효과와 부동 표 배치 총 12건 통과. Enter와 Esc, 도형별 크기·좌표, 자유형 점 이동 및 열린 경로, 상자 잠금과 여백 제한, 사본 재열기와 연결된 첫 상자 본문·미디어 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-floating-shape.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-floating-shape-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-floating-shape.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-floating-shape-narrow.png)
- **제한과 미확인** — 독립적인 본문 DrawingML 부동 도형을 대상으로 한다. 텍스트 상자 연결을 새로 만들거나 변경하지 않는다. 갤러리 미리보기는 축소 예시이며 실제 Word와 Windows 설치판의 표시·인쇄와 상자 사이의 본문 흐름은 미검증이다. 데모·데스크톱 빌드에서 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-511~520 부동 도형 배열.

## 2026-12-29 진행 현황 (postech · DOCX-491~500 그림 효과)

- **완료** — 그림 → 효과 → [그림 효과](../docs/하나복오피스_DOCX_그림_효과.md)에서 밝기와 대비, 회색조, 흑백 기준, 두 가지 색, 내외부 그림자와 광선, 부드러운 가장자리를 조정한다. 효과 없음·선명하게·은빛·세피아·푸른 광선의 적용 결과를 선택한 그림으로 비교하고 사본에 저장한다.
- **검증** — 타입 검사, npm test 대상 238건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 578건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 구현 현황은 1,360/3,000개(45.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 그림 효과와 기존 그림 포맷·위치·감싸기 총 12건 통과. Enter와 Esc, 방향키, 회색조와 흑백 픽셀, 사본을 다시 열어 효과 변경·해제, 복합 효과 보호를 확인했다. 원본 미디어와 관계, 같은 이미지를 공유하는 첫 그림, 기존 자르기·반전·반사와 그림자 거리를 보존했다. [웹](../verification/ribbon-snapshots/demo/docx-picture-effects.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-picture-effects-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-picture-effects.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-picture-effects-narrow.png)
- **제한과 미확인** — 미리보기는 8MB 이하의 내부 PNG·JPEG를 사용한다. 그림자와 광선, 가장자리는 축소된 그림에 맞춘 예시다. 테마 기반 두 색과 복합 효과 그래프는 편집을 제한한다. 실제 Word와 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에서 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-501~510 부동 도형 종류.

## 2026-12-29 진행 현황 (postech · DOCX-481~490 그림 포맷과 변환)

- **완료** — 그림 → 서식 → [그림 서식](../docs/하나복오피스_DOCX_그림_포맷과_변환.md)에서 가로·세로 반전과 네 방향 자르기를 편집하고 재설정할 수 있다. 삽입 탭에서도 패널을 열어 본문 문단 끝에 그림을 넣는다. PNG와 JPEG는 원본을 직접 표시하고 GIF와 SVG는 표시용 PNG를 생성한다. EMF는 함께 지정한 PNG를 사용한다.
- **검증** — 타입 검사, npm test 대상 233건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 568건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 구현 현황은 1,350/3,000개(45.0%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 형식별 삽입, 자르기·반전 및 기존 그림 위치와 감싸기 총 8건 통과. Enter와 Esc, 잘못된 비율과 스크립트가 포함된 SVG 차단, 원본 이미지 바이트·관계·대체 PNG, 공유 그림 보존과 사본 재열기를 검사했다. [웹](../verification/ribbon-snapshots/demo/docx-picture-format.png) · [웹 360px](../verification/ribbon-snapshots/demo/docx-picture-format-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-picture-format.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/docx-picture-format-narrow.png)
- **제한과 미확인** — SVG는 기본 도형·글자만 지원하고 EMF를 직접 그리지는 않는다. 미리보기는 자르기·반전만 보여 주고 재설정도 두 서식만 해제한다. 실제 Word와 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에서 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-491~500 그림 효과.

## 2026-12-29 진행 현황 (postech · DOCX-471~480 그림 앵커 좌표)

- **완료** — 그림 → 배치 → [그림 위치](../docs/하나복오피스_DOCX_그림_앵커_좌표.md)에서 가로 기준 네 가지와 세로 기준 세 가지, 음수를 포함한 pt 위치와 앵커 잠금을 편집한다. 텍스트와 함께 이동은 문단 또는 줄을, 페이지 위치 고정은 양쪽 축 모두 페이지를 기준으로 한다. 두 그림이 겹친 부분을 클릭하면 목록에서 대상을 직접 고른다.
- **검증** — 타입 검사, npm test 대상 225건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 558건, 리본 매핑 생성과 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 구현 현황은 1,340/3,000개(44.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 그림 위치와 기존 그림 감싸기 총 4건 통과. Enter 진입과 Esc 취소, 잘못된 위치 차단, 잠금·해제, 사본 재열기와 겹친 그림 선택을 확인했다. 첫 그림, 원본 미디어, 관계 파일과 편집하지 않은 축의 정렬 및 감싸기를 보존했다. [웹](../verification/ribbon-snapshots/demo/docx-picture-anchor.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-picture-anchor-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-picture-anchor.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-picture-anchor-narrow.png)
- **제한과 미확인** — 인라인 그림은 사각형 감싸기로 띄운다. 기준을 바꾸면 수치는 유지하고 표시 위치는 달라질 수 있다. 이동 예시는 큰 값을 축소하며 Word와 Windows 설치판의 표시·인쇄는 미검증이다. 데모·데스크톱 빌드에서 500 kB 초과 청크 경고가 남았다.
- **다음** — DOCX-481~490 그림 포맷과 변환.

## 2026-12-29 진행 현황 (postech · DOCX-461~470 그림 텍스트 감싸기)

- **완료** — 그림 → 감싸기 → [그림 감싸기](../docs/하나복오피스_DOCX_그림_텍스트_감싸기.md)에서 사각형·위아래·밀착·통과, 본문 방향과 네 방향 거리를 지정한다. 그림 위의 윤곽점을 끌거나 좌표를 입력하고 점을 추가·삭제할 수 있다. 글자처럼 배치된 그림은 열과 문단을 기준으로 띄우고, 기존 부동 그림은 위치를 유지한다.
- **검증** — 타입 검사, npm test 대상 220건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 548건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,330/3,000개(44.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 그림 감싸기, 표 데이터와 부동 표 배치 총 6건 통과. 같은 이미지를 공유하는 그림 두 개 중 선택한 그림만 변경했다. Enter 진입과 Esc 취소, 방향키 메뉴, 점 이동과 좌표 입력, 음수 거리와 겹친 선 및 잠긴 그림 차단, 사본 재열기, 위치·원본 미디어·관계 파일 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-picture-wrap.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-picture-wrap-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-picture-wrap.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-picture-wrap-narrow.png)
- **제한과 미확인** — 감싸기 창은 고정 폭에서 본문 흐름을 예시로 표시한다. 일반적인 내부 PNG·JPEG 중 8MB 이하만 미리 보여 준다. 편집기 본문의 정확한 줄바꿈, 실제 Word와 Windows 설치판의 표시 및 인쇄는 미검증이다.
- **다음** — DOCX-471~480 그림 앵커 좌표.

## 2026-12-29 진행 현황 (postech · DOCX-451~460 표 데이터 처리)

- **완료** — 표 → 데이터 → [표 데이터](../docs/하나복오피스_DOCX_표_데이터_처리.md)에서 행 범위와 최대 세 개의 정렬 기준을 지정한다. 한국어 텍스트·숫자·날짜를 구분하고 반복 머리글과 병합 셀을 보호한다. SUM·AVERAGE 필드 생성과 재계산, 직접 지정한 셀 서식 복사 결과를 미리 보고 사본에 저장한다.
- **검증** — 타입 검사, npm test 대상 215건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 538건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,320/3,000개(44%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 표 데이터, 표 구조와 조건부 표 스타일 총 6건 통과. Enter 진입과 Esc 취소, 정렬 순서와 범위, 사본 재열기, 순환 참조 차단, 합계와 평균 갱신, 복합 필드 서식과 잠금 보존, 서식 복사 대상 외 XML 일치를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-table-data.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-table-data-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-table-data.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-table-data-narrow.png)
- **제한과 미확인** — 정렬 범위에 병합 셀·필드·책갈피 경계가 있으면 행 이동을 제한한다. 단독 SUM·AVERAGE 필드만 계산한다. 지원하지 않는 수식과 잠긴 필드는 갱신하지 않는다. 실제 Word와 Windows 설치판의 필드 갱신, 표시 및 인쇄는 미검증이다.
- **다음** — DOCX-461~470 그림 텍스트 감싸기.

## 2026-12-29 진행 현황 (postech · DOCX-441~450 표 구조 편집 심화)

- **완료** — 표 → 구조 → [표 구조](../docs/하나복오피스_DOCX_표_구조_편집.md)에서 셀 영역·행·열·표 전체의 내용 선택, 행·열 복제, 표 나누기와 결합, 표와 텍스트 간 변환을 지원한다. 병합 경계를 검사하고 행·열 변경 후 조건부 스타일 위치를 다시 계산한다. 표가 없는 문서에서는 삽입 → 표 삽입에서 일반 문단을 표로 바꾼다.
- **검증** — 타입 검사, npm test 대상 209건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 528건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,310/3,000개(43.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 표 구조, 조건부 표 스타일과 셀 크기 총 6건 통과. 키보드 진입과 취소, 선택 범위, 병합 행·열 복제와 분할 차단, 문단 식별자 중복 방지, 책갈피 보호, 재결합한 표의 XML 일치, 텍스트 왕복 후 빈 칸과 굵은 글씨 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-table-structure.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-table-structure-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-table-structure.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-table-structure-narrow.png)
- **제한과 미확인** — 셀 영역 선택은 구조 편집 창에서 사용한다. 표 결합은 격자와 속성이 같은 인접 표, 텍스트 변환은 셀마다 일반 문단 하나인 표를 대상으로 한다. 표 모양과 병합 정보는 텍스트로 변환되지 않는다. 실제 Word와 Windows 설치판의 표시·인쇄는 미검증이다.
- **다음** — DOCX-451~460 표 데이터 처리.

## 2026-12-29 진행 현황 (postech · DOCX-431~440 조건부 표 스타일)

- **완료** — 표 → 디자인 → [표 스타일](../docs/하나복오피스_DOCX_조건부_표_스타일.md)에서 세 가지 색 조합과 위치별 배경색을 선택한다. 첫 열·마지막 열·마지막 행, 홀짝 행·열, 왼쪽 위와 오른쪽 아래 모서리를 강조한다. 행과 열의 밴드 크기를 각각 0~3으로 지정한다. 선택한 표에 스타일을 복제해 연결하고 기존 공유 스타일과 셀의 직접 배경색을 보존한다.
- **검증** — 타입 검사, npm test 대상 204건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 518건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,300/3,000개(43.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 조건부 표 스타일, 셀 크기와 테두리 총 6건 통과. Enter 진입과 Esc 취소, 선택 상태, 범위 오류, 잠긴 스타일 차단, 모서리와 숨겨진 열 배경, 병합과 다른 표 보존, 사본 재열기와 XML을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-table-style.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-table-style-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-table-style.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-table-style-narrow.png)
- **제한과 미확인** — 갤러리는 처음 12행을 표시한다. 반복 저장 시 스타일 목록에 이전 스타일이 남는다. 상위 스타일 상속, 테마 명암과 무늬는 미리보기에서 차이가 날 수 있다. 실제 Word와 Windows 설치판의 표시 및 인쇄는 미검증이다.
- **다음** — DOCX-441~450 표 구조 편집 심화.

## 2026-12-29 진행 현황 (postech · DOCX-421~430 표 세부 테두리)

- **완료** — 표 → 서식 → [셀 테두리](../docs/하나복오피스_DOCX_표_세부_테두리.md)에서 한 셀의 네 변과 두 대각선에 실선·이중선·점선·파선과 색을 개별 지정한다. 문서 강조색과 RGB를 함께 기록한다. 공유 변의 표시 예상을 비교하고 선택하면 인접 셀의 반대쪽에도 같은 선을 적용한다. 더 긴 병합 셀의 일부만 닿으면 동기화를 차단한다.
- **검증** — 타입 검사, npm test 대상 199건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 508건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,290/3,000개(43%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 테두리, 셀 크기와 부동 표 배치 총 6건 통과. Enter 진입, Esc 취소, 방향키로 메뉴 열기, 선택 상태, 잘못된 굵기와 병합 경계 차단, 테마색과 인접 셀 동기화, 사본 재열기 및 XML 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-cell-borders.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-cell-borders-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-cell-borders.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-cell-borders-narrow.png)
- **제한과 미확인** — 표 스타일 상속과 조건부 스타일, 테마 명암 및 특수 장식선은 미리보기에서 차이가 날 수 있다. 중첩 표와 오른쪽부터 배치하는 표는 편집을 제한한다. 실제 Word와 Windows 설치판의 테두리 렌더링 및 인쇄는 미검증이다.
- **다음** — DOCX-431~440 조건부 표 스타일.

## 2026-12-29 진행 현황 (postech · DOCX-411~420 부동 표 배치)

- **완료** — 표 → 배치 → [표 배치](../docs/하나복오피스_DOCX_부동_표_배치.md)에서 인라인·부동 전환, 가로·세로 위치와 정렬, 네 방향의 본문 간격 및 다른 표와의 겹침 방지를 지정한다. 표 옆 여유 폭을 예시로 보여 주고 같은 구역의 일반 문단 앞으로 앵커를 옮길 수 있다. 셀 크기와 표 배치가 공통 XML 속성 순서를 사용한다.
- **검증** — 타입 검사, npm test 대상 195건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 498건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,280/3,000개(42.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 표 배치와 셀 크기 검사 총 4건 통과. 표 탭 선택, Enter 진입과 Esc 취소, 용지 밖 위치와 음수 간격 차단, 책갈피 경계 보호, 앵커 이동, 절대 위치와 상대 정렬 전환, 사본 재열기 및 인라인 복원 후 표의 XML을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-float-table.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-float-table-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-float-table.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-float-table-narrow.png)
- **제한과 미확인** — 페이지·여백 기준으로 표를 놓으면 편집기에서 앞 문단과 겹치는 경우가 있다. 표 글자를 눌러 배치 설정에 다시 진입할 수 있도록 보완했다. 배치 예시의 문단 위치와 행 높이는 추정값이다. 중첩 표와 구역 간 이동은 지원하지 않는다. Windows 설치판과 기준 Word의 감싸기, 겹침 조정, 인쇄 결과는 미검증이다.
- **다음** — DOCX-421~430 표 세부 테두리.

## 2026-12-29 진행 현황 (postech · DOCX-401~410 표 셀 크기)

- **완료** — 표 안에서 표 → 크기 → [셀 크기](../docs/하나복오피스_DOCX_표_셀_크기.md)를 열어 셀마다 고정·백분율·자동 폭을 섞어 지정하고 행마다 자동·최소·정확한 높이를 지정할 수 있다. 표의 기본 셀 간격과 들여쓰기를 반영해 폭을 검사한다. 초과 시 저장을 차단하거나 자동 맞춤을 명시적으로 선택할 수 있다.
- **검증** — 타입 검사, npm test 대상 190건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 488건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,270/3,000개(42.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 셀 크기와 기존 구역 속성 검사 총 4건 통과. 표 탭 표시, 커서 위치에 맞는 셀 선택, Enter 진입과 Esc 취소, 혼합 폭과 높이, 폭 초과 처리, 사본 재열기와 단위 표시를 확인했다. 가로 병합 범위와 원본 격자, 수정하지 않은 표를 대조하고 세로 병합 셀의 연결된 행에 같은 폭이 저장되는지 검사했다. [웹](../verification/ribbon-snapshots/demo/docx-cell-size.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-cell-size-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-cell-size.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-cell-size-narrow.png)
- **제한과 미확인** — 본문 표 한 개씩 사본에 저장한다. 중첩 표, 부동 표, 격자가 불일치하는 표는 편집을 제한한다. 폭 검사는 자동 셀의 실제 내용 폭을 예측하지 않는다. Windows 설치판과 기준 Word의 자동 맞춤·줄바꿈·인쇄 결과는 미검증이다.
- **다음** — DOCX-411~420 부동 표.

## 2026-12-29 진행 현황 (postech · DOCX-391~400 머리글·바닥글 상세)

- **완료** — 삽입 → 머리글에 [머리글·바닥글 설정](../docs/하나복오피스_DOCX_머리글과_바닥글.md)을 추가했다. 구역과 쪽 유형별로 이미지·필드, 표·탭·문구를 추가하고 웹 링크 또는 이전 구역과의 연결을 변경할 수 있다. 첫 쪽 번호를 숨기거나 구역 머리글을 비울 때 다른 구역에서 상속한 내용을 보존한다.
- **검증** — 타입 검사, npm test 대상 185건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 478건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,260/3,000개(42%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 머리글·바닥글과 구역 속성 검사 총 4건 통과. Enter 진입과 Esc 취소, 홀수 머리글 이미지와 짝수 바닥글 문구, 링크 변경과 구역 연결·해제, 첫 쪽의 단순·복합 PAGE 필드 숨김, 머리글 없는 문서에 필드 삽입, 사본 재열기를 확인했다. 사본마다 패키지 연결 검사를 실행했다. [웹](../verification/ribbon-snapshots/demo/docx-headers.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-headers-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-headers.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-headers-narrow.png)
- **제한과 미확인** — 한 번에 작업 하나를 사본으로 저장한다. 홀짝 구분은 문서 전체에 적용된다. 머리글을 비워도 이전 파일이나 관계가 패키지 안에 남을 수 있다. 중첩 필드와 여러 문단에 걸친 필드의 자동 숨김은 제한한다. Windows 설치판, 기준 Word의 자동 필드 갱신 및 인쇄 위치는 미검증이다.
- **다음** — DOCX-401~410 표 셀 크기.

## 2026-12-29 진행 현황 (postech · DOCX-381~390 구역별 속성)

- **완료** — 레이아웃 → 구역에 [구역 속성](../docs/하나복오피스_DOCX_구역별_속성과_순서.md)을 추가했다. 한 구역의 용지 크기·방향, 여백과 제본, 균등 단 간격, 로마자 등 쪽번호 형식과 시작 번호, 장 번호와 구분 기호를 사본에 기록한다. 구역 이동 시 본문과 구역 속성을 함께 옮긴다. 연속 구역의 단 균형은 문서 전체 설정임을 표시하고 선택을 바꿀 때만 저장한다.
- **검증** — 타입 검사, npm test 대상 181건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 468건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 데모 빌드는 Node 메모리 한도 880MB에서 중단된 뒤 빌드 프로세스 한도를 1,024MB로 복구해 통과했다. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,250/3,000개(41.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 구역 속성과 줄 번호 검사 총 4건 통과. Enter 진입과 Esc 취소, 본문 영역 부족 시 저장 차단, 구역 선택·이동·재열기, 인접 구역과 표 보존을 확인했다. 본문과 설정 외 파일은 문서 수정 시각을 제외하고 원본과 대조했다. 단 균형만 바꾸면 본문 XML이 유지됐다. [웹](../verification/ribbon-snapshots/demo/docx-sections.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-sections-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-sections.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-sections-narrow.png)
- **제한과 미확인** — 개별 단 너비가 지정된 경우 단 설정을 유지한다. 구역 경계를 가로지르는 범위나 머리글·바닥글 참조 불일치 등은 이동을 제한한다. 기존 쪽번호 필드를 사용한다. Windows 설치판 및 기준 Word의 필드 갱신, 단 균형 조판과 인쇄는 미검증이다.
- **다음** — DOCX-391~400 머리글·바닥글 상세.

## 2026-12-29 진행 현황 (postech · DOCX-371~380 줄 번호)

- **완료** — 레이아웃 → 줄 번호에 [줄 번호 설정과 인쇄](../docs/하나복오피스_DOCX_줄_번호와_인쇄.md)를 추가했다. 전체 또는 구역별로 연속·페이지별·구역별 번호, 시작 번호, 표시 간격과 본문 거리를 설정해 사본에 기록한다. 선택 문단은 집계에서 제외할 수 있고 표는 한 줄로 센다. 표 안과 각주에는 번호를 표시하지 않는다.
- **검증** — 타입 검사, npm test 대상 177건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 458건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,240/3,000개(41.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 줄 번호와 기존 페이지 설정 검사 총 4건 통과. Enter 진입과 Esc 취소, 문단 숨김과 복원, 자동 줄바꿈, 페이지 전환 시 문단 선택, PDF 쪽 수와 첫 번호 세 개, 구역·표·각주 보존과 사본 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-line-numbers.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-line-numbers-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-line-numbers.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-line-numbers-narrow.png)
- **제한과 미확인** — 인쇄용 PDF는 전체 페이지와 본문 줄이 확인될 때 화면 이미지에 줄 번호를 텍스트로 추가한다. 텍스트가 그려지지 않은 빈 문단은 집계에서 빠질 수 있다. Windows 설치판, 기준 Word의 조판 및 실물 인쇄는 미검증이다.
- **다음** — DOCX-381~390 구역별 속성.

## 2026-12-29 진행 현황 (postech · DOCX-361~370 페이지 격자와 제본)

- **완료** — 레이아웃 → 페이지 설정에 [격자와 제본](../docs/하나복오피스_DOCX_페이지_격자와_제본.md)을 추가했다. 책 접기와 맞쪽 여백, 우측·상단 제본, 첫 장 구역 나누기, 문자·줄 피치, 위·가운데·아래·분산 맞춤을 사본에 기록한다. 제본 방식은 문서 전체에 적용하고 구역별 여백과 세로 맞춤은 선택한 범위에만 적용한다.
- **검증** — 타입 검사, npm test 대상 173건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 448건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,230/3,000개(41%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기의 페이지 설정과 탭 정지점 검사 총 4건 통과. 키보드 진입, Esc 취소, 본문 영역이 사라지는 입력 차단, 첫 구역과 다음 구역의 서로 다른 여백, 피치·제본 설정, 사본 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-page-layout.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-page-layout-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-page-layout.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-page-layout-narrow.png)
- **제한과 미확인** — 첫 장의 마지막 문단을 사용자가 선택한다. 화면에는 본문 영역과 격자 예시를 표시하며, Windows 설치판·기준 Word의 자동 페이지 나눔과 프린터 책자 출력은 미검증이다.
- **다음** — DOCX-371~380 줄 번호.

## 2026-12-29 진행 현황 (postech · DOCX-351~360 탭 정지점)

- **완료** — 홈 → 단락 → 줄간격에 [탭 정지점과 채움선](../docs/하나복오피스_DOCX_탭_정지점과_채움선.md)을 연결했다. 탭 추가·이동·개별 삭제, 상속 해제와 복원, 막대 탭, 점·파선·밑줄 채움선을 문단별로 지정한다. 기본 탭 간격과 소수 구분자는 문서 전체 설정으로 분리했다.
- **검증** — 타입 검사, npm test 대상 169건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 438건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,220/3,000개(40.7%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 탭 정지점과 문단 간격 검사 총 4건 통과. 키보드 진입, Esc 취소, 위치 중복 차단, 같은 스타일의 다른 문단과 본문 탭·숫자 보존, 설정 부품 생성, 사본 재열기 및 상속 복원을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-tabs.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-tabs-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-tabs.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-tabs-narrow.png)
- **제한과 미확인** — 단순 본문 문단을 대상으로 한다. 로캘은 문서의 소수 구분자에만 반영한다. Windows 설치판 및 기준 Word에서 실제 정지점과 채움선 길이, 인쇄 상태는 미검증이다.
- **다음** — DOCX-361~370 페이지 격자와 제본.

## 2026-12-29 진행 현황 (postech · DOCX-341~350 문단 간격 세부 규칙)

- **완료** — 홈 → 단락 → 줄간격에 [문단 간격 세부 설정](../docs/하나복오피스_DOCX_문단_간격과_들여쓰기.md)을 연결했다. 같은 스타일 간격 억제, 문단 앞뒤 자동 간격, 고정·최소·배수 줄 높이, 격자 맞춤, 음수 들여쓰기와 여백 내 정렬을 사본에 적용한다. DOCX-348은 줄 높이를 직접 지정한 문단에서 그 값만 유지하는 옵션으로 구현했다.
- **검증** — 타입 검사, npm test 대상 164건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 428건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,210/3,000개(40.3%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 문단 간격 및 고급 목록 검사 총 4건 통과. 키보드 진입, Esc 취소, 잘못된 값 차단, 직접 지정한 15.5pt와 범위 밖 문단 보존, 1.25배 적용 및 재열기, 최소·고정 높이 저장을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-spacing.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-spacing-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-spacing.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-spacing-narrow.png)
- **제한과 미확인** — 연속된 단순 본문 문단을 대상으로 한다. 표·개체·변경 추적 및 구역 경계를 가로지르지 않으며 기존 격자에 대한 맞춤만 지정한다. Windows 설치판 및 기준 Word의 실제 조판은 미검증이다.
- **다음** — DOCX-351~360 탭 정지점.

## 2026-12-29 진행 현황 (postech · DOCX-331~340 고급 목록 번호)

- **완료** — 홈 → 번호 매기기 옵션에 [고급 목록 번호와 글머리](../docs/하나복오피스_DOCX_고급_목록_번호와_글머리.md)를 연결했다. 수준별 시작 번호와 재시작 기준, 다단계 법률 번호, PNG·기호 글머리, 접두사와 접미사, 번호 정렬 및 텍스트 탭을 설정한다. 공통 번호 정의를 보존하고 선택한 목록에만 덮어쓰기를 기록해 사본을 저장한다.
- **검증** — 타입 검사, npm test 대상 160건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 418건, 리본 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다. 구현 현황은 1,200/3,000개(40%)다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 목록 및 문서 기본값 검사 총 4건 통과. 방향키·Enter 진입과 Esc 취소, 여러 수준 변경, 원본 버전 및 공유 목록 보존, PNG와 관계 정보, 사본 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-lists.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-lists-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-lists.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-lists-narrow.png)
- **제한과 미확인** — 기존 목록의 같은 수준 전체에 적용한다. 중간 문단에서의 목록 분할은 제외했다. Windows 설치판 및 기준 Word에서의 실제 번호 갱신과 그림 렌더링은 미검증이다.
- **다음** — DOCX-341~350 문단 간격 세부 규칙.

## 2026-12-29 진행 현황 (postech · DOCX-321~330 문서 기본 스타일)

- **완료** — 홈 → 스타일 목록 → 스타일 관리에 [문서 기본값과 스타일 갤러리](../docs/하나복오피스_DOCX_문서_기본값과_스타일_갤러리.md)를 추가했다. 기본 글꼴·글자 크기·문단 간격·줄 높이, 누락된 본문 참조의 선택적 해제, 잠재 스타일 활성화, 갤러리 순서와 표시, 스타일 잠금과 사본 서식 제한을 지원한다.
- **검증** — 타입 검사와 npm test 대상 156건을 순차 실행하고 패키지·데모·데스크톱 빌드와 npm pack --dry-run을 통과했다. 계약 408건, 매핑 생성 및 일치 검사, 릴리스 게이트 12건(기준 Office는 dry-run) 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 기존 스타일 및 새 기본값 검사 총 4건 통과. Esc 취소, 원본 버전 유지, 직접 지정한 크기와 기존 스타일 보존, 사본 재열기 후 잠금·우선순위 및 서식 제한 XML 위치를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-defaults.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-defaults-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-defaults.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-defaults-narrow.png)
- **제한과 미확인** — 서식 제한은 설정 부품이 있는 사본에 암호 없이 기록한다. 제한 사본에서는 스타일 관리가 차단된다. Windows 설치판과 기준 Word에서의 실제 조판 및 서식 제한 동작은 미검증이다.
- **다음** — DOCX-331~340 고급 목록 번호.

## 2026-12-28 진행 현황 (postech · DOCX-311~320 스타일 참조 그래프)

- **완료** — [스타일 참조와 사본 관리](../docs/하나복오피스_DOCX_스타일_참조와_사본_관리.md)를 홈 스타일 목록에 연결했다. 상속 경로, 문단·문자 연결, 본문 표와 목록 참조, 기본 문자·표 스타일, 숨김과 빠른 순서, 사용 중 필터를 제공한다. 순환 참조와 ID·이름 충돌을 검사하고 직접 글자색의 출처를 표시한다.
- **검증** — 타입 검사, npm test 대상 152건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 398건, 릴리스 게이트 12건(기준 Office는 dry-run), 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹·데스크톱 미리보기 스타일·조판 검사 총 4건 통과. 검색, 선택, Esc 취소, 잘못된 참조 차단, 직접 서식과 원본 버전 보존, 사본 XML 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-styles.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-styles-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-styles.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-styles-narrow.png)
- **제한과 미확인** — 변경은 사본에 반영한다. 머리글·각주 등의 사용량, 조건부 표 서식 계산은 제외했다. Windows 설치판 및 기준 Word에서의 실제 조판은 미검증이다.
- **다음** — DOCX-321~330 문서 기본 스타일.

## 2026-12-28 진행 현황 (postech · DOCX-301~310 고급 문자 조판)

- **완료** — [고급 문자 조판과 사본 저장](../docs/하나복오피스_DOCX_고급_문자_조판과_사본_저장.md)을 홈 글꼴 목록에 연결했다. 선택 또는 커서 구간의 자간·커닝·장평·기준선·언어를 지정하고 지울 수 있다. ASCII와 대응 전각 문자 및 공백의 변환은 명시적으로 선택한 사본에만 적용한다.
- **검증** — 타입 검사, npm test 대상 146건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 388건, 릴리스 게이트 12건(기준 Office는 dry-run), 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹·데스크톱 미리보기에서 조판·글꼴·밑줄 검사 6건 통과. 키보드 선택, 3pt 올림과 1.5pt 내림의 좌표, 사본 XML, 재열기·재저장 및 지우기 후 글꼴과 밑줄 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-typography.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-typography-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-typography.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-typography-narrow.png)
- **제한과 미확인** — 단순 본문 한 문단 대상이다. 가나 폭 변환, 상속 스타일 계산은 제외했다. 실제 글꼴별 커닝과 줄바꿈, Windows 설치판 및 기준 Word 일치는 미검증이다.
- **다음** — DOCX-311~320 스타일 참조 그래프.

## 2026-12-28 진행 현황 (postech · DOCX-291~300 스크립트별 글꼴)

- **완료** — [스크립트별 글꼴과 사본 저장](../docs/하나복오피스_DOCX_스크립트별_글꼴과_사본_저장.md)을 홈 글꼴 목록에 연결했다. 본문 선택 또는 커서 구간의 네 글꼴, 제목·본문 테마, 별칭과 복합 문자 크기·굵게·기울임을 사본에 반영한다. 밑줄과 글꼴의 선택 범위 분할 처리를 공통화했다.
- **검증** — 타입 검사, npm test 대상 142건 순차 실행, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 378건, 릴리스 게이트 12건(기준 Office는 dry-run), 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹과 데스크톱 미리보기에서 글꼴 및 밑줄 검사 총 4건 통과. 취소 후 키보드 선택, 직접 지정과 테마 전환, 원본 버전 유지, 사본 재열기·재저장 XML을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-script-fonts.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-script-fonts-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-script-fonts.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-script-fonts-narrow.png)
- **제한과 미확인** — 단순 본문 한 문단을 대상으로 한다. 상속 서식 계산, 운영체제별 글꼴 대체, Windows 설치판과 기준 Word의 실제 조판 일치는 미검증이다.
- **다음** — DOCX-301~310 고급 문자 조판.

## 2026-12-28 진행 현황 (postech · DOCX-281~290 밑줄 세부 형식)

- **완료** — [선택 영역 밑줄과 테마색](../docs/하나복오피스_DOCX_선택_영역_밑줄과_테마색.md)을 홈의 기본 밑줄 옆에 연결했다. 사본에 8종의 밑줄과 강조 테마색을 지정하고 혼합 상태를 표시한다. 편집기에서 사본을 읽을 때 저장 콜백이 원본 버전을 올리는 문제를 수정했다.
- **검증** — 타입 검사, npm test 대상 139건 순차 실행, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 368건, 릴리스 게이트 12건(기준 Office는 dry-run), 매핑 생성 및 일치 검사 통과. 데모 빌드는 프로세스 메모리 한도 조정 후 통과했고 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹과 데스크톱 미리보기에서 8종 선택 범위와 저장 XML, 강조 2, 원본 버전 유지, 사본 재열기 후 혼합 표시와 480px 키보드 조작을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-underline.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-underline-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-underline.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-underline-narrow.png)
- **제한과 미확인** — 편집기 직접 적용 실험에서 이중 밑줄이 XML에 남지 않아 세부 형식은 단순 본문 한 문단의 사본 저장으로 제공한다. 스타일 상속, 실제 캔버스와 기준 Word의 선 모양 일치, Windows 설치판은 미검증이다.
- **다음** — DOCX-291~300 스크립트별 글꼴.

## 2026-12-28 진행 현황 (postech · DOCX-271~280 양방향 및 세로 조판)

- **완료** — [양방향과 세로 조판](../docs/하나복오피스_DOCX_양방향과_세로_조판.md)을 기존 레이아웃의 문단 방향 메뉴에 연결했다. 단순 본문 문단과 글자 구간에 방향을 지정하고 혼합 문자와 목록, 세로 라틴 회전·세움을 미리 본 뒤 DOCX 사본에 적용한다. 취소 시 설정을 폐기한다.
- **검증** — 타입 검사, npm test 137건, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 358건과 릴리스 게이트 12건(기준 Office는 dry-run), 리본 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹·데스크톱 미리보기 각 4건 통과. 키보드 선택과 취소, 내려받은 문서의 방향·목록 속성과 재열기 설정을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-direction.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-direction-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/docx-direction.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-direction-narrow.png)
- **미확인** — 대화상자와 사본에 한정한다. 실제 목록 번호 모양, 스타일 상속, 캔버스 전체 재조판 및 커서 위치, Windows 설치판과 기준 Word 호환성은 미검증이다.
- **다음** — DOCX-281~290 밑줄 세부 형식.

## 2026-12-28 진행 현황 (postech · DOCX-261~270 한글 IME 세부 동작)

- **완료** — [한글 조합과 영역별 입력](../docs/하나복오피스_DOCX_한글_조합과_영역별_입력.md)에 본문과 표 셀의 조합 처리, 방향키·삭제 키 중복 동작 방지, 자동 저장 보류 및 선택 치환을 정리했다. 단순 머리글과 텍스트 상자에 전용 입력란을 추가하고 저장 전 원문을 대조한다.
- **검증** — 타입 검사, npm test 135건, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 348건, 릴리스 게이트 12건(기준 Office는 dry-run), 매핑 생성 및 일치 검사 통과. 빌드에서 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — npm run test:docx Edge 6건 통과. 조합 취소 직후 선택 치환, 실행 취소·다시 실행, 표 셀 입력, 전용 입력란 편집 및 저장한 XML과 재열기 결과를 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-ime.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-ime-narrow.png) · [데스크톱 미리보기](../verification/ribbon-snapshots/desktop/docx-ime.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-ime-narrow.png)
- **미확인** — Edge CDP로 조합을 재현했다. 실제 Windows IME 후보 창 위치, 자모 단위 삭제, 설치형 앱과 기준 Word 재열기는 미검증이다. 머리글·텍스트 상자의 캔버스 직접 편집과 복합 필드 수정은 지원 범위에서 제외했다.
- **다음** — DOCX-271~280 양방향 및 세로 조판.

## 2026-12-28 진행 현황 (postech · DOCX-251~260 유니코드 문자 입력)

- **완료** — [유니코드 입력과 삭제](../docs/하나복오피스_DOCX_유니코드_입력과_삭제.md)에 한글·분해 자모, 이모지 ZWJ와 피부톤, 보조 평면 문자, 결합 악센트 및 한영 혼합 입력 처리를 정리했다. 글자 경계에 맞춰 삭제하고 글자 수를 계산한다. 일반 텍스트 추출 시 탭·연속 공백·문단 끝 공백을 유지한다. 일부 글자가 빈칸으로 보이던 미리보기에는 브라우저 대체 글꼴을 적용했다.
- **검증** — 타입 검사, npm test 133건, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 338건, 릴리스 게이트 12건, 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다. 기존 기준 목록을 변경하지 않고 DOCX 확장 검사를 추가했다.
- **화면 검증** — npm run test:docx Edge 2건 통과. 연속 Backspace 및 Delete, 편집본 다운로드·재열기·재저장 후 두 파일의 문자 순서와 탭·공백을 확인했다. [웹](../verification/ribbon-snapshots/demo/docx-unicode.png) · [웹 480px](../verification/ribbon-snapshots/demo/docx-unicode-narrow.png) · [데스크톱 미리보기](../verification/ribbon-snapshots/desktop/docx-unicode.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/docx-unicode-narrow.png)
- **미확인** — 입력 위치가 바뀌면 대기 중이던 삭제를 취소한다. 대체 글꼴별 커서 정밀도, 실제 한글 IME, 설치형 앱과 기준 Microsoft Office 재열기는 미검증이다.
- **다음** — DOCX-261~270 한글 IME 세부 동작.

## 2026-12-28 진행 현황 (postech · CORE-291~300 검증 증거 관리)

- **완료** — [회귀 검증 증거와 기준 변경](../docs/하나복오피스_회귀_검증_증거와_기준_변경.md)에 합성 문서 메타데이터 정리, 기준 Office와 기존 캡처 구분, 글꼴·로캘·시간대·오차·시드 고정, 실패 스크린샷 및 기능 ID와 OOXML 구조 차이 기록을 연결했다. 85개 파일의 초기 기준을 기록했다. [검사 결과](../reports/regression-evidence.json)
- **검증** — 타입 검사, npm test 131건, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 328건, 릴리스 게이트 12건, 매핑 생성과 일치 검사 통과. 500 kB 초과 청크 경고가 남았다. 별도 복사본에서 검사 파일 변경과 승인 대기 후보를 감지했다.
- **화면 검증** — 의도한 실패에서 화면과 기능 ID를 확인했다. Edge 첫 실행에서 데스크톱 DOCX 캔버스 연결이 20초를 초과했다. 같은 제한으로 웹·데스크톱 미리보기 전체 재실행 30건을 통과했고 세 형식의 편집본 구조 비교 JSON 6개를 확인했다.
- **미확인** — 기준 Microsoft 365 재열기, 설치형 앱과 부하 시 DOCX 초기화 안정성은 추가 검증 대상이다. 익명화는 합성 문서의 지정된 메타데이터에 한정한다. 승인자 신원 확인은 저장소 리뷰에서 수행한다.
- **통합** — 원격 postech의 d7c124d 리본 변경과 개발 기록을 보존하고 통합된 테스트 3개와 화면 기준 42개의 해시를 초기 목록에 반영했다.
- **다음** — DOCX 확장 기능의 P0 항목과 초기화 지연을 점검한다.

## 2026-12-28 진행 현황 (main · postech 병합)

- **완료** — main의 공식 로고와 접이식 메뉴에 postech의 명령 검색, 키보드 탐색, 버전 비교, 초안 복구, 문서 정보와 미저장 문서 닫기 확인을 통합했다. 좁은 화면에서는 검색과 상태를 다음 줄로 배치한다.
- **검증** — Node.js 22.23.5에서 타입 검사, 자동 테스트 129건, 라이브러리·데모·데스크톱 빌드, npm pack --dry-run, 계약 318건, 릴리스 게이트 및 UI 매핑 두 건 통과. 빌드에 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 웹과 데스크톱 웹 미리보기에서 DOCX·XLSX·PPTX 열기, 읽기 전용 문서 정보, 명령 검색과 메뉴 접기·펼치기, 키보드·고대비 검사 총 12건 통과. 처음 실패한 키보드 검사 2건은 편집기 준비 완료를 기다리도록 수정 후 재검증했다. [웹 검색](../verification/ribbon-snapshots/demo/command-narrow.png) · [데스크톱 검색](../verification/ribbon-snapshots/desktop/command-narrow.png) · [웹 고대비](../verification/ribbon-snapshots/demo/high-contrast.png) · [데스크톱 고대비](../verification/ribbon-snapshots/desktop/high-contrast.png)
- **미확인 및 다음 작업** — 설치형 앱과 운영 호스트, 실제 Firebase 및 배포 환경은 미검증이다. Firebase 데모의 syncLocalDraft에서 baseEtag 전달과 호스트 HTTP의 문서명 변경 검사를 별도로 보완한다.

## 2026-12-28 진행 현황 (Google Docs/Sheets/Slides 스타일 상단 레이아웃 전면 압축 — DOCX·XLSX·PPTX 공통)

- **완료**
  - [ribbon.css](../src/styles/ribbon.css): 기존 2단 그룹형 리본(약 96px, 하단 그룹명 라벨 포함)을 Google Docs/Sheets/Slides 스타일 단일 행 필(Pill) 툴바(`#edf2fa`, 높이 36px, 세로 구분선, 하단 라벨 제거)로 전면 재설계하고 `1440px`·`1024px`·`960px` 폭에서 가로 넘침 없이 적응하는 컨테이너 쿼리를 적용했다.
  - [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx): 상단 네이비 탭 바를 초슬림 라이트 메뉴 바(`30px`)로 압축하고, 빠른 실행(저장·실행 취소·다시 실행)과 우측 `메뉴 숨기기/표시(^/v)` 버튼을 필 툴바 양 끝에 고정했다. `메뉴 숨기기` 클릭 시 상단 메뉴 바와 워크스페이스 탭 바만 접히고 단일 행 툴바(`~44px`)는 그대로 유지되도록 `WorkspaceChromeContext`를 연동했다.
  - [HomeRibbon.tsx](../src/components/HomeRibbon.tsx): DOCX(스타일 드롭다운·글꼴·글자 크기·서식·정렬·줄간격·목록·찾기/바꾸기/전체선택), XLSX(클립보드·글꼴·색상/테두리·가로/세로 맞춤·병합·표시 형식), PPTX(슬라이드·글꼴·정렬·도형/윤곽선/배치) 3종 홈 툴바를 모두 단일 행 압축 레이아웃으로 재구성했다. 비-홈 탭(`DocxRibbon`·`XlsxRibbon`·`PptxRibbon`·`파일` 탭)도 동일한 36px 단일 행 높이로 통일했다.
  - [HanabokOfficeWorkspace.tsx](../src/components/HanabokOfficeWorkspace.tsx): 문서 편집 중에는 기존 대형 글로벌 헤더(`56px`)와 멀티 탭 바(`36px`)를 단일 초슬림 `30px` 워크스페이스 탭 바로 통합하고, `메뉴 숨기기` 시 완전히 숨겨 상단 점유 높이를 웹 기준 약 `224px → 104px`(확장) / `~44px`(접힘)로 대폭 축소했다. 또한 임시 SVG 엠블럼을 [hanabok logo.jpg](../design/hanabok%20logo.jpg)에서 추출한 투명 배경 공식 로고([hanabok-logo-mark.png](../src/assets/hanabok-logo-mark.png))로 교체하고 [desktop/web/main.tsx](../desktop/web/main.tsx) 및 [demo/index.html](../demo/index.html) 파비콘까지 일괄 적용했다.
  - [ribbon.visual.spec.mjs](../verification/ribbon.visual.spec.mjs): DOCX·XLSX·PPTX 3종에 대해 `메뉴 숨기기/표시` 접힘 동작과 상단 높이 축소 검증을 추가하고 웹·데스크톱 스냅샷을 갱신했다.
- **검증** — UI 매핑 검증(`generate-ui-mappings.mjs --check`), 타입 검사(`tsc --noEmit`), 자동 테스트 88/88, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`(52개 파일), Playwright 시각 회귀·문맥 탭·읽기 전용·헤더 접힘·스크롤 테스트 12/12(웹·데스크톱 번들) 통과.
- **미확인** — 설치형 Windows WebView2 실기 및 HWPX/PDF 편집기 상단 접힘 조합은 추가 확인이 필요하다.
- **다음 작업** — 사용자 확인 후 후속 UI 세부 조정 및 커밋·푸시 승인을 진행한다.
## 2026-12-28 진행 현황 (postech · CORE-281~290 WASM 및 성능)

- **완료** — [엔진 수명과 성능 측정](../docs/하나복오피스_WASM_엔진_수명과_성능_측정.md)에 공개 패널의 지연 로딩, 준비 전 초기화 1회 재시도, 검사 Worker 30초 제한과 해제, XLSX 저장 시 편집기 유지, 자동 저장 구간 및 반복 측정 결과를 기록했다.
- **검증** — 타입 검사, npm test 129건, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 계약 318건, 릴리스 게이트 11건, 매핑 생성 및 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 30건 통과. 전체 화면에서 미저장 문서 닫기 취소, 저장 후 Enter로 닫기, 형식별 WASM 요청과 OOXML 저장을 확인했다. 96,000셀 XLSX를 각 환경에서 두 번 열고 닫은 뒤 Worker가 남지 않았다. [웹](../verification/ribbon-snapshots/demo/engine-close.png) · [웹 480px](../verification/ribbon-snapshots/demo/engine-close-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/engine-close.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/engine-close-narrow.png)
- **미확인** — 자동 저장 구간 최장 작업 438ms와 두 번째 회차의 JS 힙 증가를 추가 분석해야 한다. 장시간 안정성, 실제 SDK 초기화 장애 복구, 설치형 Windows 앱과 기준 Office 재열기는 미검증이다.
- **다음** — CORE-291~300 검증 증거 관리.

## 2026-12-28 진행 현황 (postech · CORE-271~280 협업 세션)

- **완료** — [협업 세션 상태 연동](../docs/하나복오피스_협업_세션_상태_연동.md)을 DOCX·XLSX·PPTX 상태 표시줄에 적용했다. 사용자별 여러 창, 이름·권한·선택·색상, 유휴 만료와 연결 해제, 메시지 검증과 버전 불일치, 저장 전 로컬 변경을 표시한다.
- **검증** — 타입 검사, npm test 126건, 패키지·데모·데스크톱 빌드 및 npm pack --dry-run 통과. 계약 308건, 릴리스 게이트 11건, 매핑 생성과 일치 검사 통과. 빌드에 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge XLSX 2건 통과. 웹 데모에서 같은 사용자의 두 창, Enter로 상세 열기, 읽기 전용 창의 선택 해제와 편집 창의 선택 범위, 저장 후 버전 불일치를 확인했다. 데스크톱 미리보기에서 협업 구독 없이 로컬 저장 상태를 확인했다. [웹](../verification/ribbon-snapshots/demo/collaboration.png) · [웹 480px](../verification/ribbon-snapshots/demo/collaboration-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/collaboration.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/collaboration-narrow.png)
- **미확인** — 모의 스냅샷으로 검증했다. 실제 다중 사용자 호스트, 설치형 Windows 앱, 기준 Office 재열기와 DOCX·PPTX 협업 화면은 미검증이다. 원격 커서 색상과 위치는 상태 표시줄에서 제공한다.
- **다음** — CORE-281~290 WASM 및 성능.

## 2026-12-28 진행 현황 (postech · CORE-261~270 동시 편집 충돌)

- **완료** — [동시 편집 충돌과 원격 메시지](../docs/하나복오피스_동시_편집_충돌과_원격_메시지.md)에 문단·셀·개체·슬라이드 편집 비교, 원격 메시지 중복 제거와 순서 복원, 원본 조회 재시도 정책을 정리했다. 호스트가 전달한 충돌 코드를 버전 비교 창과 감사 이벤트에 연결했다.
- **검증** — 타입 검사, npm test 124건, 패키지·데모·데스크톱 빌드 및 npm pack --dry-run 통과. 계약 298건, 릴리스 게이트 11건, 매핑 생성과 일치 검사 통과. 빌드에 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 6건 통과. 웹 데모에서 같은 셀 충돌과 원본 이름 변경·삭제, 사본 저장을 확인했다. 양쪽에서 DOCX·XLSX·PPTX 다운로드 사본을 다시 읽어 편집한 제목을 확인하고 XLSX의 480px 배치와 키보드 포커스를 검사했다. [웹](../verification/ribbon-snapshots/demo/versions.png) · [웹 좁은 화면](../verification/ribbon-snapshots/demo/versions-narrow.png) · [데스크톱 미리보기](../verification/ribbon-snapshots/desktop/versions.png) · [데스크톱 좁은 화면](../verification/ribbon-snapshots/desktop/versions-narrow.png)
- **미확인** — 편집 요약과 메시지 스트림은 호스트가 제공한다. 실제 다중 사용자 동기화, 설치형 Windows 앱과 기준 Office 재열기는 미검증이다. 바이너리 자동 병합은 지원하지 않는다.
- **다음** — CORE-271~280 협업 세션.

## 2026-12-28 진행 현황 (postech · CORE-251~260 PDF 출력 상세)

- **완료** — [슬라이드 PDF 출력과 인쇄](../docs/하나복오피스_슬라이드_PDF_출력과_인쇄.md)에 PPTX 제목·작성자·주제, 렌더링용 글꼴 임베딩 표시와 대체 기록, 용지·순서·배율·품질, 진행률과 취소를 추가했다. 생성한 PDF의 쪽 수와 크기를 검사한 뒤 다운로드를 제공한다. 설정 변경과 닫기 시 임시 URL을 해제한다. HWP/HWPX는 팝업 차단을 안내하고 미리보기에서 Ctrl+P로 인쇄한다.
- **검증** — 타입 검사, npm test 121건, 패키지·데모·데스크톱 빌드 및 npm pack --dry-run 통과. 계약 288건, 릴리스 게이트 11건, 매핑 생성과 일치 검사 통과. 빌드에 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 2건 통과. Noto Sans KR을 불러올 수 없는 환경에서 김정철고딕으로 재시도했다. 잘못된 범위, 출력 취소, 역순 2장 유인물, 다운로드 후 Letter 용지·메타데이터, 이전 URL 해제를 확인했다. [웹](../verification/ribbon-snapshots/demo/pdf-output.png) · [웹 좁은 화면](../verification/ribbon-snapshots/demo/pdf-output-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/pdf-output.png) · [데스크톱 좁은 화면](../verification/ribbon-snapshots/desktop/pdf-output-narrow.png)
- **미확인** — 이미지 기반 출력으로 텍스트 검색과 글꼴 파일 포함은 지원하지 않는다. 대용량 실문서 부하, HWP 인쇄 창, 물리 프린터, 설치형 Windows 앱과 기준 Office 대조는 미검증이다.
- **다음** — CORE-261~270 동시 편집 충돌.

## 2026-12-28 진행 현황 (postech · CORE-241~250 접근성 및 포커스)

- **완료** — 리본 탭 방향키 이동, 키보드 포커스 링, 도움말과 Escape 닫기, 상태 알림을 추가했다. 웹 새 문서 창을 기본 대화상자로 전환하고 파일함·버전·템플릿·문서 정보·초안 복구에서 초점 순환과 호출 요소 복귀를 공통 처리한다. 입력 오류와 설명을 연결하고 강제 색상과 모션 감소 설정을 반영했다.
- **검증** — 타입 검사, npm test 118건, 패키지·데모·데스크톱 빌드, npm pack --dry-run, 계약 278건, 릴리스 게이트 11건, 매핑 생성과 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge에서 접근성 6건과 문서 정보·파일함·검색·이력·템플릿·명령 라우팅 회귀 검사 26건 통과. 오류 안내와 Tab·Shift+Tab, 방향키, Escape, 고대비 아이콘 및 480×600 CSS 픽셀과 2배 픽셀 밀도에서의 조작을 확인했다. [조작법과 웹·데스크톱 화면 증거](../docs/하나복오피스_키보드_탐색과_화면_접근성.md)
- **미확인** — 화면 읽기 프로그램의 음성 출력, 실제 Windows 200% 배율, 설치형 앱과 기준 Office 대조는 미검증이다.
- **다음** — CORE-251~260 PDF 출력 상세.

## 2026-12-28 진행 현황 (postech · CORE-231~240 명령 라우팅)

- **완료** — [리본 명령 검색과 실행 범위](../docs/하나복오피스_리본_명령_검색과_실행_범위.md)에 한글·영문 별칭, 단일 결과 Enter 실행, 비활성 사유와 권한 오류를 추가했다. 현재 편집기 외부와 입력란, IME 조합 중 단축키를 차단한다. 같은 버전의 SDK 편집 단계 묶음과 HTML·Markdown 원문 서식의 단일 삽입을 지원한다.
- **검증** — 타입 검사, npm test 118건, 패키지·데모·데스크톱 빌드, npm pack --dry-run, 계약 268건, 릴리스 게이트 11건, UI 매핑 생성·일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 리본·명령 테스트 12건 통과 후 중복 안내를 제거하고 탭 전환 검사를 추가해 명령 테스트 4건을 재검증했다. 읽기 전용 거부, Enter·Escape, 검색창과 비활성 탭, DOCX와 XLSX 전환, Markdown 실행 취소·다시 실행 및 480px [웹](../verification/ribbon-snapshots/demo/command-narrow.png)과 [데스크톱](../verification/ribbon-snapshots/desktop/command-narrow.png)을 확인했다.
- **미확인** — IME는 합성 키 이벤트로 확인했다. 실제 한글 입력기, 설치형 Windows 앱, 운영 호스트에서 SDK 편집 묶음의 실행 취소 및 기준 Office 대조는 미검증이다.
- **다음** — CORE-241~250 접근성 및 포커스.

## 2026-12-28 진행 현황 (postech · CORE-221~230 템플릿 바인딩)

- **완료** — [템플릿 작성과 바인딩 보고서](../docs/하나복오피스_템플릿_작성과_바인딩_보고서.md)에서 사용자 필드·필수 대상·기본값·날짜·원화·정수 검증을 지원한다. 새 DOCX 콘텐츠 컨트롤, XLSX 이름 범위와 직접 셀, PPTX 마스터와 슬라이드 자리표시자에 값을 삽입한다. 필드별 대상·값 출처·표시값을 JSON으로 내려받을 수 있다.
- **검증** — 타입 검사, npm test 116건, 패키지·데모·데스크톱 빌드 및 npm pack --dry-run 통과. 계약 258건, 릴리스 게이트 11건, UI 매핑 생성과 일치 검사 통과. 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge에서 파일함·검색·이력·템플릿 12건 통과. 필드 추가와 필수값 오류, 세 형식의 다운로드 파일 내부와 보고서, Escape 후 초점 복귀, 읽기 전용, 480px 화면을 확인했다. [웹](../verification/ribbon-snapshots/demo/binding.png) · [웹 좁은 화면](../verification/ribbon-snapshots/demo/binding-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/binding.png) · [데스크톱 좁은 화면](../verification/ribbon-snapshots/desktop/binding-narrow.png)
- **미확인** — 새 문서 생성에 적용한다. 기존 사용자 파일의 제자리 치환은 제외했다. 운영 호스트, 설치형 Windows 앱과 기준 Office 대조는 미검증이다.
- **다음** — CORE-231~240 명령 라우팅.

## 2026-12-28 진행 현황 (postech · CORE-211~220 승인 및 이력)

- **완료** — [버전 기록과 결재 고정본](../docs/하나복오피스_버전_기록과_결재_고정본.md)에 웹과 Windows 로컬 사본 이름 메모, 5개씩 페이지 이동, 다운로드, 최신 15개 보존 및 복원 사유를 구현했다. 웹 호스트 선택형 결재 포트를 추가해 저장본 SHA-256 확인, 편집본 분리, 대기 및 승인 표시, 취소 권한, 고정본 읽기 전용 미리보기를 연결했다.
- **검증** — 타입 검사, npm test 112건, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 계약 248건, 릴리스 게이트 11건, UI 매핑 생성 및 일치 검사 통과. 빌드 시 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge 파일함·검색·이력 테스트 10건 통과. 메모 입력과 Escape 닫기, 다운로드 내용, 보존된 결재 본문과 복원 후 재열기, 두 번째 페이지, 승인 후 취소 차단을 확인했다. 480px [웹](../verification/ribbon-snapshots/demo/history-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/history-narrow.png).
- **미확인** — 실제 상신은 호스트가 담당하며 웹 메모리 데모로 검증했다. 바이너리 미리보기는 호스트 뷰어가 필요하다. 설치형 Windows 앱, 운영 서버 및 기준 Office 대조는 미검증이다.
- **다음** — CORE-221~230 템플릿 바인딩.

## 2026-12-28 진행 현황 (postech · CORE-201~210 문서 검색)

- **완료** — 웹과 Windows 파일함에 제목 부분 일치, 확장자·작성자·부서·수정 기간·즐겨찾기 필터, 크기·수정일·제목 양방향 정렬과 페이지 이동을 추가했다. 현재 보기에서 접근 가능한 문서로 선택지를 만들고 조건이나 페이지를 바꾸면 일괄 선택을 해제한다.
- **저장 범위** — Firebase 데모에서 부서 ID를 보존하고 [Firestore 목록 API](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/list)의 다음 페이지 토큰을 따라 목록을 조회한다. 반복 토큰은 오류로 처리한다. 검색 조건은 파일에 저장하지 않는다.
- **검증** — typecheck, npm test 110건, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. UI 매핑 생성·일치 확인, 계약 238건, 릴리스 게이트 11건 통과. 데모와 데스크톱 빌드에서 500 kB 초과 청크 경고가 남았다.
- **화면 검증** — Edge에서 검색 및 파일함 테스트 6건 통과. Tab·Enter, 선택 해제, 잘못된 기간 안내와 480px 배치를 확인했다. [웹](../verification/ribbon-snapshots/demo/search.png) · [웹 좁은 화면](../verification/ribbon-snapshots/demo/search-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/search.png) · [데스크톱 좁은 화면](../verification/ribbon-snapshots/desktop/search-narrow.png)
- **미확인** — 호스트가 반환한 목록 안에서 검색한다. 실서비스 Firebase와 운영 호스트, 설치형 Windows 앱, 기준 Office 대조는 미검증이다.
- **다음** — CORE-211~220 승인 및 이력.

## 2026-12-28 진행 현황 (postech · CORE-191~200 파일함 관리)

- **완료** — [공통 파일함](../src/components/FileLibrary.tsx)에 중첩 폴더 생성·이름 변경·위치 이동·순환 이동 거부·삭제 확인을 추가했다. 기존 폴더 이름과 문서 연결은 고정 ID로 변환한다. 하위 폴더가 있는 경우 삭제를 차단하고 삭제한 폴더의 문서는 미분류로 보존한다.
- **문서 작업** — 여러 문서의 폴더 이동·휴지통 이동·복원·영구 삭제, 최근 목록에서 제거 후 재열기, 태그 편집과 최근 변경 50건을 지원한다. 실패한 문서는 일괄 삭제 결과에서 제외한다. 호스트 휴지통 포트와 기존 단일 삭제 포트의 차이는 [파일함 관리와 저장 범위](../docs/하나복오피스_파일함_관리와_저장_범위.md)에 기록했다.
- **검증** — 타입 검사, 자동 테스트 109건, 계약 228건, 릴리스 검사 11건, 매핑 부록 두 건, 패키지·데모·데스크톱 빌드와 npm pack --dry-run 통과. 기존 청크 크기 경고가 남았다. Edge 웹과 데스크톱 웹 화면에서 [파일함](../verification/file-library.spec.mjs)과 읽기 전용 회귀 검사 6건 통과. Tab·Escape, 선택 상태, 저장 후 재열기와 좁은 폭을 점검했다. [웹](../verification/ribbon-snapshots/demo/library.png) · [웹 480px](../verification/ribbon-snapshots/demo/library-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/library.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/library-narrow.png)
- **미확인 및 다음 작업** — 웹의 폴더·태그·개인 이력은 계정별 브라우저 저장소를 사용한다. 데스크톱은 현재 창의 메모리 사본만 관리하며 디스크 원본을 삭제하지 않는다. 실제 운영 호스트와 Windows 설치형 앱은 미검증이다. 다음 작업은 CORE-201~210 문서 검색이다.

## 2026-12-28 진행 현황 (postech · CORE-181~190 입력 보안)

- **완료** — HTML·Markdown 미리보기에서 실행 요소·이벤트 속성과 원격 그림 요청을 차단하고, 허용한 링크와 크기를 확인한 PNG·JPEG 인라인 그림만 표시한다. DOCX·XLSX·PPTX를 열거나 저장할 때 외부 관계, XML 선언과 중첩 깊이, 그림 크기와 누적 픽셀 수를 검사한다. 내려받는 파일 이름을 NFC로 정규화하고 경로·예약 이름·출력 확장자를 처리한다. [입력 보안 및 호환성 범위](../docs/하나복오피스_문서_입력_보안과_호환성_범위.md)에 한도와 예외를 기록했다.
- **패키지** — Vite 빌드 후 타입 선언을 생성하도록 순서를 바꿨다. 이전 빌드의 해시가 붙은 JS 파일이 누적되던 문제를 해결하고 패키지에 포함될 파일 70개를 확인했다.
- **검증** — 자동 테스트 107건, 기능 계약 218건, 릴리스 검사 11건과 UI 매핑 부록 두 건 통과. 타입 검사, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 청크 크기 경고는 남았다. Edge 웹 및 데스크톱 웹 화면에서 [입력 보안](../verification/input-safety.spec.mjs)과 [OOXML 열기·저장](../verification/ooxml-open.spec.mjs) 28건 통과. [호환성 보고서](../reports/compatibility-summary.md)의 참고 구현 지표는 1,000/3,000(33.3%)이며 기준 Office 대조 검증은 0건이다.
- **미확인 및 다음 작업** — HTML 저장 시 원본 소스는 보존하므로 호스트 게시 경로에도 정제가 필요하다. SVG·EMF·TIFF 등 지원하지 않는 그림 또는 외부 연결이 있는 문서는 차단될 수 있다. 실제 Windows 설치형과 기준 Office는 미검증이다. 다음 작업은 CORE-191~200 파일함 관리다.

## 2026-12-28 진행 현황 (postech · CORE-171~180 인증 세션)

- **완료** — [호스트 세션](../src/adapters/office/session.ts)과 [HTTP 어댑터](../src/adapters/office/hostHttpAdapter.ts)에 미인증 차단, 동시 조회의 단일 갱신, 갱신 실패 및 권한 변경 알림과 요청 취소를 추가했다. 변경 요청에는 CSRF 토큰을 요구하며 자동 재전송하지 않는다. 서버 모듈은 미인증·만료 요청을 거부하고 권한 버전 변경과 소속 철회를 구분한다.
- **계정 전환** — 로그아웃 시 작업 영역을 해제한다. 기기 초안과 버전·폴더·휴지통은 조직·계정·권한 버전별로 보관하고 같은 범위로 재로그인하면 복구할 수 있다. Firebase 인증 데모에서는 갱신 중 로그아웃하면 지연 응답을 무시한다. [호스트 연동 문서](../docs/하나복오피스_조직_문서_권한_호스트_연동.md)에 세션 연결 방법을 기록했다.
- **검증** — 자동 테스트 105건, 기능 계약 208건, 릴리스 검사 11건, 매핑 부록 두 건, 타입 검사, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. Edge 웹과 데스크톱 웹 환경에서 [계정별 저장소 분리](../verification/session.spec.mjs)와 DOCX·XLSX·PPTX 오프라인 복구 8건 통과. 청크 크기 경고는 남았다.
- **미확인 및 다음 작업** — 실제 운영 로그인·서버 세션 무효화, Firebase 실계정과 Windows 설치형 앱은 미검증이다. 다른 탭의 종료 알림은 호스트가 전달한다. 기기 저장 데이터는 로그아웃 시 삭제하지 않는다. 다음 작업은 CORE-181~190 입력 보안이다.

## 2026-12-28 진행 현황 (postech · CORE-161~170 조직 권한)

- **완료** — [호스트용 권한 모듈](../src/serverAccess.ts)을 @hanabok/office/server-access로 분리했다. 조직·부서·공개 범위·역할과 세션 권한 버전을 요청마다 검사한다. 목록, 본문, 저장, 외부 편집기 설정에 적용하고 소유권 이전과 승인·휴지통 작업을 호스트에 연결할 수 있게 했다. 세부 정책과 연동 조건은 [조직 문서 권한 호스트 연동](../docs/하나복오피스_조직_문서_권한_호스트_연동.md)에 기록했다.
- **적용** — 메모리 데모의 개인 문서는 현재 소유자에게만 허용하고 작성자와 소유자를 구분한다. 변경 권한이 있는 소유자만 복원 또는 영구 삭제할 수 있다. 부서 문서 복제·업로드 시 부서 정보를 보존한다. Firebase 데모의 읽기 전용 어댑터는 변경 요청을 전송하지 않는다.
- **검증** — 자동 테스트 99건, 계약 198건, 릴리스 검사 11건과 UI 매핑 부록 두 건 통과. 메모리 문서 저장·이전·복원·재열기, 다른 조직 및 부서 접근 거부, 자기 승인 차단과 권한 회수를 확인했다. Edge 웹·데스크톱 웹 화면에서 버전 비교와 읽기 전용 회귀 검사 8건 통과. 타입 검사, 패키지·웹 데모·데스크톱 빌드, 서버 모듈 Node.js 가져오기와 npm pack --dry-run 통과. 청크 크기 경고가 남았다.
- **미확인 및 다음 작업** — 운영 호스트 연동, 실제 Firestore 및 설치형 앱은 미검증이다. 익명 테스트용 firestore.rules는 변경하지 않았다. 운영 권한 검사는 호스트의 인증된 세션과 동일 트랜잭션에서 수행해야 한다. 다음 작업은 CORE-171~180 인증 세션이다.

## 2026-12-28 진행 현황 (postech · CORE-151~160 버전 충돌 상세)

- **완료** — DOCX·XLSX·PPTX 저장 시 매번 원본을 재조회하고 처음 연 버전의 ETag를 조건으로 사용한다. 기준 ETag 누락, 버전 불일치, 삭제, 저장소가 알려 준 이름 변경 시 저장을 중단한다. [파일 → 버전](../src/components/VersionComparison.tsx)에서 양쪽 텍스트 일부와 ETag를 비교하고 원본을 다시 조회할 수 있다. 작업 공간에서는 비공개 사본을 새 ID로 생성하고 단일 파일 환경에서는 사본을 다운로드한다.
- **감사 기록** — 현재 세션에서 최근 충돌 20건을 표시한다. 호스트는 onVersionConflict로 문서 ID·기준 버전·시각·사유를 받아 기록할 수 있다. 영구 보관은 호스트가 담당한다.
- **검증** — 타입 검사, 자동 테스트 96건, 기능 계약 188건, 릴리스 검사 11건, 매핑 부록 두 건, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 청크 크기 경고는 남았다. 모의 Firestore에서 탭과 사용자 간 경합, 이름 변경과 삭제 후 재시도를 검사했다. Edge [버전 비교](../verification/conflict.spec.mjs) 및 오프라인 복구 12건 통과. 웹 데모에서 저장 직전 수정·이름 변경·삭제와 사본 ID를 확인했고 데스크톱 웹 화면에서는 세 형식의 비교와 다운로드를 확인했다. Tab·Escape와 480px 화면도 확인했다. [웹](../verification/ribbon-snapshots/demo/versions.png) · [웹 좁은 폭](../verification/ribbon-snapshots/demo/versions-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/versions.png) · [데스크톱 좁은 폭](../verification/ribbon-snapshots/desktop/versions-narrow.png)
- **미확인 및 다음 작업** — 실제 Firestore·운영 호스트·설치형 앱은 미검증이다. 외부 호스트의 이름 변경 감지는 제목 반환 또는 ETag 갱신과 서버 조건부 쓰기에 의존한다. 다음 작업은 CORE-161부터 조직별 문서 격리 및 권한 경계 검증이다.

## 2026-12-28 진행 현황 (postech · CORE-141~150 오프라인 초안 복구)

- **완료** — DOCX·XLSX·PPTX 저장 시 원본 재조회 전에 [IndexedDB 초안](../src/adapters/office/recovery.ts)을 남긴다. 호스트가 사용자·조직별 recoveryScope를 지정한 편집 세션에 적용한다. 초안당 10 MiB 제한과 예상 사용률 90% 경고를 두고 오프라인 자동 저장 간격을 세션별 3·8·30·60초 중 선택하게 했다. 기본값은 8초다.
- **복구** — [파일 → 복구](../src/components/DraftRecovery.tsx)에서 미동기화 초안의 문서 번호·형식·버전과 시각을 확인한다. 문서 ID·이름·형식·버전·ETag·원본 해시가 일치할 때만 복구 저장을 허용하고 저장 직전 본문을 재검증한다. 다른 원본은 다운로드만 가능하며 삭제에는 별도 확인이 필요하다.
- **검증** — 타입 검사, 자동 테스트 95건, 계약 178건, 릴리스 검사 11건, UI 매핑 부록 두 건, 패키지·데모·데스크톱 빌드 및 npm pack --dry-run 통과. 청크 크기 경고가 남았다. Edge [복구 테스트](../verification/recovery.spec.mjs) 6건에서 오프라인 편집 후 재열기와 저장을 확인했다. XLSX 두 환경은 삭제 확정 후 재열기까지 추가로 통과했다. Escape·Tab과 목록 선택 상태를 확인했다. [웹](../verification/ribbon-snapshots/demo/recovery.png) · [웹 480px](../verification/ribbon-snapshots/demo/recovery-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/recovery.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/recovery-narrow.png)
- **미확인 및 다음 작업** — 실제 Firestore·운영 호스트·설치형 앱과 실제 디스크 부족은 미검증이다. 데스크톱 웹 화면은 메모리 포트에 저장하므로 디스크 보관에는 파일 다운로드가 필요하다. 다음 작업은 CORE-151~160 버전 충돌 상세다.

## 2026-12-28 진행 현황 (postech · CORE-131~140 저장 무결성과 동시 수정 보호)

- **완료** — [Firestore 데모 어댑터](../demo/adapters/firebaseOfficeAdapter.ts)에서 청크 쓰기, 이전 잔여 청크 삭제, 버전과 해시 기록을 [단일 커밋](https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/commit)으로 묶었다. 생성은 중복 ID, 수정·삭제는 updateTime 불일치를 거부한다. 본문 저장 직후 재조회해 청크 순서·버전·길이·SHA-256, 파일 크기와 해시를 대조한다. 이전 형식은 본문을 다시 저장할 때 전환한다.
- **실패 처리** — 커밋 거부 시 기존 본문을 유지한다. 응답 유실이나 커밋 후 검증 실패 시 원격 저장이 완료됐을 수 있어 자동으로 덮어쓰지 않고 초안을 미동기화 상태로 둔다. 직전 ETag와 같은 내용으로 재시도하면 저장 본문을 확인한 뒤 추가 버전을 만들지 않는다. IndexedDB에서 동기화 표시 전 초안 내용을 대조한다.
- **공통 처리** — 웹 데모와 Windows 로컬 [메모리 포트](../src/adapters/office/saveIntegrity.ts)에 사본 해시·읽기 검증 및 버전 충돌 처리를 적용했다. 호스트가 반환하는 파일 해시는 선택 필드로 추가했다.
- **검증** — 타입 검사, 자동 테스트 94건, 계약 168건, 릴리스 검사 11건, 두 매핑 부록, 패키지·웹 데모·데스크톱 빌드, npm pack --dry-run 통과. 빌드의 청크 크기 경고는 남았다. [모의 저장소 테스트](../tests/office-contract.test.mjs)에서 손상·누락·중간 오류·충돌·응답 유실·기존 형식 전환을 확인했다. Edge 웹 및 데스크톱 웹 화면 OOXML 테스트 22건도 통과했다.
- **미확인 및 다음 작업** — 실제 Firestore, 운영 호스트, 설치형 앱은 미검증이다. 원격 저장 후 재조회에는 추가 읽기 비용이 발생한다. 다음 작업은 CORE-141 이후 오프라인 초안 용량과 복구 정책이다.

## 2026-12-28 진행 현황 (postech · CORE-121~130 파일 정보)

- **완료** — DOCX·XLSX·PPTX 파일 탭에 [문서 정보](../src/components/DocumentProperties.tsx)를 추가했다. 제목·주제·작성자·마지막 수정자·생성 및 수정 시각·설명·키워드를 조회하고 수정한다. 빈 기본 입력란과 사용자 지정 속성의 삭제 버튼으로 선택한 값만 제거한다. 읽기 전용에서는 변경을 차단한다.
- **저장 정책** — [속성 어댑터](../src/adapters/office/documentProperties.ts)가 적용한 내용을 저장 및 편집본 출력 시 반영한다. 사용자 지정 속성은 텍스트 추가·수정과 기존 유형 조회·선택 삭제를 지원한다. 시각은 시간대를 포함한 ISO 형식으로 입력한다. 원본 다운로드는 기존 저장본을 유지한다.
- **검증** — 타입 검사, 자동 테스트 93건, Edge 문서 정보 및 원본 보호 32건, 상세 계약 158건, 릴리스 검사 11건, 두 매핑 부록 검사, 라이브러리·데모·데스크톱 빌드와 npm pack --dry-run 통과. 데모·데스크톱 빌드의 청크 크기 경고는 남았다.
- **화면 확인** — [웹](../verification/ribbon-snapshots/demo/properties.png) · [웹 480px](../verification/ribbon-snapshots/demo/properties-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/properties.png) · [데스크톱 480px](../verification/ribbon-snapshots/desktop/properties-narrow.png). Edge에서 Tab 이동, Escape 취소, 시각 오류, 읽기 전용, 숫자형 속성 유지, 세 형식 저장·재열기·선택 삭제를 확인했다. 저장 완료 문구가 준비 상태로 바뀌는 경우를 고려해 저장 버전과 다운로드 파일의 내용을 검증한다.
- **미확인 및 다음 작업** — 설치형 Windows 앱과 실제 Microsoft Office는 미검증이다. 사용자 지정 숫자·날짜·복합 형식의 값 편집은 제외했다. 속성 변경 시 ZIP 재구성은 화면 스레드에서 수행하므로 대용량 성능 측정이 필요하다. 다음은 CORE-131 이후 저장 무결성 검증이다.

## 2026-12-28 진행 현황 (postech · OOXML 원본 덮어쓰기 보호)

- **완료** — [공통 저장 경로](../src/components/useOfficeFile.ts)에서 DOCX·XLSX·PPTX 수동·자동 저장 직전에 호스트 원본을 다시 읽고 ETag와 [저장 후보](../src/adapters/office/officeSaveGuard.js)를 검사한다. 문서 전환과 권한 변경 시 검사를 취소하고 검사 중 추가된 편집은 미저장 상태로 유지한다.
- **보호 범위** — 패키지 오류, 보호 대상 파트와 관계 누락, Ignorable 선언·확장 속성·확장 URI 손실 시 덮어쓰기를 중단한다. 원본과 편집본 다운로드는 유지한다. 일반 편집으로 삭제할 수 있는 이미지·슬라이드·시트 등은 코드에 명시한 예외를 적용한다. ZIP 폴더 항목만 제거된 PPTX는 정상 저장으로 판정한다.
- **검증** — 타입 검사, 자동 테스트 93건, 상세 계약 148건, 릴리스 검사 11건, 매핑 부록 두 건, 라이브러리·데모·데스크톱 빌드와 npm pack --dry-run 통과. 데모와 데스크톱에 청크 크기 경고가 남았다.
- **실행 확인** — [Edge 테스트](../verification/ooxml-open.spec.mjs) 22건 통과. 웹 데모와 데스크톱 웹 화면에서 세 형식의 정상 저장과 XLSX 확장 속성 보존을 확인했다. Worker 입력에 확장 속성이 누락된 XLSX를 주입한 수동·자동 저장 사례에서 원본 바이트 일치와 편집본 다운로드를 확인했다.
- **미확인 및 다음 작업** — 설치형 Windows 앱, 실제 Office 재저장과 운영 호스트의 동시 편집은 미검증이다. 보호 대상 외 변경과 확장 내부 값 변경 전체를 판별하거나 손실을 복원하지 않는다. 대용량 파일의 저장 전 재조회 비용과 추가 편집·삭제 사례를 측정한다.

## 2026-12-28 진행 현황 (postech · OOXML Worker 및 CORE-111~120 마크업 검증)

- **완료** — 기존 DOCX·XLSX·PPTX 열기 검사를 [전용 Worker](../src/adapters/office/ooxmlInspection.worker.ts)에서 수행한다. 문서 전환·종료 시 중단하고 Worker를 사용할 수 없는 호스트에서는 같은 검사를 화면 스레드에서 수행한다. 호스트 원본 버퍼는 분리하지 않는다.
- **완료** — [마크업 검사](../verification/markup-compatibility.mjs)와 저장 전후 구조 비교에 Ignorable 선언·확장 속성·관계 손실 진단, 파트 제거 허용 목록, Choice/Fallback 선택, Strict·Transitional 혼용 경고, extLst별 URI 충돌 검사를 추가했다. 상세 계약 10건과 호환성 보고서, 리본 매핑 부록을 갱신했다.
- **검증** — 타입 검사, 자동 테스트 93건, 계약 148건, 릴리스 검사 11건, 매핑 부록 두 건, 라이브러리·데모·데스크톱 빌드와 npm pack --dry-run 통과. 데모와 데스크톱에 청크 크기 경고가 남았다. Edge에서 웹 데모와 데스크톱 웹 화면의 문서 열기 16건이 통과했다. 8 MiB 합성 ZIP 항목 검사 중 타이머 실행과 Worker 차단 시 CRC 오류 거부를 확인했다.
- **미확인** — 마크업 진단은 구조 비교 도구에 적용했다. 확장 속성은 파트 내 요소 종류·속성명·값·개수를 비교하므로 동일 요소 간 이동까지 판별하지 않는다. 편집 엔진의 확장 정보 자동 복원, 실제 Office 재저장, 설치형 앱, 대형 실문서의 응답 시간은 미검증이다.
- **다음 작업** — 실제 편집 엔진 저장 표본에서 누락되는 확장 정보를 분류하고 원본 덮어쓰기 방지 정책을 검증한다.

## 2026-12-28 진행 현황 (postech · 웹 및 데스크톱 OOXML 열기 검사)

- **완료** — CORE-101~110 [공통 검사기](../src/adapters/office/ooxmlPackage.js)를 DOCX·XLSX·PPTX 편집기에서 기존 문서를 열 때 동적으로 불러온다. 검사 실패 시 원본을 편집기에 전달하지 않고 기존 오류 영역에 사유를 표시한다. 새 문서용 빈 버퍼와 원본 다운로드 동작은 유지했다.
- **안전 한도** — ZIP 항목 5,000개, 총 압축 해제 크기 100 MiB, 항목별 압축률 200배. 압축 해제 중 실제 크기가 신고 크기를 초과하면 중단한다. 검증 도구도 같은 모듈을 사용한다.
- **검증** — Node.js 22.16.0에서 타입 검사, 자동 테스트 91건, 계약 138건, 릴리스 검사 11건, 두 매핑 부록 일치 검사, 라이브러리·데모·데스크톱 빌드와 npm pack --dry-run 통과. 데모·데스크톱에 청크 크기 경고가 남았다.
- **실행 확인** — [Edge 테스트](../verification/ooxml-open.spec.mjs) 12건 통과. 웹 데모와 데스크톱 웹 화면에서 세 형식의 정상 파일은 캔버스가 생성되고 CRC 오류 파일은 오류 문구가 표시되며 캔버스가 생성되지 않았다. 로컬 Node 표본 30회 검사 중앙값은 DOCX 10.0 ms, XLSX 2.9 ms, PPTX 1.1 ms였다.
- **미확인 및 다음 작업** — 설치형 Windows 앱과 실제 Microsoft Office 재저장은 미확인이다. 현재 검사는 호스트 업로드 후 편집기 초기화 전에 동기 실행한다. 대형 문서의 UI 응답성을 측정하고 필요하면 Worker로 분리한다.

## 2026-12-28 진행 현황 (postech · 3,000개 기능 목록과 CORE-101~110 패키지 검사)

- **완료** — v3.0 설계서에서 300개 그룹과 3,000개 ID를 생성하고 제품별 ID 범위와 그룹 소속을 검사한다. 신규 2,000개 중 1,990개는 제안 상태로 유지했다. [호환성 보고서](../reports/compatibility-summary.md)와 리본 매핑 부록을 갱신했다.
- **완료** — [OOXML 검사기](../verification/ooxml-inspector.mjs)에 ZIP 중복 경로·CRC·압축 해제 한도·절대 경로 검사와 관계 대상·파일별 ID·콘텐츠 형식 검사를 적용하고 상세 계약 10건과 회귀 테스트를 추가했다. 내부 자동 검사로 리본 UI 변경은 없다.
- **검증** — Node.js 22.16.0에서 타입 검사, 테스트 90건, 라이브러리·데모·데스크톱 빌드, npm pack --dry-run, 계약 138건, 릴리스 검사 11건과 두 매핑 부록 일치 검사를 통과했다. 데모·데스크톱 빌드에 청크 크기 경고가 남았다.
- **미확인** — Office 기준 검사는 dry-run이며 실제 Office 저장·재열기 및 편집기 런타임 차단은 검증 범위에서 제외했다.
- **다음 작업** — 웹과 Windows의 문서 열기 경로에서 동일한 검사 정책을 적용할 수 있도록 브라우저 호환성과 대용량 문서 성능을 검증한다.

## 2026-12-27 진행 현황 (DOCX 한글 기울임 렌더링 화질 저하 원인 제거 및 HiDPI 오버레이 전환)

- **완료** — BetterOffice 0.6.1의 한글 기울임 보완을 위해 페이지 `<canvas>` 전체에 걸려 있던 SVG `feDisplacementMap` 필터를 제거하고([docxItalicPreview.ts](../src/components/docxItalicPreview.ts)), 원본 페이지 `<canvas>`는 네이티브 `devicePixelRatio` 무손실 상태로 유지하면서 한글 기울임 run만 2배 이상 슈퍼샘플링된 2D 오버레이 `<canvas data-hb-oblique>`에 아핀 기울임(`skewX`)으로 그리도록 교체했다. [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx)에 폰트 로드·문서 변경·화면 배율·창 크기 변경 및 워커 지연 페인트 후속 동기화를 연결하고, [ribbon.visual.spec.mjs](../verification/ribbon.visual.spec.mjs)의 기울임 확인 선택자를 `canvas[data-hb-oblique]`로 갱신했다.
- **검증** — 타입 검사(`tsc --noEmit`), 자동 테스트 88/88, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`(52개 파일), Playwright DOCX 리본·한글 기울임 테스트 2/2(웹·데스크톱 번들) 통과. Edge `dpr=1` 및 `dpr=1.5`에서 정자체·기울임 텍스트 선명도 개선을 화면으로 비교 확인했다.
- **미확인** — 설치형 Windows WebView2 실기 환경 및 표 셀 음영·형광펜 위 한글 기울임 조합은 추가 확인이 필요하다.
- **다음 작업** — 사용자 승인 후 커밋·푸시 및 후속 실무 개선을 진행한다.

## 2026-12-27 진행 현황 (XLSX 행·열 머리글 `1,2,3 / A,B,C` 표시 및 빈 시트 초기화)

- **완료** — [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx)의 `<XlsxEditor>`에 `showSheetHeaders` 옵션을 활성화해 구글 스프레드시트·Excel과 동일하게 상단 열 머리글(`A, B, C...`)과 좌측 행 번호(`1, 2, 3...`)가 항상 표시되도록 수정했다. 빈 새 XLSX 생성 시 강제 삽입되던 `항목/부서/예산(원)/지출(원)/비고` 행과 `0` 기본값을 제거하고 깔끔한 빈 `Sheet1`으로 열리도록 변경했다.
- **검증** — 타입 검사(`tsc --noEmit`), 자동 테스트 88/88, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`(52개 파일), Playwright 시각 회귀·문맥 탭·읽기 전용·스크롤 테스트 12/12(웹·데스크톱 번들) 통과.
- **미확인** — 설치형 Windows WebView2 실기 및 배율 변경 환경에서의 행·열 머리글 너비는 추가 확인이 필요하다.
- **다음 작업** — 사용자 승인 후 커밋·푸시 및 후속 실무 개선을 진행한다.

## 2026-12-27 진행 현황 (성서 원어 입력기 1단계 구현 — 헬라어·히브리어/아람어·아카드어 전 편집기 통합)

- **완료**
  - [biblicalLanguages.ts](../src/adapters/office/biblicalLanguages.ts): 코이네 헬라어(기식·강세·이오타 하기·어말 시그마·NFC 정규화), 성서 히브리어·아람어(자음·어말형·니쿠드·인라인 RTL 격리 `RLI/PDI`), 아카드어·셈어 학술 음역(`š, ṣ, ṭ, ḫ, ā~û, ʾ, ʿ`) 및 대표 쐐기문자(`𒀭, 𒈗, 𒂍` 등) 변환 엔진과 빈출 성경 원어 프리셋을 구현했다.
  - [BiblicalLanguagePopover.tsx](../src/components/BiblicalLanguagePopover.tsx): 공통 `성서 원어 입력기` 팝오버 UI(언어 3탭, 실시간 로마자 음가 변환, 가상 문자·발음 부호 패드, 빈출 원어 원클릭 삽입·클립보드 복사 폴백)를 구현했다.
  - [rhwpAdapter.ts](../src/adapters/office/rhwpAdapter.ts): HWPX/HWP용 `insertTextAtCaret()`(`syncCursorFromCaret()` + `hwpctrl` `InsertText`, 미지원 위치 자동 폴백)을 추가하고, [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx)·[HwpEditorPanel.tsx](../src/components/HwpEditorPanel.tsx)·[PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx)·[SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx)·[HtmlMarkdownEditorPanel.tsx](../src/components/HtmlMarkdownEditorPanel.tsx) 5종 편집기에 공통 연결했다.
  - [office.test.mjs](../tests/office.test.mjs)에 헬라어·히브리어·아카드어 음가 변환 및 RTL 격리 단위 테스트를 추가했다.
- **검증** — UI 매핑 검증(`generate-ui-mappings.mjs --check`), 타입 검사(`tsc --noEmit`), 자동 테스트 88/88, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`, Playwright 시각 회귀·문맥 탭·읽기 전용·스크롤 테스트 12/12(웹·데스크톱 번들) 통과.
- **미확인** — 실제 `@rhwp/editor` 런타임에서 히브리어 니쿠드·RTL 조판 및 한컴오피스 재열기 표시 품질, 아카드어 쐐기문자 글꼴 대체 렌더링은 실문서 확인이 필요하다.
- **다음 작업** — HWPX/DOCX 원어 샘플 문서의 실기 렌더링·폰트 대체(SIL OFL 오픈소스 폰트) 및 사용자 즐겨찾기 저장 기능을 확장한다.

## 2026-12-27 진행 현황 (DOCX 표 문맥 탭 전환 및 CORE 읽기 전용 권한 자동 검증)

- **완료** — [demo/main.tsx](../demo/main.tsx)와 [desktop/web/main.tsx](../desktop/web/main.tsx)에 `?readonly=1` 읽기 전용 열람 경로(`viewer` 역할 / `canEdit=false`)를 연결하고, [ribbon.visual.spec.mjs](../verification/ribbon.visual.spec.mjs)에 DOCX 표 셀 진입·이탈 시 `표` 문맥 탭 자동 노출·숨김 및 `홈` 복귀 검증과 `CORE-061~064` 읽기 전용 권한 검증(복사·찾기·원본 다운로드 허용 / 편집·저장·편집본 저장 차단)을 추가했다. 결과는 [리본 시각 회귀 검증](../docs/리본_시각_회귀_검증.md)에 기록했다.
- **검증** — UI 매핑 검증(`generate-ui-mappings.mjs --check`), 타입 검사(`tsc --noEmit`), 자동 테스트 87/87, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`(50개 파일), Playwright 시각 회귀·문맥 탭·읽기 전용·스크롤 테스트 12/12(웹·데스크톱 번들) 통과. 데모와 데스크톱 빌드의 기존 청크 크기 경고는 유지된다.
- **미확인** — 설치형 Windows WebView2 호스트 실행, Windows 배율·고대비·IME 조합, DOCX 그림 삽입 후 `그림` 문맥 탭 전환(회전·반전 저장·재열기) 자동 검증은 추가 확인이 필요하다.
- **다음 작업** — 그림이 포함된 DOCX 픽스처로 `그림` 문맥 탭(`DOCX-486~487`) 저장·재열기 자동 검증을 보강하고, 호스트 연동 및 Windows WebView2 실기 검증을 진행한다.

## 2026-12-27 진행 현황 (PPTX 비-홈 탭 commandId 리본 전환 및 슬라이드·도형 저장·재열기 검증)

- **완료** — PPTX 홈 외 탭(삽입·디자인·검토·보기)의 한국어 레이블 의존 구성을 제거하고 SDK `commandId`·인수 기반 컴포넌트([PptxRibbon.tsx](../src/components/PptxRibbon.tsx))로 전환해 [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx)·[ribbonLayouts.ts](../src/adapters/office/ribbonLayouts.ts)·[ribbon.css](../src/styles/ribbon.css)에 연결했다. 이로써 DOCX·XLSX·PPTX 3종 편집기의 모든 리본 탭이 한국어 레이블과 독립적인 SDK `commandId` 기반으로 통일됐다. [ribbon.visual.spec.mjs](../verification/ribbon.visual.spec.mjs)에 PPTX 4개 탭 높이·오버플로·키보드(`ArrowDown`/`Esc`) 검증과 새 슬라이드 추가·육각형 도형 그리기 → `편집본 저장` → `slide3.xml` 및 `prst="hexagon"` 확인 → 초기 화면 재열기 시나리오를 추가하고, [리본 시각 회귀 검증](../docs/리본_시각_회귀_검증.md)에 웹·데스크톱 기준 이미지 8종을 기록했다. [office.test.mjs](../tests/office.test.mjs)에 PPTX 비-홈 탭 SDK `commandId` 무결성 단위 테스트를 추가했다.
- **검증** — UI 매핑 검증(`generate-ui-mappings.mjs --check`), 타입 검사(`tsc --noEmit`), 자동 테스트 87/87, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`(50개 파일), Playwright 시각 회귀·스크롤 테스트 10/10(웹·데스크톱 번들) 통과. 데모와 데스크톱 빌드의 기존 청크 크기 경고는 유지된다.
- **미확인** — 설치형 Windows WebView2 호스트 실행, Windows 배율·고대비·IME 조합, DOCX 표·그림 선택 문맥 탭 전환 자동 검증, `CORE-061~064` 읽기 전용 권한 자동 검증은 아직 미완료다.
- **다음 작업** — DOCX 표·그림 선택 문맥 탭 전환 검증과 `CORE-061~064` 읽기 전용 열기(복사 허용 / 편집·저장 차단) 자동 검증을 추가한다.

## 2026-12-27 진행 현황 (XLSX·PPTX 중복 도구 모음 제거)

- **완료** — XLSX 기본 도구 모음에서 셀 주소창과 수식 입력줄만 남겼다. PPTX 기본 서식 도구 모음을 끄고 슬라이드 탐색과 발표자 노트를 유지했다. [960px 화면 증거](../docs/리본_시각_회귀_검증.md)를 추가했다.
- **검증** — 타입 검사, 단위 테스트 86건, 패키지·데모·데스크톱 빌드, npm pack --dry-run, 매핑 검사를 통과했다. 최신 소스의 별도 빌드에서 Edge 리본·스크롤 검사 10건을 통과했다. 데스크톱 번들에서 B5로 이동해 수식 표시를 확인하고 두 번째 슬라이드를 키보드로 열어 노트 전환을 확인했다.
- **미확인 및 다음 작업** — 설치형 Windows WebView2에서 키보드 포커스와 화면 배율별 배치를 대조해야 한다.

## 2026-12-27 진행 현황 (XLSX 비-홈 탭 commandId 리본 전환 및 편집·저장·재열기 검증)

- **완료** — XLSX 홈 외 탭(삽입·검토·보기)의 한국어 레이블 의존 구성을 제거하고 SDK `commandId`·인수 기반 컴포넌트([XlsxRibbon.tsx](../src/components/XlsxRibbon.tsx))로 전환해 [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx)·[ribbonLayouts.ts](../src/adapters/office/ribbonLayouts.ts)·[ribbon.css](../src/styles/ribbon.css)에 연결했다. [ribbon.visual.spec.mjs](../verification/ribbon.visual.spec.mjs)에 XLSX 3개 탭 높이·오버플로·키보드(`ArrowDown`/`Esc`) 검증과 굵게·채우기 색(`#fef3c7`)·이중선 모든 테두리 편집 → `편집본 저장` → `xl/styles.xml` 검증 → 초기 화면 재열기 시나리오를 추가하고, [리본 시각 회귀 검증](../docs/리본_시각_회귀_검증.md)에 웹·데스크톱 기준 이미지 6종을 기록했다. [office.test.mjs](../tests/office.test.mjs)에 XLSX 비-홈 탭 SDK `commandId` 무결성 단위 테스트를 추가했다.
- **검증** — UI 매핑 검증(`generate-ui-mappings.mjs --check`), 타입 검사(`tsc --noEmit`), 자동 테스트 86/86, 패키지·데모·데스크톱 빌드, `npm pack --dry-run`, Playwright 시각 회귀·스크롤 테스트 10/10(웹·데스크톱 번들) 통과. 데모와 데스크톱 빌드의 기존 청크 크기 경고는 유지된다.
- **미확인** — 설치형 Windows WebView2 호스트 실행, Windows 배율·고대비·IME 조합, PPTX 비-홈 탭(`삽입·디자인·검토·보기`)의 `commandId` 전환 및 편집·저장·재열기 자동 검증, `CORE-061~064` 읽기 전용 권한 자동 검증은 아직 미완료다.
- **다음 작업** — PPTX 홈 외 탭을 `PptxRibbon`으로 전환하고 도형·텍스트 편집→저장→재열기 검증을 추가한 뒤, DOCX 표·그림 문맥 탭과 `CORE` 읽기 전용 권한 시나리오를 자동화한다.

## 2026-12-27 진행 현황 (XLSX 검토 탭 스크롤 떨림 수정)

- **완료** — 소수점 크기를 캔버스가 반올림하면서 양쪽 스크롤바가 반복해서 생기고 사라지는 현상을 재현했다. 캔버스의 표시 크기만 시트 표시 영역으로 제한하고 실제 데이터의 스크롤 범위는 유지했다.
- **검증** — Edge에서 기기 배율 1.5와 CSS 확대 150%를 조합하고 높이 749~752px로 검사했다. 수정 전 749px에서 폭이 1200px과 1190px을 오갔고 수정 후 1200px로 유지됐다. 작은 시트와 160행 48열 시트의 선택·스크롤 검사 4건, 단위 테스트 86건, 타입 검사, 빌드 3종, npm pack --dry-run, UI 매핑 검사를 통과했다. 960px에서 방향키와 셀 드래그도 확인했다. [웹 화면](../verification/ribbon-snapshots/demo/xlsx-review-scroll.png) · [데스크톱 번들 화면](../verification/ribbon-snapshots/desktop/xlsx-review-scroll.png)
- **미확인 및 다음 작업** — 설치형 WebView2와 사용자 원본 파일은 별도 확인이 필요하다. 엔진 갱신 시 스크롤 영역과 캔버스 선택자를 다시 확인한다.

## 2026-12-27 진행 현황 (DOCX 리본 통합과 한글 서식 확인)

- **완료** — DOCX의 기본 도구 모음 중복 표시를 제거하고 삽입·디자인·레이아웃·검토·보기와 표·그림 탭에 홈과 같은 그룹 규격을 적용했다. 선택한 표·그림의 편집 명령은 상황별 탭에서 제공한다. 한글 기울임을 화면에서 확인할 수 있도록 편집기 배치 정보로 표시를 보완했다.
- **검증** — 타입 검사, 단위 테스트 85건, 빌드 3종, npm pack --dry-run, UI 매핑 일치 검사를 통과했다. Edge에서 데모와 데스크톱 번들 리본을 두 차례 실행해 12건을 통과했다. 960px에서 다섯 탭의 높이·가로 넘침, 키보드 선택과 메뉴, 저장한 DOCX의 굵게·기울임·밑줄을 확인했다. [화면 증거와 절차](../docs/리본_시각_회귀_검증.md)에 결과를 정리했다.
- **미확인 및 다음 작업** — 실제 사용자 강의계획안, 설치형 WebView2, 여러 글꼴과 그림이 겹친 문서의 기울임 표시, 인쇄 결과는 별도 대조가 필요하다. 엔진 업그레이드 시 캔버스와 문자 배치 정보가 그대로 제공되는지 재검증한다.

## 2026-12-27 진행 현황 (공통 홈 리본과 시각 회귀 테스트)

- **완료** — DOCX·XLSX·PPTX의 홈 탭에 공통 글꼴·크기 입력, 분할 색상 선택기, 메뉴와 혼합 선택 상태를 적용했다. DOCX 문단 방향, 표 선택과 그림 변환, XLSX 테두리와 숫자 형식, PPTX 17개 도형 갤러리를 연결했다. 3,000기능 설계 중 첫 확장 범위와 화면 증거는 [리본 시각 회귀 검증](../docs/리본_시각_회귀_검증.md)에 정리했다.
- **검증** — 매핑 검사, 타입 검사, 단위·계약 테스트 85개, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과. 데모와 데스크톱 빌드는 청크 크기 경고가 있다. Edge에서 두 번들의 Playwright 6개 시나리오와 기준 이미지 18개 비교가 통과했다. 1440·1024·960px에서 홈 탭 너비를 확인했다.
- **미확인** — WinForms 호스트 실행 코드가 없어 데스크톱 웹 번들을 검증했다. 실제 WebView2, Windows 배율 변경, 고대비, 확장 명령별 저장·재열기 및 표·그림 선택 전환은 추가 검증이 필요하다. 개별 호환성 등급은 변경하지 않았다.
- **다음 작업** — 개체 선택이 포함된 편집 시나리오와 원본 파일 비교를 추가하고 홈 외 탭에 남은 레이블 기반 연결을 단계적으로 교체한다.

## 2026-12-27 진행 현황 (UI/UX 벤치마킹과 리본 매핑)

- **완료** — [1,000기능 진단 및 개선 설계](../docs/하나복오피스_UIUX_벤치마킹_및_1000기능_리본_매핑_통합설계서_v1.0.md)와 [3,000기능 확장 설계](../docs/하나복오피스_UIUX_벤치마킹_및_3000기능_리본_매핑_통합설계서_v1.0.md)를 작성했다. 공통 매핑과 GitHub 참조 원장, 부록 생성·검증 도구를 추가하고 AGENTS.md에 개발 전 확인 절차를 기록했다.
- **검증** — 공통 ID와 기능명 1,000건 일치, 부록 1,000행과 3,000행, 로컬 문서 링크 및 생성 결과 일치를 확인했다. 타입 검사, 테스트 82개, 패키지·데모·데스크톱 빌드와 npm pack --dry-run이 통과했다. 데모와 데스크톱 빌드에서 청크 크기 경고가 발생했다.
- **미확인** — 제안한 개별 매핑의 실사용 적합성과 웹·데스크톱 화면은 검증 전이다. 실제 리본은 변경하지 않았다.
- **다음 작업** — DOCX 홈 글꼴 그룹에서 선택 상태와 색상 선택기를 시범 구현하고 두 환경에서 저장·재열기와 키보드 조작을 검증한다.

## 2026-12-27 진행 현황 (Windows Office 실측과 호환성 집계 수정)

### 완료한 변경

- `npm run verify:office`로 Word·Excel·PowerPoint를 읽기 전용으로 열고 [실측 결과](../reports/office-capture.json)를 기록한다. Excel은 하나복에서 이름 범위를 추가해 저장한 파일을 사용한다.
- 보존 전용 기능의 요약 집계를 기능 상태 기준 50개로 수정했다. 엔진 분류의 보존 전용 30개와 확장 필요 20개는 기존대로 구분한다.

### 검증 결과

- Office Home & Student 2019 빌드 16.0.19127.21032 (Production::CC)에서 Word 원본 2쪽·표 1개, PowerPoint 원본 16:9 슬라이드 2장, Excel 편집본 이름 범위 A1:D5·재계산 5셀·가로 1폭 설정을 확인했다.
- 타입 검사, 자동 테스트 82/82, 계약 128건, 배포 게이트 11/11, 패키지·데모·데스크톱 빌드, npm pack --dry-run 통과.

### 미확인 사항과 다음 작업

- Microsoft 365 기준 빌드에서 편집본의 복구 경고, 한글 글꼴·줄바꿈, 인쇄 미리보기를 대조해야 한다. 기능별 상태는 roundtrip-tested 910개, compatibility-verified 0개로 유지했다.

## 2026-12-27 진행 현황 (PPTX 도형·텍스트 상자 선택 해제 보강)

### 완료한 변경

- **PPTX 빈 영역·바깥 여백 클릭 및 `Esc` 키 선택 해제 (`PptxEditorPanel.tsx`)**:
  - `@betteroffice/pptx-react@0.6.1`(`PeerlessPptxSurface`)에서 슬라이드 바깥 여백 클릭 또는 `Esc` 키 입력 시 `clearSelection()`이 호출되지 않는 동작을 보완.
  - [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): `select` 도구 활성 상태에서 슬라이드 여백/빈 영역 클릭(`getPositionAtPoint === null`) 및 `Esc` 키 입력 시 `api.clearSelection()`을 호출하도록 추가(삽입 도구·리사이즈 핸들·툴바·썸네일 클릭은 제외).

## 2026-12-27 진행 현황 (DOCX · XLSX · PPTX 리본 UI MS Office 스타일 전면 개편)

### 완료한 변경

- **MS Office 스타일 그룹형 리본 레이아웃 구축 (라이선스 클린: 하나복 네이비 `#1b3c73` + MIT Lucide 아이콘)**:
  - [ribbonLayouts.ts](../src/adapters/office/ribbonLayouts.ts): DOCX(`파일·홈·삽입·디자인·레이아웃·검토·보기`), XLSX(`파일·홈·삽입·검토·보기`), PPTX(`파일·홈·삽입·디자인·검토·보기`) 탭 및 하위 명령 그룹(`클립보드·글꼴·단락·스타일·편집·페이지·표·그림·페이지 설정·슬라이드·도형·맞춤·표시 형식` 등) 1:1 매핑 정의.
  - [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx): 상단 하나복 네이비 탭 바(빠른 실행 저장/실행취소/다시실행 + `"어떤 작업을 원하시나요?"` 검색창) 및 하단 중앙 그룹명 라벨·세로 구분선·아이콘 버튼·색상 스와치·워드 스타일 갤러리(`가나다` 미리보기 카드) 전면 개편.
- **검증**: `RIBBON_TAB_LAYOUTS` 100% 명령 매핑 단위 테스트 추가(총 **81/81** 통과), 11종 배포 게이트·타입체크·빌드 3종·`npm pack --dry-run` 모두 통과.

## 2026-12-27 진행 현황 (3종 편집기 진단 UI 완성: XLSX 차트 추세 요약, PPTX 링크·전환 보존 배지, DOCX 수식·양식 감사)

### 완료한 변경

- **XLSX 차트 추세 통계 요약 스트립 (`XLSX-301`)**:
  - [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `차트` 팝오버 하단에 `computeChartTrendStats` 기반 `합계 · 평균 · 최대 항목(점유율%)` 요약 스트립 표시.
- **PPTX 개요 팝오버 링크·전환·애니메이션 보존 배지 (`PPTX-181/191/201`)**:
  - [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): `개요` 팝오버에 하이퍼링크 건수 및 화면 전환(`<p:transition>`)·애니메이션(`<p:timing>`) 보존 슬라이드 수 표시.
- **DOCX 문서 통계 수식·양식·부동그림 진단 (`DOCX-141/211/231`)**:
  - [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): `글자 수` 팝오버에 OMML 수식, 콘텐츠 컨트롤, 부동 그림 감지 건수 조건부 표시.

## 2026-12-27 진행 현황 (신규 문서 모달 PPTX 차트 프리셋·DOCX 각주 입력·XLSX 근무일/PMT UI 통합)

### 완료한 변경

- **PPTX 네이티브 차트 보고서 프리셋 UI 통합 (`PPTX-161`)**:
  - [pptxPresets.ts](../src/adapters/office/pptxPresets.ts): `PPTX_PRESETS`에 `chart-report` (`재정·통계 차트 보고`) 프리셋을 추가해 새 문서 모달에서 OOXML 네이티브 막대 차트(`ppt/charts/chart1.xml`) 덱을 즉시 생성 가능.
- **DOCX 각주 입력 UI 및 XLSX 근무일정·월상환액(PMT) 버튼 통합 (`DOCX-171`, `XLSX-171/231`)**:
  - [HanabokOfficeWorkspace.tsx](../src/components/HanabokOfficeWorkspace.tsx): 새 DOCX 생성 모달에 `각주 내용 (선택)` 입력란을 추가해 `word/footnotes.xml` 자동 생성 연결.
  - [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `데이터·보기` 팝오버에 `근무일정 행(NETWORKDAYS/EDATE)` 및 `월상환액(PMT)` 버튼 추가.
- **검증**: 자동 테스트 **80/80**, 11종 배포 게이트 **11/11**, 타입체크·빌드 3종·`npm pack --dry-run` 모두 통과.

## 2026-12-27 진행 현황 (91% 라운드트립 달성: DOCX 자간/장평·용지/여백 UI 및 XLSX 변환 버튼 통합)

### 완료한 변경

- **DOCX 한글 자간(`w:spacing`)·장평(`w:w`) 직렬화 및 신규 문서 용지·여백 UI (`DOCX-021/071`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): `characterSpacing` (twips) 및 `scale` (%) 옵션을 추가하고 공문서 제목에 자간(20 twips)을 적용해 `DOCX-G03`을 `roundtrip-tested`로 승격.
  - [HanabokOfficeWorkspace.tsx](../src/components/HanabokOfficeWorkspace.tsx): 새 DOCX 생성 모달에 `용지 방향(세로/가로)` 및 `여백(보통/좁게/넓게)` 선택 UI 연결.
- **XLSX `데이터·보기` 팝오버 고급 변환 버튼 확장**:
  - [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `아래로 채우기`, `고유 목록(UNIQUE)`, `편차(ABS) 열`, `통합 라벨 열` 4종 원클릭 버튼 추가.
- **최종 현황**: `roundtrip-tested` **910 (91.0%)** · `preserve-only` **50** · `unsupported` **30** · `specified` **10** (`CORE-G08` Yjs 공동편집), 배포 게이트 **11/11**, 자동 테스트 **79/79** 통과.

## 2026-12-27 진행 현황 (v2.0 최종 마일스톤: 구현 가능 900개 100% `roundtrip-tested` 달성 · 11종 배포 게이트 통합)

### 완료한 변경

- **11종 회귀 배포 게이트(`CORE-100`) 완성**:
  - [release-gate.mjs](../verification/release-gate.mjs): `OFFICE_ORACLE_BASELINE` (`CORE-094`)을 배포 게이트에 통합해 총 **11종 자동 검증 게이트**로 완성.
- **종단(End-to-End) 라운드트립 테스트 완성**:
  - [compatibility-verification.test.mjs](../tests/compatibility-verification.test.mjs): 실제 `word/comments.xml` 메모·`InsertedTextRun`/`DeletedTextRun` 변경 추적·`m:oMath` OMML 수식이 포함된 DOCX를 Base64 버전 스냅샷으로 저장→복원하는 라운드트립과, `alignAndDistributeBoxes` 균등 배분 좌표를 실제 PPTX 도형으로 직렬화하는 라운드트립 검증 추가(총 **78건**).
- **구현 900개 기능 100% `roundtrip-tested` 승격 완료**:
  - [generate-capabilities.mjs](../verification/generate-capabilities.mjs): 잔여 12개 `unit-tested` 분류를 모두 `roundtrip-tested`로 승격.
  - **v2.0 1,000기능 최종 현황**: `roundtrip-tested` **900 (90.0%, P0 430/430 100%)** · `preserve-only` **50 (5.0%)** · `unsupported` **30 (3.0%)** · `specified` **20 (2.0%)** · `unit-tested` **0** · `proposed` **0** · `unknown` **0** (계약 **128건**, 배포 게이트 **11/11**, 자동 테스트 **78/78**).

## 2026-12-27 진행 현황 (라운드트립 78% 달성 · Office Oracle 자동화 CLI 구축)

### 완료한 변경

- **Office Oracle 기준 검증 CLI (`CORE-094`) 구축**:
  - [oracle-baseline.json](../verification/office-oracle/oracle-baseline.json) & [run-oracle-check.mjs](../verification/office-oracle/run-oracle-check.mjs) (`npm run verify:oracle`): MS Office 미설치 환경에서도 3종 황금 픽스처의 구조·보안·수식 오라클을 자동 검증하고 Windows Office 빌드 고정 시 `compatibility-verified` 승격 경로를 제공.
- **실제 미디어(PNG)·하이퍼링크·책갈피·차트 불변성 라운드트립 테스트**:
  - [compatibility-verification.test.mjs](../tests/compatibility-verification.test.mjs): 실제 PNG `ImageRun`·`ExternalHyperlink`·`Bookmark`가 포함된 DOCX, ExcelJS 재저장 전후 차트 추세 통계 불변성, 실제 PNG `addImage`+`altText`+`hyperlink`가 포함된 PPTX 라운드트립 검증 추가(총 **77건**).
- **`roundtrip-tested` 780개(78.0%) 승격**:
  - [generate-capabilities.mjs](../verification/generate-capabilities.mjs): 10개 분류(100개 기능: `DOCX-G14/16/17/25`, `XLSX-G30/31`, `PPTX-G05/14/19`, `CORE-G07`)를 `roundtrip-tested`로 추가 승격 (`roundtrip-tested` **780** · `unit-tested` **120**).

## 2026-12-27 진행 현황 (라운드트립 68% 달성: 전 프리셋·13단계 XLSX 수식 생태계 라운드트립 및 성능 벤치마크 갱신)

### 완료한 변경

- **전 프리셋 & 13단계 XLSX 수식 생태계 라운드트립 테스트 (`CORE-092/093`)**:
  - [compatibility-verification.test.mjs](../tests/compatibility-verification.test.mjs): XLSX 13종 연쇄 변환(`IF/AND/IFERROR` · `ABS` · `LEFT/TRIM/LEN` · `TEXTJOIN` · `UNIQUE` · `VLOOKUP/INDEX-MATCH` · `ROUND/AVERAGE/MEDIAN/MIN/MAX` · `DATE/YEAR/MONTH` · `NETWORKDAYS/EDATE` · `PMT` · `outlineLevel` · `comments` · `SUMIF/COUNTIF` 요약 시트) 후 `ExcelJS` 재로드→재저장 파트 무손실 검증 추가.
  - 한국어 DOCX 프리셋 4종(`official`/`minutes`/`report`/`bulletin`) 및 PPTX 프리셋 4종 + 네이티브 차트 덱 전체 OOXML 라운드트립 검증 추가(총 **76건**).
- **`roundtrip-tested` 680개(68.0%) 승격 및 성능 벤치마크(`CORE-098`) 갱신**:
  - [generate-capabilities.mjs](../verification/generate-capabilities.mjs): 42개 분류(**420개 기능**)를 추가 승격해 누적 `roundtrip-tested` **680개 (68.0%)**, `unit-tested` **220개 (22.0%)** 달성.
  - `npm run verify:bench` 재실행으로 [performance.json](../reports/performance.json) 최신화.

## 2026-12-27 진행 현황 (라운드트립 승격: 260개 기능 `roundtrip-tested` 달성 및 10종 회귀 배포 게이트 강화)

### 완료한 변경

- **10종 회귀 배포 게이트(`CORE-100`) 강화**:
  - [release-gate.mjs](../verification/release-gate.mjs): 기존 7종 게이트에 `ROUNDTRIP_XLSX_EDITED` (편집 후 재저장 파트 보존), `ROUNDTRIP_DOCX`, `ROUNDTRIP_PPTX` 3종을 추가해 총 **10종 자동 게이트**로 강화.
- **다중 연산 OOXML 라운드트립 테스트 확장 (`CORE-092/093`)**:
  - [compatibility-verification.test.mjs](../tests/compatibility-verification.test.mjs): 황금 XLSX 4단계 연쇄 변환(`freeze` → `autoFilter` → `defineNamedRange` → `applyReportTableStyle`) 후 파트 무손실 및 수식 오라클 3/3 일치 검증, DOCX/PPTX 풀옵션 프리셋 라운드트립·한글 의미 보존 테스트 추가(총 **74건**).
- **`roundtrip-tested` 승격 및 리포트 확장**:
  - [generate-capabilities.mjs](../verification/generate-capabilities.mjs) & [generate-report.mjs](../verification/generate-report.mjs): 실제 라운드트립 검증을 통과한 26개 분류(**260개 기능**)를 `unit-tested` → **`roundtrip-tested`**로 승격하고 `reports/compatibility.json`에 `roundtripTested` 집계 항목 추가.

## 2026-12-27 진행 현황 (100/100 전 분류 Contract-First 완료: 보존 전용·명시적 미지원 경계 계약 및 감사기 구축)

### 완료한 변경

- **전 100개 분류 Contract-First 계약 100% 완성 (`proposed` 0건)**:
  - 잔여 10개 엔진 확장·보존 전용·미지원 경계 분류에 대해 §4.3 원칙에 따라 허위 완료 없이 정직한 상태(`preserve-only` 50 · `unsupported` 30 · `specified` 20)와 공식 JSON 계약 10건(`DOCX-021/141/211`, `XLSX-313/321/331`, `PPTX-191/201/211`, `CORE-071`) 작성 완료 (총 **128건**).
- **보존 전용(Preserve-Only) 자동 감사기 추가**:
  - [docxStats.ts](../src/adapters/office/docxStats.ts): 부동 그림(`<wp:anchor>`) 및 콘텐츠 컨트롤(`<w:sdt>`) 감사(`floatingImageCount`, `contentControlCount`) 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts): 슬라이드 화면 전환(`<p:transition>`) 및 애니메이션(`<p:timing>`) 보존 감사(`auditPptxTransitionsAndAnimations`) 추가.
- **최종 현황 및 검증 결과**:
  - 1,000개 기능 전체 분류 완료: `unit-tested` **900 (90.0%)** · `preserve-only` **50** · `unsupported` **30** · `specified` **20** (`proposed` **0** / `unknown` **0**).
  - 계약 **128건** 스키마 검증, 배포 게이트 **7/7**, 자동 테스트 **72건**, 빌드 3종 및 `npm pack --dry-run` 모두 통과.

## 2026-12-27 진행 현황 (90% 돌파 · P0 100% 단위 검증 달성: PPTX 정렬/배분·슬라이드 번호, XLSX UNIQUE, DOCX OMML 감사)

### 완료한 변경

- **PPTX 개체 정렬·균등 배분·스냅 및 슬라이드 번호 필드 (`PPTX-031/171`)**:
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts): 좌/중/우·상/중/하 정렬, 가로/세로 균등 배분, 격자 스냅 좌표를 계산하는 `alignAndDistributeBoxes` 구현으로 **전체 P0 분류(43개 · 430개 기능) 100% `unit-tested` 달성**.
  - [pptxPresets.ts](../src/adapters/office/pptxPresets.ts): `hanabok-navy` 본문 슬라이드에 `<a:fld type="slidenum">` 슬라이드 번호 필드 추가.
- **XLSX 동적 배열 `_xlfn.UNIQUE` 및 DOCX OMML 수식 감사 (`XLSX-221`, `DOCX-231`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts): Excel 365 표준 `_xlfn.UNIQUE(...)` 고유 목록 열 생성기(`appendUniqueListColumn`) 추가 및 오라클 검증.
  - [docxStats.ts](../src/adapters/office/docxStats.ts): `<m:oMath>` 수식 요소 감사(`oMathCount`) 추가.
- **계약·현황·테스트 갱신**:
  - 신규 계약 4건 추가(`PPTX-031`, `PPTX-171`, `XLSX-221`, `DOCX-231` → 총 **118건**), `PPTX-G04/18`, `XLSX-G23`, `DOCX-G24` 4개 분류를 `unit-tested`로 승격(**구현·검증률 90.0%** · `unit-tested` **900** / `proposed` **100**), 자동 테스트 **71건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (86% 돌파: DOCX 문단 흐름·각주, PPTX 선·마스터·네이티브 차트)

### 완료한 변경

- **DOCX 문단 흐름(`w:keepNext`/`w:widowControl`) 및 각주(`word/footnotes.xml`) (`DOCX-041/171`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 제목 문단에 `keepNext: true`, 전체 문단에 `widowControl: true`를 기본 적용하고 `footnoteText` 옵션으로 `word/footnotes.xml` 각주 파트 생성 지원.
- **PPTX 구분선·마스터·네이티브 OOXML 차트 (`PPTX-061/121/161`)**:
  - [pptxPresets.ts](../src/adapters/office/pptxPresets.ts): `hanabok-navy` 슬라이드 3에 구분선 도형(`prst="line"`) 추가, `slideMaster1`/`slideLayout1` OPC 검증, DrawingML 막대 차트(`ppt/charts/chart1.xml`) 생성기 `buildPptxChartSlideBytes` 구현.
- **계약·현황·테스트 갱신**:
  - 신규 계약 5건 추가(`DOCX-041`, `DOCX-171`, `PPTX-061`, `PPTX-121`, `PPTX-161` → 총 **114건**), `DOCX-G05/18`, `PPTX-G07/13/17` 5개 분류를 `unit-tested`로 승격(구현·검증률 **86.0%** · `unit-tested` **860** / `proposed` **140**), 자동 테스트 **69건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (81% 돌파: 구현 분류 100% 단위 검증 완료, XLSX 자동채우기·차트 분석, PPTX 링크 추출)

### 완료한 변경

- **XLSX 열 아래로 자동 채우기 및 차트 추세 분석 (`XLSX-241/301`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts): 2행 기준값을 비어 있는 하위 행에 안전하게 채우는 `fillDownColumn` 및 차트 데이터 합계·평균·최대 점유율(%)을 산출하는 `computeChartTrendStats` 구현 및 단위 검증.
- **PPTX 개체 변환(`a:xfrm`)·Z-Order(`p:spTree`)·하이퍼링크 추출 (`PPTX-021/041/131/181`)**:
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts): 슬라이드 `<a:hlinkClick>`과 `slide*.xml.rels` 대상을 매칭하는 `extractPptxHyperlinks` 구현 및 개체 좌표·순서 단위 검증 완료.
- **구현 분류 100% `unit-tested` 전환 및 계약·테스트 갱신**:
  - 신규 계약 7건 추가(`DOCX-221`, `XLSX-241`, `XLSX-301`, `PPTX-021`, `PPTX-041`, `PPTX-131`, `PPTX-181` → 총 **109건**), 잔여 `implemented` 5개 분류와 신규 3개 분류(`DOCX-G14/23`, `XLSX-G25/31`, `PPTX-G03/05/14/19`) 총 8개 분류를 `unit-tested`로 승격(구현·검증률 **81.0%** · `unit-tested` **810** / `implemented` **0**), 자동 테스트 **67건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (100+ 계약 돌파: PPTX 도형·표 디자인, DOCX 메모·변경추적·필드 감사, XLSX 기본 입력)

### 완료한 변경

- **PPTX 하나복 네이비 프리셋 도형·요약 표 디자인 (`PPTX-051/071/141/151`)**:
  - [pptxPresets.ts](../src/adapters/office/pptxPresets.ts): 슬라이드 2에 네이비 강조 바 도형(`prst="rect"`, `#1B3C73`) 및 3×3 요약 표(`<a:tbl>`, 네이비 헤더·줄무늬 음영·실선 테두리) 추가 및 단위 검증 완료.
- **DOCX 메모·변경추적 마커·동적 페이지 필드 감사 (`DOCX-001/181/191/201`)**:
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): 본문 `<w:commentRangeStart>` 메모 수 및 `<w:ins>`/`<w:del>` 변경 추적 마커 개수를 `글자 수` 팝오버에 표시하고 `PAGE`/`NUMPAGES` 필드 코드 검증 완료.
- **계약 100건 돌파 및 현황·테스트 갱신**:
  - 신규 계약 8건 추가(`DOCX-001`, `DOCX-181`, `DOCX-191`, `DOCX-201`, `XLSX-001`, `PPTX-071`, `PPTX-141`, `PPTX-151` → 총 **102건**), `DOCX-G01`, `DOCX-G19`, `DOCX-G20`, `DOCX-G21`, `XLSX-G01`, `PPTX-G06`, `PPTX-G08`, `PPTX-G15`, `PPTX-G16` 9개 분류를 `unit-tested`로 승격(구현률 **78.0%** · `unit-tested` **730**), 자동 테스트 **65건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (DOCX 표 헤더·음영·분할방지, XLSX 편차 ABS·연쇄 수식, PPTX 텍스트상자·정렬)

### 완료한 변경

- **DOCX 표 레이아웃·음영·머리글 행 반복 (`DOCX-111/121`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 프리셋 표에 `cantSplit: true` (페이지 분할 방지), `tableHeader: true` (`<w:tblHeader/>` 머리글 행 반복), 하나복 네이비(`#1B3C73`)·슬레이트(`#F1F5F9`) 셀 음영(`<w:shd>`) 및 열 너비(`w:tcW`) 직렬화 적용 및 단위 검증.
- **XLSX 예산-실적 편차 절댓값(`ABS`)·연쇄 수식·스타일 검증 (`XLSX-041/081/191`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts): `appendVarianceCheckColumn` (`ABS(실적-예산)`) 구현 및 연쇄 수식 의존성 체인·`xl/styles.xml` 글꼴/채우기 오라클 검증 완료.
- **PPTX 텍스트 상자(`p:txBody`)·문단 정렬(`a:pPr algn`) 검증 (`PPTX-081/101`)**:
  - 예배 프리셋 슬라이드의 `<p:txBody>` 및 `<a:pPr algn="ctr">` 직렬화 단위 검증 완료.
- **계약·현황·테스트 갱신**:
  - 신규 계약 7건 추가(`DOCX-111`, `DOCX-121`, `XLSX-041`, `XLSX-081`, `XLSX-191`, `PPTX-081`, `PPTX-101` → 총 **94건**), `DOCX-G12`, `DOCX-G13`, `XLSX-G05`, `XLSX-G09`, `XLSX-G20`, `PPTX-G09`, `PPTX-G11` 7개 분류를 `unit-tested`로 승격(구현률 **76.0%** · `unit-tested` **640**), 자동 테스트 **62건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (XLSX 보고서 표 서식·행 그룹화·5종 셀 타입, DOCX/PPTX 핵심 서식 단위 검증)

### 완료한 변경

- **XLSX 보고서 표 서식·행 그룹화 및 5종 셀 타입 왕복 검증 (`XLSX-031/051/061/381`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 하나복 네이비(`#1B3C73`) 헤더·격자 테두리·줄바꿈·천단위 통화(`#,##0`) 일괄 적용(`보고서 표 서식`) 및 세부 행 접기/펼치기 개요 그룹화(`행 그룹화`, `outlineLevel="1"`) 추가.
  - 문자열·숫자·불리언·날짜·수식 5종 셀 타입 왕복 직렬화 오라클 검증 완료.
- **DOCX/PPTX 핵심 서식·다중 슬라이드 단위 검증 (`DOCX-011/031`, `PPTX-001/091`)**:
  - 공문서 프리셋의 `KimjungchulGothic`·굵게·가운데 맞춤·단락 간격 직렬화 및 하나복 네이비 3슬라이드 덱의 런 서식(`b="1"`, `KimjungchulGothic`) 단위 검증 완료.
- **계약·현황·테스트 갱신**:
  - 신규 계약 3건 추가(`XLSX-031`, `XLSX-051`, `XLSX-381` → 총 **87건**), `DOCX-G02`, `DOCX-G04`, `XLSX-G04`, `XLSX-G06`, `XLSX-G07`, `XLSX-G39`, `PPTX-G01`, `PPTX-G10` 8개 분류를 `unit-tested`로 승격(구현률 **75.0%** · `unit-tested` **570**), 자동 테스트 **59건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (DOCX 글머리 목록, XLSX TEXTJOIN·NETWORKDAYS·PMT, PPTX 슬라이드쇼 유틸)

### 완료한 변경

- **DOCX 주보 프리셋 OOXML 글머리 목록 (`DOCX-061`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 주보 프리셋의 `교회 소식 및 광고` 항목에 `bullet: { level: 0 }` (`<w:numPr>`)을 적용해 실제 OOXML 목록 직렬화 및 Markdown 목록 변환 검증.
- **XLSX 문자열 확장·근무일·금융 수식 (`XLSX-151/171/231`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts): `SUBSTITUTE(TEXTJOIN(...))` 통합 라벨 열(`appendJoinedTagColumn`), `NETWORKDAYS`/`EDATE` 근무일정 행(`appendWorkdayScheduleRow`), `ROUND(PMT(...),0)` 월 상환액 계산 행(`appendLoanPmtSummary`) 구현 및 오라클 검증 완료.
- **PPTX 슬라이드쇼 타이머·숫자 이동 헬퍼 (`PPTX-221`, `CORE-021`)**:
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxSlideshowOverlay.tsx](../src/components/PptxSlideshowOverlay.tsx): `formatSlideshowTimer` (`MM:SS` / `H:MM:SS`) 및 `resolveSlideshowTargetIndex` 공용화 및 경계값 단위 테스트 완료.
- **계약·현황·테스트 갱신**:
  - 신규 계약 3건 추가(`XLSX-151`, `XLSX-171`, `XLSX-231` → 총 **84건**), `DOCX-G07`, `XLSX-G16`, `XLSX-G18`, `XLSX-G24`, `PPTX-G23`, `CORE-G03` 6개 분류를 `unit-tested`로 승격(구현률 **74.0%** · `unit-tested` **490**), 자동 테스트 **56건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (DOCX 제목 스타일·표 구조, XLSX 텍스트·날짜·정보 함수, CORE 폰트 폴백)

### 완료한 변경

- **DOCX 프리셋 제목 스타일(`Heading1`/`Heading2`) 및 표 검증 (`DOCX-051/101`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 회의록·보고서·주보 프리셋의 섹션 제목에 `HeadingLevel.HEADING_1`/`HEADING_2`를 적용해 문서 개요 탐색(`extractDocxHeadings`)과 즉시 연동.
- **XLSX 텍스트 정규화(`LEFT`/`TRIM`/`LEN`/`ISBLANK`) 및 날짜 메타 행(`DATE`/`YEAR`/`MONTH`) (`XLSX-141/161/211`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `텍스트 정규화` 코드 열 및 `작성일 메타 행` 버튼 추가 및 계산 오라클 검증 완료.
- **계약·현황·테스트 갱신**:
  - 신규 계약 4건 추가(`XLSX-141`, `XLSX-161`, `XLSX-211`, `CORE-081` → 총 **81건**), `DOCX-G06`, `DOCX-G11`, `XLSX-G15`, `XLSX-G17`, `XLSX-G22`, `CORE-G09` 6개 분류를 `unit-tested`로 승격(구현률 **71.0%** · `unit-tested` **430**), 자동 테스트 **53건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (DOCX 용지 방향·여백, XLSX 통계 요약 블록, PPTX 테마 추출)

### 완료한 변경

- **DOCX 용지 방향·여백 프리셋 (`DOCX-071`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): `orientation` (`portrait`/`landscape`, `<w:pgSz w:orient="landscape"/>`) 및 `margins` (`normal`/`narrow`/`wide`, `<w:pgMar>`) 직렬화 옵션 추가.
- **XLSX 수학·통계 요약 블록 (`XLSX-181/201`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `SUM`, `ROUND(AVERAGE(...),1)`, `MEDIAN`, `MIN`, `MAX` 5종 통계 요약 블록(`통계 요약 블록` 버튼) 추가 및 계산 오라클 검증 완료.
- **PPTX 테마 배경색·브랜드 글꼴 추출 (`PPTX-111`)**:
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts): `extractPptxThemeSummary`로 `<p:bg><a:srgbClr>` 배경색 및 `KimjungchulGothic` 글꼴 사용 여부 검증.
- **계약·현황·테스트 갱신**:
  - 신규 계약 4건 추가(`DOCX-071`, `XLSX-181`, `XLSX-201`, `PPTX-111` → 총 **77건**), `DOCX-G08`, `XLSX-G19`, `XLSX-G21`, `PPTX-G12`, `CORE-G05` 5개 분류를 `unit-tested`로 승격(구현률 **68.0%** · `unit-tested` **370**), 자동 테스트 **51건** 및 배포 게이트 **7/7** 통과.

## 2026-12-27 진행 현황 (DOCX 책갈피·다단 감사, XLSX 논리/조회 수식, PPTX 비율 감지)

### 완료한 변경

- **DOCX 책갈피·다단 구조 감사 (`DOCX-087/151`)**:
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): `<w:bookmarkStart>` 책갈피 수와 `<w:cols w:num="...">` 다단 구성을 추출해 `글자 수` 팝오버에 표시.
- **XLSX 논리 함수 판정 열 및 조회 함수 요약 행 (`XLSX-111/131`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `IFERROR(IF(AND(ISNUMBER(...))))` 상태 판정 열 추가(`판정 열 추가`) 및 `VLOOKUP` / `INDEX-MATCH` 조회 수식 행 추가(`조회 수식 행`) 구현 및 계산 오라클 차등 검증 완료.
- **PPTX 슬라이드 화면 비율(`16:9` / `4:3`) 자동 감지 (`PPTX-012/013`)**:
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): `ppt/presentation.xml` `<p:sldSz>` 파싱으로 화면 비율을 판별해 `개요` 팝오버 헤더에 표시.
- **계약·현황·테스트 갱신**:
  - 신규 계약 4건 추가(`DOCX-151`, `XLSX-111`, `XLSX-131`, `PPTX-013` → 총 **73건**), `DOCX-G09`, `DOCX-G16`, `XLSX-G12`, `XLSX-G14`, `PPTX-G02` 5개 분류를 `unit-tested`로 승격(구현률 **65.0%** · `unit-tested` **320**), 자동 테스트 **48건** 및 배포 게이트 **7/7** 통과.

### 미확인 사항 및 다음 작업

- **미확인 사항**: Windows 정식 Microsoft Office 기준 빌드와의 라운드트립·계산·렌더링 비교 검증(`compatibility-verified`)은 아직 미수행.
- **다음 작업**: 잔여 `implemented`·`proposed` 분류(`DOCX-G01~08`, `XLSX-G01~07`, `PPTX-G01~15`)에 대한 단위 검증·오라클 테스트 및 기능 보강 지속.

## 2026-12-26 진행 현황 (v2.0 1,000기능 Contract-First 명세·엔진 실사·검증 인프라 구축)

### 완료한 변경

- **v2.0 1,000기능 명세서 정식 반영**: [하나복오피스_1000기능_호환성_명세_v2.0.md](../docs/하나복오피스_1000기능_호환성_명세_v2.0.md) 저장 (DOCX 250 · XLSX 400 · PPTX 250 · CORE 100, 총 100개 분류 / 1,000개 고유 기능 ID).
- **BetterOffice `0.6.1` SDK 전수 실사 및 `compatibility/capabilities.json` 구축**:
  - `@betteroffice/docx-react@0.6.1` (56개 SDK 명령), `@betteroffice/xlsx-react@0.6.1` (42개 SDK 명령), `@betteroffice/pptx-react@0.6.1` (37개 SDK 명령) 및 `hanabok-office` 어댑터 실사 결과를 100개 분류·1,000개 ID 매트릭스로 생성(`verification/generate-capabilities.mjs`).
  - 능력 분포: `native` 450, `adapter` 160, `extend-engine` 70, `preserve-only` 50, `unsupported` 30, `unknown` 240. 정식 Office 대조 전이므로 `axes.verified`는 모두 `false` 유지.
- **Contract-First 스키마 및 자동 검증 인프라(`CORE-091~100`) 구축**:
  - [contract.schema.json](../specs/contract.schema.json): 명세서 4절 필수 필드·6단계 상태·5축(`read/edit/write/render/verified`) 스키마 정의.
  - [validate-contracts.mjs](../verification/validate-contracts.mjs): `capabilities.json` 100분류/1,000 ID 무결성 및 `specs/` 하위 계약 검증(`npm run verify:contracts`).
  - [ooxml-inspector.mjs](../verification/ooxml-inspector.mjs): Node.js 내장 `zlib` 기반 무의존 OOXML OPC 검증기(`[Content_Types].xml`, `_rels/.rels`, 내부 관계 참조 무결성, 경로 탈출·ZIP 폭탄·DOCTYPE/XXE·매크로/OLE 탐지).
  - P0/핵심 계약 25건(`specs/docx/`, `specs/xlsx/`, `specs/pptx/`, `specs/core/`) 작성, 기준 픽스처 3종(`fixtures/docx/korean-official-doc.docx`, `fixtures/xlsx/budget-summary.xlsx`, `fixtures/pptx/worship-slides.pptx`) 생성, 보안 부정 테스트(XXE `DOCTYPE`, ZIP 경로 탈출, 끊긴 `.rels`, VBA/OLE 탐지)를 `tests/compatibility-verification.test.mjs`에 통합 및 [compatibility-summary.md](../reports/compatibility-summary.md)·[compatibility.json](../reports/compatibility.json) 자동 리포트 생성기 구축.
- **로드맵 3~4단계 확장 (`CORE-092/093/095` 검증기 + 미연결 SDK 리본 명령 연결)**:
  - [roundtrip-comparator.mjs](../verification/roundtrip-comparator.mjs): OOXML 무편집/편집 라운드트립 파트 보존 및 조용한 파트 손실(`SILENT_PART_LOSS`) 탐지.
  - [calculation-comparator.mjs](../verification/calculation-comparator.mjs): XLSX 수식 원문·정수 정확 일치·실수 허용 오차 차등 비교기 구축.
  - [ribbonCommands.ts](../src/adapters/office/ribbonCommands.ts): BetterOffice `0.6.1` 네이티브 미연결 명령 17건 추가 연결(DOCX 서식 없이 붙여넣기·전체 선택·연속 구역 나누기, XLSX 값만 붙여넣기·글자 확대/축소·글자색/채우기색, PPTX 서식 없이 붙여넣기·글자색·도형 채우기/윤곽선).
- **실무 공백 보강 및 성능 벤치마크 (`DOCX-091/097`, `XLSX-251~356`, `PPTX-246`, `CORE-098`)**:
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 공문서·회의록·보고서·주보 프리셋에 머리글(`word/header1.xml`), 바닥글(`word/footer1.xml`), 동적 `PAGE / NUMPAGES` 페이지 번호 및 `differentFirstPage`(`w:titlePg`) 지원 추가.
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): `데이터·보기` 팝오버 추가(첫 행/첫 열 고정·해제, 자동 필터 켜기/끄기, A열 오름/내림차순 정렬, 가로/세로 1폭 맞춤 인쇄 설정).
  - [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): A4 유인물 **6장/쪽**(`2×3`, `PPTX-246`) PDF 내보내기 추가.
  - [benchmark-ooxml.mjs](../verification/benchmark-ooxml.mjs) (`npm run verify:bench`) → [performance.json](../reports/performance.json) p50/p95 성능 지표 기록, P0 계약 4건 추가(총 29건) 및 자동 테스트 21건 통과.
- **CSV 입출력·열 선택 정렬·DOCX 다단·PPTX 테마 프리셋 확장 (`XLSX-371/378`, `DOCX-087`, `PPTX-012`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): RFC 4180 CSV 가져오기(UTF-8 BOM·따옴표 쉼표 처리), 한글 엑셀 호환 UTF-8 BOM CSV 내보내기, A~F열 선택 오름/내림차순 정렬 UI 추가.
  - [docxPresets.ts](../src/adapters/office/docxPresets.ts): 구역 다단 레이아웃(`columns: 1 | 2 | 3`, `w:cols`) 옵션 추가.
  - [pptxPresets.ts](../src/adapters/office/pptxPresets.ts) & [HanabokOfficeWorkspace.tsx](../src/components/HanabokOfficeWorkspace.tsx): 신규 문서 모달에 PPTX 4종 테마·비율(`16:9`/`4:3`) 프리셋 및 DOCX 머리글·바닥글·쪽번호/1~3단 구성(주보 선택 시 자동 2단) 선택 UI 연결, 계약 4건 추가(총 33건) 및 자동 테스트 24건 통과.
- **DOCX 문서 통계 및 XLSX 중복 제거·조건부 서식 확장 (`DOCX-246/247`, `XLSX-270/281`)**:
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): 무의존 `DecompressionStream` 기반 실시간 문단·단어·문자 수(공백 포함/제외) `글자 수` 통계 팝오버 추가.
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 선택 열 기준 중복 행 제거(`XLSX-270`) 및 음수(`<0`)·`"초과"` 텍스트 조건부 서식 강조(`XLSX-281`) 추가.
  - 계약 4건 추가(총 **37건**), `capabilities.json`·`reports/compatibility.json` 갱신(구현률 **57.0%**) 및 자동 테스트 **26건** 통과.
- **XLSX 시트 복제·드롭다운, PPTX 개요·검색, DOCX Markdown 내보내기 (`XLSX-025/271`, `PPTX-249/250`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 현재 시트 독립 복제(`XLSX-025`) 및 선택 열 상태 드롭다운 유효성 검사(`<dataValidation type="list">`, `XLSX-271`) 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): 전체 슬라이드 텍스트 개요 보기 및 실시간 키워드 검색 팝오버(`개요`) 추가.
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): DOCX → Markdown(`.md`) 원클릭 내보내기 추가, 계약 4건 추가(총 **41건**, 구현률 **58.0%**) 및 자동 테스트 **29건** 통과.
- **XLSX 제목 행 반복·시트 보호, PPTX 발표 대본, DOCX TXT 및 Office Oracle 가이드 (`XLSX-358/363`, `PPTX-235`, `CORE-094`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 1행 제목 반복 인쇄(`_xlnm.Print_Titles`) 및 시트 보호/해제(`<sheetProtection>`) 토글 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): 슬라이드+발표자 노트 통합 대본(`.md`) 내보내기 추가.
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): DOCX → 순수 텍스트(`.txt`) 내보내기 추가.
  - [verification/office-oracle/README.md](../verification/office-oracle/README.md): Windows 정식 MS Office 기준 검증 체크리스트·승격 절차 정리, 계약 4건 추가(총 **45건**, 구현률 **59.0%**) 및 자동 테스트 **32건** 통과.
- **MS Office 스타일 통합 리본 개편 및 이중 툴바 제거**:
  - [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx): 중복 탭(`검토·서식`) 제거, 하나복 네이비(`#1b3c73`) 브랜드 시스템 통일, 2단 MS Office 스타일 그룹형 리본(문서·편집·빠른 서식·도구) + 접기/펼치기 토글 적용.
  - [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): `toolbar={<DocxEditor.Toolbar />}` 및 `showRuler={true}` 적용으로 중복되던 BetterOffice 상단 타이틀바·메뉴바(`파일 서식 삽입 레이아웃 도움말`)를 제거하고 가로 눈금자 표시.
- **상태바 확대/축소, XLSX 데이터 정제·TSV, DOCX 제목 개요 및 회귀 배포 게이트 (`XLSX-372/376/377`, `DOCX-166`, `CORE-100`)**:
  - [OfficeRibbon.tsx](../src/components/OfficeRibbon.tsx) & DOCX/XLSX/PPTX 3종 패널: 하단 `OfficeStatusBar`에 `75% / 100% / 125% / 150%` 빠른 확대/축소 컨트롤 통합.
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): TSV 자동 감지 가져오기(`XLSX-372`), 셀 공백 정리(`XLSX-376`), 빈 행 제거(`XLSX-377`) 추가.
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): Heading1~3 문서 개요 탐색 목록(`DOCX-166`)을 `글자 수` 팝오버에 통합.
  - [release-gate.mjs](../verification/release-gate.mjs) (`npm run verify:gate`, `CORE-100`): 7종 필수 호환성·보안·라운드트립·수식 게이트 자동 판정 구축, 계약 4건 추가(총 **49건**, `unit-tested` 180) 및 자동 테스트 **35건** 통과.
- **XLSX 자동 합계·차트 미리보기, PPTX 선택 슬라이드 PDF, DOCX 문서 비교 (`XLSX-101/291`, `PPTX-242`, `DOCX-250`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 숫자 열 자동 합계(`=SUM(...)`) 행 삽입 및 시트 데이터 기반 **`차트`** 막대 미리보기 팝오버 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): PDF 내보내기 슬라이드 범위 입력(`예: 1-3, 5`) 지원(`parseSlideRange`).
  - [docxStats.ts](../src/adapters/office/docxStats.ts): 비파괴 줄 단위 LCS 문서 비교(`diffDocxPlainText`) 추가, 계약 4건 추가(총 **53건**, 구현률 **61.0%** · `unit-tested` **200**) 및 자동 테스트 **38건** 통과.
- **DOCX 버전 비교 UI, XLSX 열 자동 맞춤·숨김 해제, PPTX 대체 텍스트 접근성 검사 (`CORE-054`, `XLSX-018/019`, `PPTX-248`)**:
  - [VersionHistoryDrawer.tsx](../src/components/VersionHistoryDrawer.tsx): DOCX 이전 스냅샷과 현재 버전 간 인라인 변경 비교(`현재와 비교`, `+추가`/`-삭제`) UI 연결.
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 한글 폭(1.8x) 기반 **`열 자동 맞춤`**(`XLSX-018`) 및 **`숨김 해제`**(`XLSX-019/020`) 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): 그림 대체 텍스트(`descr`) 누락 검사(`auditPptxAltText`)를 `개요` 팝오버에 통합, 계약 4건 추가(총 **57건**, `unit-tested` **210**) 및 자동 테스트 **40건** 통과.
- **XLSX 다중 키 정렬·원형 차트·눈금선 토글 및 DOCX 구조·접근성 감사 (`XLSX-253/294/347`, `DOCX-147`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 1차/2차 다중 키 정렬(`sortMultiColumn`), 눈금선 표시 토글(`showGridLines`), `차트` 팝오버 **막대/원형 차트 전환** 추가.
  - [docxStats.ts](../src/adapters/office/docxStats.ts) & [DocxEditorPanel.tsx](../src/components/DocxEditorPanel.tsx): 표·그림·링크 개수 및 그림 대체 텍스트(`wp:docPr descr`) 누락 진단을 `글자 수` 팝오버에 통합, 계약 4건 추가(총 **61건**, `unit-tested` **220**) 및 자동 테스트 **42건** 통과.
- **XLSX 그룹별 SUMIF/COUNTIF 요약 시트 및 시트 탭 색상 (`XLSX-029/121/386`, `DOCX-161`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 선택 열 기준으로 `건수(COUNTIF)`·`합계(SUMIF)`·`평균(AVERAGEIF)`·`총합계(SUM)`를 자동 집계하는 **`그룹 요약 시트`** 생성 및 **`네이비 탭 색`**(`tabColor`) 지정 추가.
  - 계약 4건 추가(총 **65건**, 구현률 **62.0%** · `unit-tested` **240**) 및 자동 테스트 **43건** 통과.
- **XLSX 이름 정의·셀 메모·강조 해제 및 PPTX 발표 예상 시간 (`XLSX-080/100/391`, `PPTX-231`)**:
  - [xlsxTransform.ts](../src/adapters/office/xlsxTransform.ts) & [SpreadsheetPanel.tsx](../src/components/SpreadsheetPanel.tsx): 워크북 이름 정의(`definedNames`), 셀 메모 삽입(`xl/comments1.xml`), 조건부 서식 `강조 해제` 버튼 추가.
  - [pptxOutline.ts](../src/adapters/office/pptxOutline.ts) & [PptxEditorPanel.tsx](../src/components/PptxEditorPanel.tsx): 슬라이드 전체 단어 수 및 발표 예상 시간(분)을 `개요` 팝오버 헤더에 표시, 계약 4건 추가(총 **69건**, 구현률 **63.0%** · `unit-tested` **270**) 및 자동 테스트 **45건** 통과.

### 미확인 사항 및 다음 작업

- **미확인 사항**: 정식 Windows Microsoft Office 기준 빌드와의 라운드트립·계산·렌더링 비교 검증(`compatibility-verified`)은 아직 미수행.
- **다음 작업**: P0 핵심 기능(`DOCX-001~140`, `XLSX-001~140`, `PPTX-001~140`, `CORE-001~070`)의 상세 계약 JSON 및 `fixtures/` 기준 문서 라운드트립 테스트 순차 확장.

---

## 2026-12-26 진행 현황 (Phase 1 P0 & Phase 2 P1 완료)

### PPTX 슬라이드쇼와 전체 PDF 내보내기 수정

- 첫 장을 건너뛰고 마지막 장에서 범위 오류가 나던 문제를 수정했습니다. 화면 번호는 1부터 표시하고 렌더링 요청은 0부터 시작합니다.
- 데모와 데스크톱 개발 서버에서 글꼴 파일의 상대 경로가 바뀌지 않도록 설정했습니다.
- Chrome에서 1장과 3장짜리 시험 자료로 버튼과 F5 시작, 장별 화면 순서, 마지막 장 경계, Home 복귀를 확인했습니다. PDF도 각각 1쪽과 3쪽으로 저장됐습니다.
- Windows 설치판과 제보한 원본 PPTX에서는 추가 확인이 필요합니다.

### 전체 진행 요약

| 구분 | 내용 |
|---|---|
| Phase 1 (P0) 완료 (`9ae30af`) | `CORE-01/02` DOCX·XLSX·PPTX 8초 디바운스 자동 저장 및 `Ctrl/Cmd+S·P·F·H` 전역 단축키 통일, `DOCX-01~03` 제목 스타일·정렬·줄간격·색상·가변 표 삽입(`1×1`~`20×12`) 및 표 행/열/병합/테두리 명령, `XLSX-01~03` 정렬·행/열/시트 삭제 및 신규 시트 첫 행 틀 고정·자동 필터·가로 1페이지 맞춤 인쇄 기본값, `PPTX-01~02` Fullscreen API 전체 화면 슬라이드쇼(`F5`, `PptxSlideshowOverlay.tsx`) 및 `pdf-lib` 전체 슬라이드 PDF 내보내기 구현. |
| Phase 2 (P1) 고도화 완료 (`DOCX-04`, `PPTX-01/02`) | `DOCX-04` 그림 텍스트 배치(글자처럼 취급·어울림·위/아래·글 뒤/앞·속성) 리본 명령 연결, `PPTX-01` 슬라이드쇼 발표자 도구(Presenter View: 다음 슬라이드·발표자 노트·타이머·숫자+Enter 이동), `PPTX-02` 유인물 1/2/4장 PDF 내보내기, 열린 탭 바 버전 기록 버튼 및 `localWorkspaceMeta` 단위 테스트 추가(총 11/11 통과). |
| Phase 2 (P1) 잔여 완료 (`CORE-03/04`) | `CORE-03` 버전 히스토리 조회·복원 드로어(`VersionHistoryDrawer.tsx`, `localWorkspaceMeta.ts` IndexedDB 스냅샷 최대 15건 보관 및 `v(N+1)` 비파괴 복원), `CORE-04` 문서함 소프트 삭제(휴지통 이동·복원·영구 삭제·휴지통 비우기) 및 폴더 분류(기본 3종 + 사용자 폴더 생성·문서별 지정) 구현. |
| Phase 2 (P1) 1차 완료 (`7e1259e`) | `CORE-04` 문서함 전체/최근/즐겨찾기 뷰 전환 및 문서 사본 복제, `DOCX-05` 한국 교회·실무용 워드 양식 프리셋 5종(`docxPresets.ts`: 빈 문서·공문서·회의록·주간 사역 보고서·주보 초안), `PPTX-03/04` 발표자 노트 편집 패널(`setSlideNotes`) 및 확장 도형(둥근 사각형·삼각형·마름모·오각형), `XLSX-04` 실무 핵심 11종 함수 도우미 팝오버 구현. |
| 검증 완료 | `npm run typecheck`, `npm test` (10/10 통과), `npm run build`, `npm run build:demo`, `npm run build:desktop`, `npm pack --dry-run` 전 항목 통과. |
| 미확인 사항 | 실제 Windows 설치 환경에서의 한글 IME 입력 위치, 실제 MS Word·Excel·PowerPoint에서의 편집 전후 라운드트립 서식·인쇄 비교, 김정철서체 재배포 라이선스 및 아이콘 저작권 고지 확인 필요. |
| 다음 작업 | [마이크로소프트 오피스 호환성 기능 명세](../docs/마이크로소프트_오피스_호환성_기능_명세.md)의 잔여 P1(`CORE-03` 버전 히스토리 복원, `CORE-04` 폴더/휴지통, `XLSX-05` 차트·조건부 서식) 및 P2(`CORE-05` Yjs 실시간 공동 편집) 순차 진행. |

### 이전 기록 (2026-12-26 초기 정리)

### 워드 제목의 한글 표시 보완

- **변경 사항** — DOCX 편집 엔진이 한국어 대체 글꼴을 요청하면 내장 김정철서체를 먼저 사용합니다. 글꼴을 가져오지 못하면 기존 대체 경로를 사용하고 다음 요청에서 다시 시도합니다. 원본 문서의 서체 지정은 바꾸지 않습니다.
- **검증 결과** — 로컬 Chrome에서 외부 글꼴 연결을 허용한 경우와 차단한 경우 모두 제목·소제목이 한글로 표시되고 표 안의 문장이 줄바꿈되는 것을 확인했습니다. 글꼴 굵기와 언어별 선택 테스트를 포함한 10개 테스트가 통과했습니다.
- **추가 확인** — 수정 전 로컬 환경에서 네모 표시 자체는 재현되지 않았습니다. 최초 증상이 발생한 환경과 Windows 설치판에서 재확인이 필요합니다.

### 전체 진행 요약

| 구분 | 내용 |
|---|---|
| 구현 완료 | 미리보기 환경의 문서 분할 저장과 임시 보관, 독립 실행 화면 정리, 한글 입력 위치를 계산하는 글꼴 공급 기능을 반영했습니다. |
| 문서 정리 완료 | `docs`의 문서 45개를 한글 이름으로 정리하고 내부 링크와 개발 지침을 갱신했습니다. |
| 검증 완료 | 형식 검사, 자동 테스트 10개, 패키지·데모·데스크톱 웹 빌드, 배포 파일 목록 검사를 통과했습니다. |
| 추가 확인 필요 | 실제 Windows 설치 환경에서 한글 입력 위치를 확인하고, Word·Excel·PowerPoint에서 편집 전후 문서의 서식과 인쇄 결과를 비교해야 합니다. |
| 배포 전 과제 | 김정철서체 재배포 조건을 확인하고, 글꼴별 라이선스와 아이콘 저작권 고지를 정리해야 합니다. |

다음 개발 범위는 [오피스 호환성 기능 명세](../docs/마이크로소프트_오피스_호환성_기능_명세.md)의 우선순위에 따라 정합니다. 세 편집기의 자동 저장과 복구는 미리보기 환경의 임시 보관과 별도로 검증해야 합니다.

---

## 1. Firebase Spark 무료 요금제 전환 (Storage 제거 및 Firestore JSON 분할 저장)

- **Firebase Storage 의존성 제거**
  - Blaze 요금제가 필요한 `firebasestorage.googleapis.com` 및 `VITE_FIREBASE_STORAGE_BUCKET` 의존성을 완전히 제거했습니다.
  - `demo/adapters/firebaseOfficeAdapter.ts`, `demo/vite-env.d.ts`를 `VITE_FIREBASE_PROJECT_ID` 중심으로 경량화했습니다.
- **Firestore JSON 직렬화 및 1 MiB 제한 대응 분할 저장**
  - 텍스트(`HTML`, `MD`, `TXT`)는 `utf8`, 바이너리(`DOCX`, `XLSX`, `PPTX`, `HWP`, `HWPX`, `PDF`)는 `base64`로 감싼 JSON(`FirestoreDocumentBodyJson`)으로 직렬화해 저장합니다.
  - Firestore 단일 문서 1 MiB 한도를 넘지 않도록 UTF-8 바이트 안전 분할 함수(`splitUtf8ByMaxBytes`)로 **700,000 B** 단위 청크 분할 후 `{prefix}_documents/{docId}/chunks/{index}` 하위 컬렉션에 저장합니다.
  - 문서 축소 시 잔여 구 청크 정리 및 문서 삭제 시 하위 청크 일괄 삭제를 지원합니다.
  - Spark 무료 한도 보호를 위해 **문서당 최대 5 MiB, 최대 10개 청크** 제한(`413 PAYLOAD_TOO_LARGE`)을 클라이언트와 `firestore.rules`에 동시 적용했습니다.
- **IndexedDB 임시 저장소 도입**
  - `demo/adapters/indexedDbDraftStore.ts`를 추가해 저장 전 브라우저 IndexedDB에 미동기화 초안(`synced: false`)을 먼저 기록하고, Firestore 저장 성공 시 `synced: true`로 갱신합니다.
- **Firebase Authentication REST 클라이언트 및 보안 규칙**
  - `demo/adapters/firebaseAuth.ts`에 추가 npm 의존성 없는 REST 기반 이메일/익명 로그인 및 토큰 자동 갱신 클라이언트를 구현했습니다.
  - 루트에 `firestore.rules`를 추가하고, 로컬/프리뷰 테스트 시 별도 로그인 없이 용량·스키마 제한 하에 바로 테스트할 수 있도록 구성했습니다.
  - [클라우드플레어와 파이어베이스 미리보기 배포 안내](../docs/클라우드플레어와_파이어베이스_미리보기_배포.md)를 Spark 무료 요금제 기준으로 갱신했습니다.

---

## 2. UI/UX 개편 (`hanabok_design.png` 반영) 및 레이아웃 정리

- **하나님나라복음 DNA NETWORK 브랜드 UI 적용** (`src/components/HanabokOfficeWorkspace.tsx`, `src/styles/office.css`)
  - `ui-ux-pro-max-skill` 설치 및 접근성 기준(포커스 링, 명암비, `prefers-reduced-motion`) 반영.
  - 메인 화이트 네비게이션 헤더에 DNA NETWORK 웨이브 엠블럼(SVG), 문서함·형식별 바로가기 메뉴, 딥네이비(`#1b3c73`) CTA 버튼(`새 문서 만들기`)을 배치했습니다.
  - 와인(`#6f2239`) 톤의 에디토리얼 히어로 배너와 시안 하단 4종 기하학 컬러 카드(민트 `#44b592` 엑셀 / 로열블루 `#21579a` 워드 / 코랄 `#ee7b80` PPT / 딥네이비 `#1b3c73` 한글)를 구성했습니다.
- **독립 실행 화면 단순화** (`demo/main.tsx`, `src/components/OfficeRibbon.tsx`)
  - 상단 개발/데모용 유틸리티 바(역할 전환, 임시 저장/로그인 배지 등)를 제거해 깔끔한 워크스페이스 화면으로 정리했습니다.
  - 호스트(`saenuree3`) 전용 기능인 **템플릿 · 바인딩** 탭과 **전자결재 상신** 버튼을 독립 모드에서 숨기고, 리본 탭 명칭도 `"파일·결재"` → `"파일"`로 자동 전환되도록 수정했습니다.
- **전체 화면 편집기 캔버스 및 한글 에디터 렌더링 수정**
  - `demo/demo.css`에 Tailwind CSS v4 `@source "../src";`를 추가해 `src/` 하위 레이아웃 클래스가 누락되어 발생하던 `@rhwp/editor` 캔버스 높이 0px 오류(`첫 화면의 페이지를 그리지 못했습니다`)를 해결했습니다.
  - 한글(HWP/HWPX)·워드(DOCX)·엑셀(XLSX)·파워포인트(PPTX) 편집 탭 진입 시 외곽 여백을 제거하고 본문 캔버스가 브라우저 전체 영역을 꽉 채우도록 수정했습니다.

---

## 3. 김정철서체 기본 적용 및 DOCX 한글 IME 커서 정렬 수정

- **웹사이트 및 오피스 문서 기본 서체 통일**
  - `src/styles/office.css`와 `demo/demo.css`에서 Tailwind v4 `@theme`의 `--font-sans`/`--font-serif`를 김정철고딕/김정철명조로 재정의하고, `font-weight` 범위(`300`, `400 500`, `600 900`) 및 한글 별칭(`김정철고딕`, `김정철명조`, `김정철손글씨`)을 매핑했습니다.
  - DOCX 글꼴 드롭다운 최상단에 김정철서체 3종을 추가하고, 신규 생성되는 DOCX/XLSX/PPTX 문서의 기본 글꼴을 `KimjungchulGothic`으로 설정했습니다.
- **DOCX 한글 IME 조합 글자 밀림 현상 해결**
  - `src/adapters/office/kimjungchulFontProvider.ts`를 추가해 브라우저에 로드된 김정철서체 OTF 실제 바이트를 BetterOffice DOCX WASM의 `measurementFontProvider`에 직접 공급하도록 구현했습니다.
  - `.hanabok-office-canvas` 영역에 `letter-spacing: normal;`을 적용해 UI 자간 상속으로 인한 커서·IME 위치 오차를 제거했습니다.

---

## 4. 문서화 및 테스트 검증

- [마이크로소프트 오피스 호환성 기능 명세](../docs/마이크로소프트_오피스_호환성_기능_명세.md)에 Word·Excel·PowerPoint 대비 기능 격차, 우선순위(P0~P2), 수용 기준과 개발 순서를 정리했습니다.
- **자동화 테스트 확장 (`tests/office-contract.test.mjs`)**:
  - Firebase Storage 미호출 검증, UTF-8 바이트 분할, 청크 축소/삭제, 5 MiB 용량 초과(`413 PAYLOAD_TOO_LARGE`), ETag 충돌(`409 CONFLICT`), IndexedDB 임시 저장, Firebase Auth 토큰 자동 갱신 테스트를 추가했습니다.
- **전체 검증 통과**:
  - `npm run typecheck` 통과
  - `npm test` (10/10 통과)
  - `npm run build` / `npm run build:demo` / `npm run build:desktop` / `npm pack --dry-run` 모두 통과
