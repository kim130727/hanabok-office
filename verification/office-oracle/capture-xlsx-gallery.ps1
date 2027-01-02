param([Parameter(Mandatory)][ValidateSet("rounding","trig","hyperbolic","text","split","legacy","calendar","reference","array","lambda","information","statistics","quantile","distribution","gamma","discrete","inference","regression","forecast","repayment","discount","bond","coupon","advanced","engineering","bitwise","complex","transform","special","database","extended","aggregate","classic","compat","historical")][string]$Group)
$ErrorActionPreference="Stop"
# Use only the synthetic local workbook created immediately below.
if ((Resolve-Path "$PSScriptRoot/../..").Path -ne $PWD.Path) {throw "Run from the project root"}
node "verification/office-oracle/xlsx-$Group-cases.mjs"
if ($LASTEXITCODE) {throw "Fixture creation failed"}
$id=@{rounding=411;trig=421;hyperbolic=431;text=451;split=461;legacy=471;calendar=481;reference=491;array=501;lambda=511;information=521;statistics=531;quantile=541;distribution=551;gamma=561;discrete=571;inference=581;regression=591;forecast=601;repayment=611;discount=621;bond=631;coupon=641;advanced=651;engineering=661;bitwise=671;complex=681;transform=691;special=701;database=711;extended=721;aggregate=731;classic=741;compat=751;historical=761}[$Group]
$prefix=Join-Path $PWD "node_modules\.cache\hanabok-xlsx-$id"
$baseline=if ($Group -eq "lambda") {Get-Content "$prefix-expected.json" -Raw -Encoding utf8 | ConvertFrom-Json}
else {(Get-Content "$PSScriptRoot/xlsx-$Group-baseline.json" -Raw -Encoding utf8 | ConvertFrom-Json).cases}
$differences=0
$localized=0
$cases=Get-Content "$prefix.json" -Raw -Encoding utf8 | ConvertFrom-Json
if ($baseline.Count -ne $cases.Count) {throw "Incomplete fixture"}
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
  if ($expected -is [bool]) {return $actual -is [bool] -and $expected -eq $actual}
  if ($expected -is [string]) {return $actual -is [string] -and [string]::Equals($expected,$actual,[StringComparison]::Ordinal)}
  return $null -ne $expected -and ($actual -is [double] -or $actual -is [long] -or $actual -is [int] -or $actual -is [decimal]) -and [Math]::Abs([double]$expected-[double]$actual) -le 1e-12*[Math]::Abs([double]$expected)
 }
 $measures=for ($i=0;$i -lt $cases.Count;$i++) {
  $cell=$sheet.Range('F'+($i+1))
  $v=$cell.Value2
  if ($v -is [int]) {$v=$cell.Text}
  $original=$cases[$i].original
  # Excel may display implicit intersection on unknown lambda functions and parameters.
  $actualFormula=if ($Group -eq "lambda") {$cell.Formula2.Replace("@_xlpm.","").Replace("_xlpm.","").Replace("@_xlfn.","_xlfn.").Replace("@LET(","LET(")} else {$cell.Formula}
  if ($actualFormula.Replace("_xlfn.","") -cne ('='+$original)) {throw "Unexpected formula $original got $actualFormula"}
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
  $cell=$sheet.Range('G'+($i+1))
  $gallery=$cell.Value2
  if ($gallery -is [int]) {$gallery=$cell.Text}
  $reference=$baseline[$i]
  $native=if ($null -ne $reference.originalExcel) {$reference.originalExcel} else {$reference.excel}
  if ($original -cne $reference.formula -or !(Compare-Result $v $native) -or !(Compare-Result $reference.excel $gallery)) {
    throw "Excel mismatch in $original (Excel $v, gallery $gallery, expected $($reference.excel))"
  }
  if ($Group -in "aggregate","classic","compat","historical") {
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
    $cell=$sheet.Range('H'+($i+1))
    $modern=$cell.Value2
    if ($modern -is [int]) {$modern=$cell.Text}
    if (!(Compare-Result $native $modern)) {
      throw "Modern equivalent mismatch in $original ($native) vs $($cell.Formula) ($modern)"
    }
  }
  # Track known numerical differences separately. Never relax the comparison across the group.
  if ($Group -eq "information" -and $original -ceq 'INFO("recalc")') {
    if (!(Compare-Result $reference.wasm $cases[$i].result)) {throw "Unexpected calculation mode for $original"}
    $localized++
  } elseif ($null -ne $reference.wasm) {
    if (!(Compare-Result $reference.wasm $cases[$i].result)) {throw "WASM baseline changed for $original"}
    $differences++
    Write-Output "Known difference $original Excel $v WASM $($cases[$i].result)" | Out-Host
  } elseif (!(Compare-Result $reference.excel $cases[$i].result)) {
    throw "Unexpected result in $original (Excel $v, gallery $gallery, WASM $($cases[$i].result))"
  }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
  $cell=$null
  [ordered]@{formula=$original;excel=$v}
 }
 $info=[ordered]@{version=$app.Version;build=$app.Build;cases=$measures}
 [IO.File]::WriteAllText("$prefix-excel.json",($info|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
 Write-Output "$($app.Version) $($app.Build) $($measures.Count) cases, $differences known numerical differences"
 if ($localized) {Write-Output "$localized localized calculation mode label checked"}
 Write-Output "See $prefix-excel.json for Excel values compared against the gallery and WASM."
} finally {
 if ($book) {$book.Close($false)}
 if ($app) {$app.Quit()}
 foreach($item in @($cell,$sheet,$book,$app)) {if ($item) {[void][Runtime.InteropServices.Marshal]::ReleaseComObject($item)}}
}
