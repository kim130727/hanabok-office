# Read only the generated workbook. Excel recalculates the edited worksheet.
$ErrorActionPreference = "Stop"
node verification/office-oracle/write-xlsx-ranges.mjs
if ($LASTEXITCODE) {throw "Could not prepare the range cases"}
$prefix = Join-Path $PWD "node_modules\.cache\hanabok-xlsx-821"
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
    $sheet = $book.Worksheets.Item(1)
    $app.CalculateFullRebuild()
    $addresses = @("A1","A2","A3","B2","C2","B3","C3","G1","G2","A4","D4","Z4","F1","F5","F100","A5","D1","E1")
    $results = foreach ($address in $addresses) {
      $cell = $sheet.Range($address)
      $formula = if ($cell.HasFormula) { $cell.Formula } else { $null }
      [ordered]@{address=$address;value=$cell.Value2;formula=$formula;bold=$cell.Font.Bold;format=$cell.NumberFormat;wrap=$cell.WrapText;note=($null -ne $cell.Comment);links=$cell.Hyperlinks.Count}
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
node verification/office-oracle/compare-xlsx-ranges.mjs
if ($LASTEXITCODE) {throw "Excel result mismatch"}
