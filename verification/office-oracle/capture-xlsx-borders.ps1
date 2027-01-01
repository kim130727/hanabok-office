# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-borders.mjs
if ($LASTEXITCODE) {throw "Could not prepare the borders cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-951"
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
      $cells = if ($name -eq "Data") { "A1","B1","C1","C2" } else { "A1" }
      foreach ($address in $cells) {
        $cell = $sheet.Range($address)
        $borders = $cell.Borders
        $lines = foreach ($key in 5,6,7,8,9,10) {
          $line = $borders.Item($key)
          $theme = if ($name -eq "Data" -and (($key -eq 8 -and $address -eq "A1") -or ($key -eq 6 -and $address -eq "C1"))) { $line.ThemeColor } else { 0 }
          [ordered]@{key=$key;style=$line.LineStyle;weight=$line.Weight;color=$line.Color;theme=$theme}
          [void][Runtime.InteropServices.Marshal]::ReleaseComObject($line)
        }
        [ordered]@{
          sheet=$name; address=$address; value=$cell.Value2; lines=@($lines)
          orientation=$cell.Orientation; vertical=$cell.VerticalAlignment; wrap=$cell.WrapText
        }
        [void][Runtime.InteropServices.Marshal]::ReleaseComObject($borders)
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
node verification/office-oracle/compare-xlsx-borders.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
