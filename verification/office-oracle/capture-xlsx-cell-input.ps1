# Read only the generated workbook. Excel recalculates the two test formulas.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-cell-input.mjs
if ($LASTEXITCODE) {throw "Could not prepare the option cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-801"
$cases = Get-Content "$prefix.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$app = $book = $sheet = $null
try {
  $app = New-Object -ComObject Excel.Application
  if ($app.Visible -or $app.Workbooks.Count) {
    $app = $null
    throw "Excel is busy"
  }
  $app.AutomationSecurity = 3
  $app.EnableEvents = $false
  $app.DisplayAlerts = $false
  foreach ($suffix in @("", "-again")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $results = foreach ($case in $cases) {
      $anchor = $sheet.Range($case.address)
      $value = $anchor.Value2
      $kind = if ($sheet.Evaluate("ISBLANK(" + $case.address + ")")) {"empty"}
        elseif ($value -is [bool]) {"bool"}
        elseif ($value -is [string]) {"text"}
        elseif ($value -is [double]) {"number"}
        else {"unexpected"}
      $formula = if ($anchor.HasFormula) {$anchor.Formula2} else {$null}
      [ordered]@{address=$case.address;kind=$kind;value=$value;formula=$formula}
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;cases=@($results)}
    $json = $report | ConvertTo-Json -Depth 6
    [IO.File]::WriteAllText("$prefix$suffix-excel.json",$json,[Text.UTF8Encoding]::new($false))
    Write-Output "Excel $($app.Version).$($app.Build) $suffix $($results.Count) cases"
    $book.Close($false)
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet)
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($book)
    $book = $sheet = $null
  }
} finally {
  if ($book) { $book.Close($false) }
  if ($app) { $app.Quit() }
  foreach ($item in @($sheet,$book,$app)) {
    if ($item) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($item) }
  }
}
node verification/office-oracle/compare-xlsx-cell-input.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
