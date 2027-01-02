# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-paste-special.mjs
if ($LASTEXITCODE) {throw "Could not prepare the paste-special cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-991"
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
      $cells = if ($name -eq "Data") { "D1","D2","E1","F1","G1","D3","D4","H1","D5","D6","D7","B3","B6","C6","I1","B1" } else { "A1" }
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        $note = if ($address -in "D6","B6","C6") { $cell.Comment.Text() }
        $validation = if ($address -eq "D7") { $cell.Validation.Formula1 }
        $limit = if ($address -eq "D7") { $cell.Validation.Formula2 }
        $bottom = if ($address -eq "D5") { $cell.Borders.Item(9).LineStyle }
        $left = if ($address -eq "D5") { $cell.Borders.Item(7).LineStyle }
        [ordered]@{
          note=$note; validation=$validation; limit=$limit; bottom=$bottom; left=$left
          width=$cell.ColumnWidth; bold=$cell.Font.Bold; italic=$cell.Font.Italic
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
node verification/office-oracle/compare-xlsx-paste-special.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
