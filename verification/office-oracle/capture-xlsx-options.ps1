# Read only the generated workbook. Excel recalculates direct formulas and spills.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-options.mjs
if ($LASTEXITCODE) {throw "Could not prepare the option cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-791"
$cases = Get-Content "$prefix.json" -Raw -Encoding UTF8 | ConvertFrom-Json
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
  foreach ($suffix in @("", "-again")) {
    $book = $app.Workbooks.Open("$prefix$suffix.xlsx",0,$true)
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $results = foreach ($case in $cases) {
      $anchor = $sheet.Range($case.address)
      $region = $anchor
      if ($anchor.HasSpill) { $region = $anchor.SpillingToRange }
      $values = foreach ($cell in $region.Cells) {
        $v = $cell.Value2
        if ($v -is [int]) { $cell.Text } else { $v }
      }
      [ordered]@{address=$case.address;formula=$anchor.Formula2;rows=$region.Rows.Count;cols=$region.Columns.Count;values=@($values)}
    }
    $report = [ordered]@{version=$app.Version;build=$app.Build;cases=@($results)}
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
node verification/office-oracle/compare-xlsx-options.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
