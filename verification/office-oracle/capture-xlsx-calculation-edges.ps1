# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-calculation-edges.mjs
if ($LASTEXITCODE) {throw "Could not prepare the calculation edge cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-891"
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
  foreach ($suffix in @("","-again")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $results = foreach ($row in 1..25) {
      $cell = $sheet.Range("B$row")
      $value = if ($cell.Text.StartsWith("#")) { $cell.Text } else { $cell.Value2 }
      [ordered]@{formula=$cell.Formula;value=$value}
      [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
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
node verification/office-oracle/compare-xlsx-calculation-edges.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
