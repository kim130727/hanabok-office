# 하나복오피스 향후 개발

[기술 문서](../docs/README.md) · [저장소 안내](../README.md)

## XLSX-751~760 레거시 분포 호환 2

[버전 기록](../version/ver0.2.0.md)의 다음 작업이다. [3,000기능 장기 설계](../docs/하나복오피스_3000기능_장기개발설계서_v3.0.md)의 XLSX-G76과 [직전 구현](../docs/하나복오피스_XLSX_레거시_분포_함수_호환_1.md)을 기준으로 진행한다.

- [ ] FDIST, FINV, FTEST, GAMMADIST, GAMMAINV, HYPGEOMDIST, LOGINV, LOGNORMDIST, NEGBINOMDIST, NORMDIST의 인수·경계값·오류 결과를 비교한다.
- [ ] 원식과 함수 모음에서 입력한 식을 저장하고 다시 열어 Excel과 WASM 결과 차이를 기록한다.
- [ ] 검증한 항목만 기능 계약과 리본 매핑에 반영하고 [회귀 검증](../docs/리본_시각_회귀_검증.md) 결과를 버전 기록에 남긴다.
