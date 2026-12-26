# Only run on the repository's trusted golden fixtures.
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot/../.."
$baseline = Get-Content "$PSScriptRoot/oracle-baseline.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$office = Get-ItemProperty 'HKLM:/Software/Microsoft/Office/ClickToRun/Configuration'
$report = [ordered]@{
    capturedUtc = [DateTime]::UtcNow.ToString('o')
    product = $office.ProductReleaseIds
    build = $office.VersionToReport
    channel = $office.AudienceData
    results = @()
}
foreach ($fixture in $baseline.fixtures) {
    $app = $doc = $sheet = $cell = $null
    $file = (Resolve-Path (Join-Path $root $fixture.path)).Path
    if ($fixture.format -eq 'xlsx') {
        $file = (Resolve-Path "$PSScriptRoot/../../node_modules/.cache/office-budget.xlsx").Path
    }
    $result = [ordered]@{ id = $fixture.id; sha256 = (Get-FileHash $file).Hash; ok = $false }
    Write-Host "Checking $($fixture.id)"
    try {
        switch ($fixture.format) {
            'docx' {
                $app = New-Object -ComObject Word.Application
                $app.AutomationSecurity = 3
                $doc = $app.Documents.Open($file, $false, $true, $false)
                $result.pages = $doc.ComputeStatistics(2)
                $result.tables = $doc.Tables.Count
                $result.ok = $result.pages -eq 2 -and $result.tables -ge 1
            }
            'xlsx' {
                $app = New-Object -ComObject Excel.Application
                $app.AutomationSecurity = 3
                $app.EnableEvents = $false
                $doc = $app.Workbooks.Open($file, 0, $true)
                $app.CalculateFullRebuild()
                $sheet = $doc.Worksheets.Item(1)
                $result.cells = foreach ($case in $fixture.oracleCells) {
                    $cell = $sheet.Range($case.cell)
                    $value = $cell.Value2
                    $matches = if ($case.expectedValue -is [string]) {
                        $value -is [string] -and $value -ceq $case.expectedValue
                    } else {
                        $value -is [double] -and [Math]::Abs($value - $case.expectedValue) -le [double]$case.tolerance
                    }
                    [ordered]@{ cell = $case.cell; value = $value; ok = $matches -and $cell.Formula -ceq ('=' + $case.expectedFormula) }
                }
                $result.namedRange = $doc.Names.Item('OfficeBudget').RefersToRange.Address()
                $result.fitWidth = $sheet.PageSetup.FitToPagesWide
                $result.landscape = $sheet.PageSetup.Orientation -eq 2
                $result.ok = $result.namedRange -ceq '$A$1:$D$5' -and $result.landscape -and $result.fitWidth -eq 1 -and
                    $result.cells.Count -gt 0 -and !($result.cells | Where-Object { !$_.ok })
            }
            'pptx' {
                # PowerPoint can share an existing process. Never quit it or change global settings.
                $app = New-Object -ComObject PowerPoint.Application
                $doc = $app.Presentations.Open($file, -1, 0, 0)
                $result.slides = $doc.Slides.Count
                $result.ratio = $doc.PageSetup.SlideWidth / $doc.PageSetup.SlideHeight
                $result.ok = $result.slides -eq 2 -and [Math]::Abs($result.ratio - 16/9) -lt 0.001
            }
        }
    } catch {
        $result.ok = $false
        $result.errorCode = $_.Exception.HResult
        Write-Warning $_.Exception.Message
    } finally {
        try {
            if ($doc) {
                if ($fixture.format -eq 'pptx') { $doc.Close() } else { $doc.Close($false) }
            }
        } finally {
            if ($app -and $fixture.format -ne 'pptx') { $app.Quit() }
            $app = $doc = $sheet = $cell = $null
            [GC]::Collect()
            [GC]::WaitForPendingFinalizers()
        }
    }
    $report.results += $result
}
$json = $report | ConvertTo-Json -Depth 6
$json
[IO.File]::WriteAllText("$root/reports/office-capture.json", $json + "`n")
if ($report.results | Where-Object { !$_.ok }) { exit 1 }
