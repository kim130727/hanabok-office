// Run from repository root. The authored chapters precede the generated appendix.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const json = name => JSON.parse(read('compatibility/' + name + '.json'))
const mappings = json('ui-mappings')
const refs = json('benchmark-references')
const evidence = new Map(json('capabilities').groups.map(g => [g.groupId, g]))
const products = { DOCX: 'Word', XLSX: 'Excel', PPTX: 'PowerPoint', CORE: '공통' }
const marker = '<!-- UI-MAPPING-GENERATED -->'
const ids = new Set(), commands = new Set()
const controls = 'Button ToggleButton SplitButton Gallery TaskPane Dialog ComboBox EditableComboBox ColorSplitButton None Direct Status Backstage'.split(' ')
const direct = { 내부:'None', 직접:'Direct', 상태:'Status', 파일:'Backstage' }

function catalog(file, count) {
  const rows = new Map()
  for (const [, id, name] of read('docs/' + file).matchAll(/^\| ((?:DOCX|PPTX|XLSX|CORE)-\d+) \| (.*?) \|/gm)) {
    assert(!rows.has(id), id)
    rows.set(id, name)
  }
  assert.equal(rows.size, count)
  return rows
}
const base = catalog('하나복오피스_1000기능_호환성_명세_v2.0.md', 1000)
const all = catalog('하나복오피스_3000기능_장기개발설계서_v3.0.md', 3000)
for (const [id, name] of base) assert.equal(all.get(id), name, id)
assert.equal(Object.keys(mappings).length, 300)
for (const [gid, group] of Object.entries(mappings)) {
  assert(group.refs.length && group.refs.every(key => refs[key]?.url), gid)
  const entries = Object.entries(group.items)
  assert.equal(entries.length, 10)
  for (const [id, m] of entries) {
    const [product, n] = id.split('-')
    assert.equal(gid, product + '-G' + String(Math.ceil(Number(n)/10)).padStart(2, '0'))
    assert(all.has(id) && !ids.has(id), id)
    ids.add(id)
    if (base.has(id)) assert(evidence.get(gid)?.featureIds.includes(id), id)
    assert(controls.includes(m.control) && m.when && m.icon && ['S','M','L','—'].includes(m.size), id)
    assert(/^[^/]+\/[^/]+$/.test(m.path), id)
    const type = direct[m.path.split('/')[0]]
    if (type) assert.equal(m.control, type, id)
    else assert(!Object.values(direct).includes(m.control), id)
    if (['None','Direct','Status'].includes(type)) assert.equal(m.commandId, null)
    else {
      assert(m.commandId && !commands.has(m.commandId), id)
      commands.add(m.commandId)
    }
  }
}
assert.equal(ids.size, all.size)
const advice = {
  None:'리본 제외 · 원본과 결과 비교', Direct:'포커스와 입력 경계 점검',
  Status:'상태 변경과 복구 안내 확인', Backstage:'작업 권한과 취소 경로 확인',
  Gallery:'한 갤러리로 통합', SplitButton:'기본 실행과 옵션 분리',
  ColorSplitButton:'색상 프리셋 통합', ToggleButton:'혼합 선택 표시 확인',
  TaskPane:'선택과 창 동기화', Dialog:'취소 시 원상 복귀', Button:'실행 가능 상태 확인',
  ComboBox:'검색과 선택 동기화', EditableComboBox:'범위와 단위 검사'
}
for (const [count, rows] of [[1000,base],[3000,all]]) {
  const file = 'docs/하나복오피스_UIUX_벤치마킹_및_' + count + '기능_리본_매핑_통합설계서_v1.0.md'
  const old = read(file)
  assert.equal(old.split(marker).length, 2)
  const lines = [old.split(marker)[0].trimEnd(), '', marker, '', '## 벤치마킹 참조 색인', '']
  for (const [key, ref] of Object.entries(refs))
    lines.push('- [' + key + '](' + ref.url + ') ' + ref.observe)
  let total = 0
  const order = new Map()
  for (const [product, name] of Object.entries(products)) {
    const groups = Object.entries(mappings).filter(([gid,g]) =>
      gid.startsWith(product) && Object.keys(g.items).some(id => rows.has(id)))
    lines.push('', '## ' + product + ' 매핑', '', name + ' · ' + groups.length * 10 + '개', '')
    for (let start = 0; start < groups.length; start += 5) {
      lines.push('- ' + groups.slice(start, start + 5).map(([gid, group]) =>
        '[' + gid.split('-')[1] + ' ' + group.title + '](#' + gid.toLowerCase() + ')'
      ).join(' · '))
    }
    lines.push('')
    for (const [gid, g] of groups) {
      const ev = evidence.get(gid)
      const files = ev?.evidence.hanabokFiles ?? []
      assert(files.every(existsSync), gid)
      lines.push('<a id="' + gid.toLowerCase() + '"></a>', '', '### ' + gid + ' ' + g.title, '',
        '참조 ' + g.refs.join(' · ') + ' ｜ ' + (ev && ev.status !== 'proposed' ?
          (base.has(ev.featureIds[0]) ? 'v2 공통 · ' : 'v3 확장 · ') + ev.capability + ' · ' + ev.status + ' ｜ ' +
          (files.map(f => '[' + f.split('/').at(-1) + '](../' + f + ')').join(' · ') || '근거 경로 미등록')
          : 'v3 확장 · 구현 전 검토'), '',
        '| ID | 기능 · 툴팁 | 진입 경로 | 유형 · 크기 | 순번 | 아이콘 | 조건 | 설계 명령 | 점검·개선 |',
        '|---|---|---|---|---:|---|---|---|---|')
      for (const [id,m] of Object.entries(g.items)) {
        assert(rows.has(id), id)
        const key = product + m.path
        const seq = (order.get(key) ?? 0) + 1
        order.set(key, seq)
        lines.push('| ' + [id, rows.get(id).replaceAll('|','&#124;'), m.path,
          m.control + ' ' + m.size, seq, m.icon, m.when, m.commandId ?? '—', ev?.featureOverrides?.[id]?.status === 'preserve-only' ? '원문 보존 · 삽입과 실행 거부' : advice[m.control]].join(' | ') + ' |')
        total++
      }
      lines.push('')
    }
  }
  assert.equal(total, count)
  const next = lines.join('\n')
  if (process.argv.includes('--check')) assert(old === next, '재생성 필요 ' + file)
  else writeFileSync(file, next)
  console.log(count, '개 매핑 검증', file)
}
