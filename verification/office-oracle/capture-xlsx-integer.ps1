$ErrorActionPreference="Stop"
# Use only the synthetic local workbook created immediately below.
if ((Resolve-Path "$PSScriptRoot/../..").Path -ne $PWD.Path) {throw "Run from the project root"}
node verification/office-oracle/xlsx-integer-cases.mjs
if ($LASTEXITCODE) {throw "Fixture creation failed"}
$prefix=Join-Path $PWD "node_modules\.cache\hanabok-xlsx-401"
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
 $measures=for ($i=0;$i -lt $cases.Count;$i++) {
  $cell=$sheet.Range('F'+($i+1))
  $v=$cell.Value2
  if ($v -is [int]) {$v=$cell.Text}
  $original=$cases[$i].formula
  $record=[ordered]@{formula=$original;excel=$v}
  if ($cell.Formula -cne ('='+$original)) { $record.excelFormula=$cell.Formula }
  if ($v -ne $cases[$i].result) {throw "Unexpected result in $original"}
  $record
 }
 $info=[ordered]@{version=$app.Version;build=$app.Build;cases=$measures}
 [IO.File]::WriteAllText("$prefix-excel.json",($info|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
 Write-Output "$($app.Version) $($app.Build) $($measures.Count)"
 Write-Output "See $prefix-excel.json for Excel values and any changed formulas."
} finally {
 if ($book) {$book.Close($false)}
 if ($app) {$app.Quit()}
 foreach($item in @($cell,$sheet,$book,$app)) {if ($item) {[void][Runtime.InteropServices.Marshal]::ReleaseComObject($item)}}
}
