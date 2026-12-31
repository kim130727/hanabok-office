# Check synthetic, unreachable formulas only. Never open a user workbook.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-version.mjs
if ($LASTEXITCODE) {throw "Could not create the offline fixture"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-781"
$expected = Get-Content "$prefix.json" -Raw -Encoding UTF8 | ConvertFrom-Json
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
  $book = $app.Workbooks.Open("$prefix.xlsx", 0, $true)
  $app.CalculateFullRebuild()
  $sheet = $book.Worksheets.Item(1)
  $count = 0
  foreach ($item in $expected.cells.PSObject.Properties) {
    $cell = $sheet.Range($item.Name)
    try {
      $actual = $cell.Value2
      if ($item.Value -is [string]) {
        $match = [string]$actual -ceq $item.Value
      } elseif ($item.Value -is [bool]) {
        $match = $actual -is [bool] -and $actual -eq $item.Value
      } else {
        $match = $actual -is [double] -and $actual -eq $item.Value
      }
      if (!$match) { throw "Mismatch $($item.Name) [$actual] expected [$($item.Value)] $($cell.Formula2)" }
      $count++
    } finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell) }
  }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet)
  $sheet = $book.Worksheets.Item(2)
  for ($i=0; $i -lt 5; $i++) {
    $cell = $sheet.Range("A"+($i+1))
    try {
      if ($cell.Formula.Replace("_xlfn.","") -cne $expected.formulas[$i] -or $cell.Value2 -ne 0) {
        throw "Offline formula mismatch at A$($i+1): $($cell.Formula)"
      }
    } finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell) }
  }
  Write-Output "Excel $($app.Version).$($app.Build): $count matching results, 5 offline formulas preserved, no provider evaluation"
} finally {
  if ($book) { $book.Close($false) }
  if ($app) { $app.Quit() }
  foreach ($item in @($sheet,$book,$app)) {
    if ($item) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($item) }
  }
}
