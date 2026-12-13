param(
  [string]$Xlsx = "",
  [switch]$Live,
  [switch]$Local,
  [switch]$SkipTests,
  [switch]$NoOpen,
  [switch]$Check,
  [int]$Port = 5173
)

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Step($text) { Write-Host "`n==> $text" }
function Fail($text) { Write-Host "`nFAILED: $text" -ForegroundColor Red; exit 1 }
function Run($exe, [string[]]$arguments) {
  & $exe @arguments
  if ($LASTEXITCODE -ne 0) { Fail "$exe $($arguments -join ' ')" }
}

$realDir = "test/fixtures/real"
$target = Join-Path $realDir "Barhalioun_Families.xlsx"
$useLocal = $Local -or ($Xlsx -ne "" -and -not $Live)

Step "Checking tools"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail "Node.js is not installed (need version 22 or later)" }
$nodeMajor = [int](node -p "process.versions.node.split('.')[0]")
if ($nodeMajor -lt 22) { Fail "Node.js $nodeMajor found, need 22 or later" }
if (-not (Test-Path node_modules)) { Run npm @("install") }

New-Item -ItemType Directory -Force -Path $realDir | Out-Null
if (-not $useLocal) {
  Step "Downloading the current workbook from Google Sheets"
  $sheetId = $env:FAMILY_SHEET_ID
  $idFile = Join-Path $realDir "sheet-id.txt"
  if (-not $sheetId -and (Test-Path $idFile)) { $sheetId = (Get-Content $idFile -Raw).Trim() }
  if (-not $sheetId) { Fail "no sheet id: put it in $idFile or set FAMILY_SHEET_ID, or run with -Local" }
  $tmp = "$target.download"
  try {
    try {
      Invoke-WebRequest -UseBasicParsing -TimeoutSec 120 -OutFile $tmp "https://docs.google.com/spreadsheets/d/$sheetId/export?format=xlsx"
    } catch {
      Invoke-WebRequest -UseBasicParsing -TimeoutSec 120 -OutFile $tmp "https://drive.google.com/uc?export=download&id=$sheetId"
    }
  } catch {
    Remove-Item $tmp -ErrorAction SilentlyContinue
    Fail "download failed (is the sheet still readable by link?). Run with -Local to use the file on disk"
  }
  $head = [System.IO.File]::ReadAllBytes((Resolve-Path $tmp).Path)[0..1]
  if (-not ($head[0] -eq 0x50 -and $head[1] -eq 0x4B)) {
    Remove-Item $tmp -ErrorAction SilentlyContinue
    Fail "download is not an xlsx file (the sheet may need sign-in). Run with -Local"
  }
  Move-Item $tmp $target -Force
  Write-Host "Downloaded $((Get-Item $target).Length) bytes"
} else {
  Step "Copying the local workbook into $realDir"
  if (-not $Xlsx) { $Xlsx = "../Barhalioun_Families.xlsx" }
  if (Test-Path $Xlsx) {
    $from = (Resolve-Path $Xlsx).Path
    $to = Join-Path (Get-Location).Path $target
    if ($from -ne $to) { Copy-Item $from $to -Force }
  } elseif (-not (Test-Path $target)) {
    Fail "workbook not found at $Xlsx (download it from Google Sheets as .xlsx)"
  }
}
Write-Host "Using $target"

Step "Reading the workbook"
Run npx @("tsx", "scripts/snapshot-from-xlsx.ts")

Step "Making the fake-name copy"
Run npx @("tsx", "scripts/pseudonymise.ts")

Step "Building the family model"
Run npx @("tsx", "scripts/build-model.ts")

if (-not $SkipTests) {
  Step "Running all tests (real data included)"
  Run npx @("vitest", "run")
}

Step "Building the page"
Run node @("build.mjs")

Step "Starting the local server on port $Port"
$env:REAL = "1"
$env:PORT = "$Port"
$server = Start-Process -FilePath node -ArgumentList "build.mjs", "--serve" -NoNewWindow -PassThru
$url = "http://127.0.0.1:$Port"

try {
  $up = $false
  for ($i = 0; $i -lt 60; $i++) {
    try { Invoke-WebRequest -UseBasicParsing "$url/" -TimeoutSec 2 | Out-Null; $up = $true; break } catch { Start-Sleep -Milliseconds 500 }
  }
  if (-not $up) { Fail "page did not answer at $url" }
  $model = Invoke-WebRequest -UseBasicParsing "$url/vault.json"
  if ($model.Content -notmatch '"keys"') { Fail "vault.json did not load" }
  Write-Host "Page and real model answer at $url"
  if ($Check) { return }

  if (-not $NoOpen) { Start-Process $url }

  Write-Host "`nReady: $url`nTry: open a family, search a name, open a person, switch to Arabic.`nPress Ctrl+C to stop."
  Wait-Process -Id $server.Id
} finally {
  if (-not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  Remove-Item Env:REAL, Env:PORT -ErrorAction SilentlyContinue
}
