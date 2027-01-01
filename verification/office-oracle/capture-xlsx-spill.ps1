# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-spill.mjs
if ($LASTEXITCODE) {throw "Could not prepare the spill cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-921"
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
  foreach ($suffix in @("-small","-large","-deleted","-created")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $app.CalculateFullRebuild()
    $results = foreach ($name in "Data") {
      $sheet = $book.Worksheets.Item($name)
      $cells = "B1","B2","B3","B4","B6","D1","E2","H1","H2"
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        $value = if ($cell.Text -eq "#REF!") { "#REF!" } else { $cell.Value2 }
        [ordered]@{sheet=$name;address=$address;formula=$cell.Formula2;value=$value}
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($cell)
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
node verification/office-oracle/compare-xlsx-spill.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
