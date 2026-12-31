# Check synthetic, unreachable formulas only. Never open a user workbook.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-external.mjs
if ($LASTEXITCODE) {throw "Could not create the offline fixture"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-771"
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
  $sheet = $book.Worksheets.Item(2)
  for ($i=0; $i -lt 10; $i++) {
    $cell = $sheet.Range("A"+($i+1))
    try {
      if ($cell.Formula -cne $expected[$i] -or $cell.Value2 -ne 0) {
        throw "Offline formula mismatch at A$($i+1): $($cell.Formula)"
      }
    } finally { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell) }
  }
  Write-Output "Excel $($app.Version).$($app.Build): 10 offline formulas preserved, no provider evaluation"
} finally {
  if ($book) { $book.Close($false) }
  if ($app) { $app.Quit() }
  foreach ($item in @($sheet,$book,$app)) {
    if ($item) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($item) }
  }
}
