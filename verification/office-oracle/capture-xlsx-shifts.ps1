# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-shifts.mjs
if ($LASTEXITCODE) {throw "Could not prepare the dimension cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-841"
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
    $results = foreach ($address in @("A1","A3","A4","A5","A6","A7","B2","C2","D2","F2","H1","I1")) {
      $cell = $sheet.Range($address)
      [ordered]@{address=$address;value=$cell.Value2;formula=$cell.Formula;format=$cell.NumberFormat}
    }
    $check=$book.Worksheets.Item(2).Range("A1")
    $report = [ordered]@{version=$app.Version;build=$app.Build;ref=$check.Formula;linked=$check.Value2;rowHidden=$sheet.Rows.Item(5).Hidden;colHidden=$sheet.Columns.Item(5).Hidden;height=$sheet.Rows.Item(6).RowHeight;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-shifts.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
