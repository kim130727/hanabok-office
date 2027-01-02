# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-dimensions.mjs
if ($LASTEXITCODE) {throw "Could not prepare the dimension cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-831"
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
    $results = foreach ($i in @(1,2,3,4,5,6,7,8,1048576)) {
      $j = [Math]::Min($i,16384)
      $row = $sheet.Rows.Item($i)
      $col = $sheet.Columns.Item($j)
      [ordered]@{row=$i;col=$j;rowHidden=$row.Hidden;colHidden=$col.Hidden;height=$row.RowHeight;width=$col.Width;format=$sheet.Cells.Item(1,$j).NumberFormat}
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;formula=$sheet.Range("G1").Formula;total=$sheet.Range("G1").Value2;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-dimensions.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
