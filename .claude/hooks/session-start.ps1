$p = Join-Path $PSScriptRoot "..\..\HR\HR_WORKLOG.md"
if (Test-Path $p) {
  $lines = Get-Content $p
  $tail = $lines | Select-Object -Last 80
  "## Konteks awal sesi: HR_WORKLOG (80 baris terakhir)"
  ""
  ($tail -join "`n")
}
