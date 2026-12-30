$ErrorActionPreference="Stop"
# Use only the synthetic local workbook created immediately below.
if ((Resolve-Path "$PSScriptRoot/../..").Path -ne $PWD.Path) {throw "Run from the project root"}
node verification/office-oracle/xlsx-matrix-cases.mjs
if ($LASTEXITCODE) {throw "Fixture creation failed"}
$prefix=Join-Path $PWD "node_modules\.cache\hanabok-xlsx-441"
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
 # Evaluate each unsplit array formula in an unused block of the read-only fixture.
 foreach ($sample in $cases) {
  if ($sample.cells.Count -gt 1) {
    $area=$sheet.Range($sample.range.Replace("H","L").Replace("I","M").Replace("J","N"))
    $area.FormulaArray="="+$sample.formula
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($area)
  }
 }
 $app.CalculateFullRebuild()
 function Compare-Result($expected,$actual) {
  if ($expected -is [string]) {return $actual -is [string] -and $expected -ceq $actual}
  return $null -ne $expected -and ($actual -is [double] -or $actual -is [long] -or $actual -is [int] -or $actual -is [decimal]) -and [Math]::Abs([double]$expected-[double]$actual) -le 1e-12*[Math]::Abs([double]$expected)
 }
 function Read-Value($area,$index) {
  $item=$area.Item($index)
  try {
   $value=$item.Value2
   if ($value -is [int]) {return $item.Text}
   return $value
  } finally {[void][Runtime.InteropServices.Marshal]::ReleaseComObject($item)}
 }
 $total=0
 $measures=foreach ($sample in $cases) {
  $area=$sheet.Range($sample.range)
  $reference=$sheet.Range($sample.range.Replace("H","L").Replace("I","M").Replace("J","N"))
  $values=for ($i=1;$i -le $sample.cells.Count;$i++) {
   $total++
   $actual=Read-Value $area $i
   $expected=if ($sample.cells.Count -gt 1) {Read-Value $reference $i} else {$actual}
   $engine=$sample.cells[$i-1].value
   if ($sample.bounds) {
    foreach ($n in @($actual,$engine)) {
     if ($null -eq $n -or $n -is [string] -or $n -lt $sample.bounds[0] -or $n -gt $sample.bounds[1] -or
        ($sample.formula -eq "RAND()" -and $n -ge 1) -or
        ($sample.formula -ne "RAND()" -and [Math]::Floor([double]$n) -ne $n)) {throw "Out of bounds $($sample.formula) $n"}
    }
   } elseif (!(Compare-Result $expected $actual) -or !(Compare-Result $expected $engine)) {
    throw "Mismatch $($sample.formula) element $i Excel [$expected] gallery [$actual] engine [$engine]"
   }
   $expected
  }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($reference)
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($area)
  if ($sample.bounds) {[ordered]@{formula=$sample.formula;bounds=$sample.bounds}}
  else {[ordered]@{formula=$sample.formula;values=@($values)}}
 }
 $info=[ordered]@{version=$app.Version;build=$app.Build;cases=$measures}
 [IO.File]::WriteAllText("$prefix-excel.json",($info|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
 Write-Output "$($app.Version) $($app.Build) $($measures.Count) cases, $total cells"
 Write-Output "See $prefix-excel.json for Excel values compared against the gallery and WASM."
} finally {
 if ($book) {$book.Close($false)}
 if ($app) {$app.Quit()}
 foreach($item in @($cell,$sheet,$book,$app)) {if ($item) {[void][Runtime.InteropServices.Marshal]::ReleaseComObject($item)}}
}
