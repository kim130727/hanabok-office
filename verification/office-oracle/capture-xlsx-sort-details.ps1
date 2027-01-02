# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-sort-details.mjs
if ($LASTEXITCODE) {throw "Could not prepare the sort-details cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-1011"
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
    $results = foreach ($name in "Data","Font","Icon","Custom","Across","Case","Number","Blank","Errors","Merged") {
      $sheet = $book.Worksheets.Item($name)
      $ids = if ($name -eq "Across") { $sheet.Range("B2:F2").Value2 } else { $sheet.Range("B2:B6").Value2 }
      $hidden = if ($name -eq "Across") { $sheet.Columns.Item(4).Hidden } else { $sheet.Rows.Item(4).Hidden }
      $sort = if ($name -eq "Data") { $sheet.AutoFilter.Sort } else { $sheet.Sort }
      $key = if ($sort.SortFields.Count) { $sort.SortFields.Item(1).Key.Address() }
      [ordered]@{
        sheet=$name; ids=@($ids); hidden=$hidden; key=$key
        formula=$sheet.Range("C2").Formula; total=$sheet.Range("C2").Value2
        fill=$sheet.Range("A2").Interior.Color; font=$sheet.Range("A2").Font.Color
        merged=$sheet.Range("A2").MergeCells
      }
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
node verification/office-oracle/compare-xlsx-sort-details.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
