# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-auto-fill.mjs
if ($LASTEXITCODE) {throw "Could not prepare the auto-fill cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-1001"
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
    $results = foreach ($name in "Data","Archive") {
      $sheet = $book.Worksheets.Item($name)
      $cells = if ($name -eq "Data") { "A2","A3","B2","B3","C2","C3","D2","D3","D4","E2","E3","F2","F3","G2","G3","H2","H3","I2","I3","J1","J2","J3","J4","J5","K3","K4","L1" } else { "A1" }
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        [ordered]@{
          bold=$cell.Font.Bold; italic=$cell.Font.Italic
          sheet=$name; address=$address; value=$cell.Value2; text=$cell.Text
          code=$cell.NumberFormat; formula=$cell.Formula
        }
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
node verification/office-oracle/compare-xlsx-auto-fill.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
