# Read only the generated workbook. Excel recalculates synthetic dates under both date systems.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-dates.mjs
if ($LASTEXITCODE) {throw "Could not prepare the option cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-811-"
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
  foreach ($suffix in @("1900","1900-again","1904","1904-again")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $addresses = @(1..30 | ForEach-Object { "A$_" }) + @("B3")
    $results = foreach ($address in $addresses) {
      $cell = $sheet.Range($address)
      $text = $cell.Text -replace '^#+$', '#######'
      [ordered]@{address=$address;value=$cell.Value2;display=$text}
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;date1904=$book.Date1904;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-dates.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
