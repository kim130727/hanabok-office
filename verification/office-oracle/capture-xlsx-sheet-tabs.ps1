# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-sheet-tabs.mjs
if ($LASTEXITCODE) {throw "Could not prepare the sheet cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-851"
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
  foreach ($suffix in @("-group","","-again")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $results = foreach ($ws in $book.Worksheets) {
      [ordered]@{name=$ws.Name;visible=[int]$ws.Visible;a=$ws.Range("A1").Value2;b=$ws.Range("B2").Value2;c=$ws.Range("C2").Value2;format=$ws.Range("C2").NumberFormat;d=$ws.Range("D2").Value2}
    }
    $selected = foreach ($tab in $book.Windows.Item(1).SelectedSheets) { $tab.Name }
    $report = [ordered]@{version=$app.Version;build=$app.Build;active=$book.ActiveSheet.Name;selected=@($selected);ref=$book.Worksheets.Item(5).Range("D2").Formula;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-sheet-tabs.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
