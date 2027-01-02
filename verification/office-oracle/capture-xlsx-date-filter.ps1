# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-date-filter.mjs
if ($LASTEXITCODE) {throw "Could not prepare the date-filter cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-1031"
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
    $app.CalculateFullRebuild()
    $results = foreach ($name in "Today","Yesterday","Week","PreviousMonth","Quarter","CurrentYear","Groups","Again","Independent","Visible") {
      $sheet = $book.Worksheets.Item($name)
      $filter = $sheet.AutoFilter
      $visible = @(2..8 | Where-Object { -not $sheet.Rows.Item($_).Hidden })
      $column = $filter.Filters.Item(2)
      $on = $column.On
      $operator = $column.Operator
      [void]$filter.ApplyFilter()
      $again = @(2..8 | Where-Object { -not $sheet.Rows.Item($_).Hidden })
      [ordered]@{
        sheet=$name; visible=$visible; reapplied=$again; range=$filter.Range.Address()
        on=$on; other=$filter.Filters.Item(1).On; operator=$operator; first=$sheet.Range("D2").Value2
      }
      foreach ($part in @($column,$filter)) { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($part) }
      [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet)
      $sheet = $null
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;mode=$app.Calculation;iteration=$app.Iteration;count=$app.MaxIterations;delta=$app.MaxChange;cases=@($results)}
    $json = $report | ConvertTo-Json -Depth 6
    [IO.File]::WriteAllText("$prefix$suffix-excel.json",$json,[Text.UTF8Encoding]::new($false))
    Write-Output "Excel $($app.Version).$($app.Build) $suffix $($results.Count) cases"
    $book.Close($false)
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
node verification/office-oracle/compare-xlsx-date-filter.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
