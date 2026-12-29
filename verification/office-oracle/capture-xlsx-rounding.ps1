$ErrorActionPreference="Stop"
# Use only the synthetic local workbook created immediately below.
if ((Resolve-Path "$PSScriptRoot/../..").Path -ne $PWD.Path) {throw "Run from the project root"}
node verification/office-oracle/xlsx-rounding-cases.mjs
if ($LASTEXITCODE) {throw "Fixture creation failed"}
$prefix=Join-Path $PWD "node_modules\.cache\hanabok-xlsx-411"
$cases=Get-Content "$prefix.json" -Raw -Encoding utf8 | ConvertFrom-Json
$app=$book=$sheet=$cell=$null
try {
 $app=New-Object -ComObject Excel.Application
 if ($app.Visible -or $app.Workbooks.Count -ne 0) { $app=$null; throw "Independent Excel instance unavailable" }
 $app.AutomationSecurity=3
 $app.EnableEvents=$false
 $app.DisplayAlerts=$false
 $book=$app.Workbooks.Open("$prefix.xlsx",0,$true)
 $sheet=$book.Worksheets.Item(1)
 $app.CalculateFullRebuild()
 function Compare-Result($expected,$actual) {
  if ($expected -is [string]) {return $actual -is [string] -and $expected -ceq $actual}
  return $null -ne $expected -and ($actual -is [double] -or $actual -is [long] -or $actual -is [int] -or $actual -is [decimal]) -and [Math]::Abs([double]$expected-[double]$actual) -le 1e-12*[Math]::Abs([double]$expected)
 }
 $measures=for ($i=0;$i -lt $cases.Count;$i++) {
  $cell=$sheet.Range('F'+($i+1))
  $v=$cell.Value2
  if ($v -is [int]) {$v=$cell.Text}
  $original=$cases[$i].original
  if ($cell.Formula -cne ('='+$original)) {throw "Unexpected formula $original"}
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
  $cell=$sheet.Range('G'+($i+1))
  $gallery=$cell.Value2
  if ($gallery -is [int]) {$gallery=$cell.Text}
  if (!(Compare-Result $v $gallery) -or !(Compare-Result $v $cases[$i].result)) {
    throw "Unexpected result in $original (Excel $v, gallery $gallery, WASM $($cases[$i].result))"
  }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
  $cell=$null
  [ordered]@{formula=$original;excel=$v}
 }
 $info=[ordered]@{version=$app.Version;build=$app.Build;cases=$measures}
 [IO.File]::WriteAllText("$prefix-excel.json",($info|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
 Write-Output "$($app.Version) $($app.Build) $($measures.Count)"
 Write-Output "See $prefix-excel.json for Excel values compared against the gallery and WASM."
} finally {
 if ($book) {$book.Close($false)}
 if ($app) {$app.Quit()}
 foreach($item in @($cell,$sheet,$book,$app)) {if ($item) {[void][Runtime.InteropServices.Marshal]::ReleaseComObject($item)}}
}
