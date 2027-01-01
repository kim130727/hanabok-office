# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-reference-move.mjs
if ($LASTEXITCODE) {throw "Could not prepare the reference move cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-881"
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
    $results = foreach ($name in "Data","Grid") {
      $sheet = $book.Worksheets.Item($name)
      $cells = if ($name -eq "Data") { "H9","I8","I9","I5","J9","I6","K9","I7","L9","E1","E2","E3","M9","N9","I3" } else { "E1","F1" }
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        $value = if ($cell.Text -eq "#REF!") { "#REF!" } else { $cell.Value2 }
        [ordered]@{sheet=$name;address=$address;formula=$cell.Formula;value=$value}
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
      }
      [void][Runtime.InteropServices.Marshal]::ReleaseComObject($sheet)
      $sheet = $null
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-reference-move.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
