# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-structured-table.mjs
if ($LASTEXITCODE) {throw "Could not prepare the structured-table cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-1041"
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
    $results = foreach ($name in "Rows","Columns","Headers","Rename","Remove","Numbers","Mean","Limits","Custom","NoFilter") {
      $sheet = $book.Worksheets.Item($name)
      $table = $sheet.ListObjects.Item(1)
      [ordered]@{
        sheet=$name; range=$table.Range.Address($false,$false); count=$table.ListColumns.Count
        headers=@($table.ListColumns | ForEach-Object { $_.Name })
        filter=$table.ShowAutoFilter; total=$table.ShowTotals; name=$table.Name
        first=$sheet.Range("C6").Value2; second=$sheet.Range("D6").Value2
        sum=$sheet.Range("G2").Text; marker=$sheet.Range("G4").Value2
      }
      [void][Runtime.InteropServices.Marshal]::ReleaseComObject($table)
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
node verification/office-oracle/compare-xlsx-structured-table.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
