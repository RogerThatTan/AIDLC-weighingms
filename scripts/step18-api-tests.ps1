$ErrorActionPreference = 'Continue'
$base = 'http://127.0.0.1:3001'
$logPath = Join-Path (Get-Location) 'evidence\STEP-18-api-tests.txt'
$sb = New-Object System.Text.StringBuilder

function Log([string]$s) {
  [void]$sb.AppendLine($s)
  Write-Host $s
}

function Section([string]$title) {
  Log ''
  Log ('=' * 72)
  Log $title
  Log ('=' * 72)
}

function RunCurl([string]$label, [string[]]$curlArgs) {
  Log ''
  Log "# $label"
  $display = 'curl.exe -s -w "\nHTTP_CODE:%{http_code}" ' + ($curlArgs -join ' ')
  Log "COMMAND: $display"
  $raw = & curl.exe -s -w "`nHTTP_CODE:%{http_code}" @curlArgs 2>&1 | Out-String
  Log 'RESPONSE:'
  Log $raw.TrimEnd()
}

Section 'STEP 18 — Dummy API tests'
Log "Base URL: $base"
Log "Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Log 'Port: 3001 (actual API listen port)'

RunCurl 'health' @("$base/api/health")

Section 'OrgaTEX'
RunCurl 'GET /api/batches' @("$base/api/batches")
RunCurl 'GET /api/batches/B-24187' @("$base/api/batches/B-24187")
RunCurl 'GET /api/batches/B-24187/recipe' @("$base/api/batches/B-24187/recipe")

$consFile = Join-Path $env:TEMP 'step18-consumption.json'
@'
{"operator":"STEP-18","components":[{"componentId":"DYE-4471-Y","code":"DYE-4471","name":"Remazol Yellow RGB","actualWeight":94.1,"unit":"g","lot":"2026-0387","container":"C-12","tare":214,"weighingResult":"within_range"}]}
'@ | Set-Content -Path $consFile -Encoding ascii

RunCurl 'POST /api/batches/B-24187/consumption (success)' @(
  '-X', 'POST', "$base/api/batches/B-24187/consumption",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$consFile"
)
RunCurl 'POST /api/batches/B-FAIL-WRITEBACK/consumption (forced failure)' @(
  '-X', 'POST', "$base/api/batches/B-FAIL-WRITEBACK/consumption",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$consFile"
)
RunCurl 'GET /api/batches/NO-SUCH-BATCH (404)' @("$base/api/batches/NO-SUCH-BATCH")

Section 'Scale'
RunCurl 'GET /api/scales' @("$base/api/scales")
foreach ($id in @('precision', 'floor')) {
  RunCurl "GET /api/scales/$id/status" @("$base/api/scales/$id/status")
  RunCurl "GET /api/scales/$id/weight" @("$base/api/scales/$id/weight")
  RunCurl "POST /api/scales/$id/tare" @('-X', 'POST', "$base/api/scales/$id/tare")
  RunCurl "GET /api/scales/$id/weight (after tare)" @("$base/api/scales/$id/weight")
}

Section 'Scanner'
$matchFile = Join-Path $env:TEMP 'step18-scan-match.json'
$mismatchFile = Join-Path $env:TEMP 'step18-scan-mismatch.json'
'{"kind":"material","expectedCode":"DYE-4471","scannedCode":"DYE-4471"}' | Set-Content $matchFile -Encoding ascii
'{"kind":"material","expectedCode":"DYE-4471","scannedCode":"WRONG"}' | Set-Content $mismatchFile -Encoding ascii

RunCurl 'POST /api/scanner/verify (match)' @(
  '-X', 'POST', "$base/api/scanner/verify",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$matchFile"
)
RunCurl 'POST /api/scanner/verify (mismatch)' @(
  '-X', 'POST', "$base/api/scanner/verify",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$mismatchFile"
)

Section 'Printer / tickets'
$fixFile = Join-Path (Get-Location) 'data\ticket-fixture.json'
$badFile = Join-Path $env:TEMP 'step18-ticket-bad.json'
'{"batchId":"B-24187"}' | Set-Content $badFile -Encoding ascii

RunCurl 'POST /api/tickets (valid fixture)' @(
  '-X', 'POST', "$base/api/tickets",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$fixFile"
)
RunCurl 'POST /api/tickets (invalid payload)' @(
  '-X', 'POST', "$base/api/tickets",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$badFile"
)
$unavailFile = Join-Path $env:TEMP 'step18-printer-unavail.json'
$readyFile = Join-Path $env:TEMP 'step18-printer-ready.json'
'{"status":"UNAVAILABLE"}' | Set-Content $unavailFile -Encoding ascii
'{"status":"READY"}' | Set-Content $readyFile -Encoding ascii
RunCurl 'POST /api/printer/training-status UNAVAILABLE' @(
  '-X', 'POST', "$base/api/printer/training-status",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$unavailFile"
)
RunCurl 'POST /api/tickets (forced printer failure)' @(
  '-X', 'POST', "$base/api/tickets",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$fixFile"
)
RunCurl 'POST /api/printer/training-status READY (restore)' @(
  '-X', 'POST', "$base/api/printer/training-status",
  '-H', 'Content-Type: application/json',
  '--data-binary', "@$readyFile"
)

Section 'Observed HTTP codes (from responses above)'
Log 'Expect: batches/detail/recipe 200; consumption 200; writeback fail 502; unknown 404'
Log 'Expect: scales/status/weight/tare 200 (precision + floor)'
Log 'Expect: scanner match 200; mismatch 409'
Log 'Expect: ticket valid 200; invalid 400; printer down 503'
Log ''
Log 'STEP 18 complete. Do NOT start STEP 19 / UI.'
Log 'Next after confirmation: Bolt 004-weighing-station (DDD) -> 005 -> 006.'

[System.IO.File]::WriteAllText($logPath, $sb.ToString())
Write-Host "Wrote $logPath"
