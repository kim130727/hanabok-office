# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-recalculation.mjs
if ($LASTEXITCODE) {throw "Could not prepare the recalculation cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-901"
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
    $results = foreach ($name in "Inputs","Summary") {
      $sheet = $book.Worksheets.Item($name)
      $cells = if ($name -eq "Inputs") { "B1","C1","D1","E1","F1","G1","H1","I1","J128" } else { "A1","B1","C1","D1" }
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        $value = if ($cell.Text -eq "#NAME?") { "#NAME?" } else { $cell.Value2 }
        [ordered]@{sheet=$name;address=$address;formula=$cell.Formula;value=$value}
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
node verification/office-oracle/compare-xlsx-recalculation.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
