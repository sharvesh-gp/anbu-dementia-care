# Keeps Anbu listening to your Bee: runs the connector every few minutes until you press Ctrl+C.
#
#   powershell -ExecutionPolicy Bypass -File scripts\watch-connector.ps1 -Email you@example.com
#
# Needs: the local Anbu stack running, `aws login` done, and `bee login` done inside WSL.
# The password is asked for here and kept only in this window's memory. It is never written to a
# file. Closing the window stops the listening; nothing is installed or scheduled.
param(
  [Parameter(Mandatory = $true)][string]$Email,
  [int]$IntervalSec = 300,
  [string]$BackendUrl = "http://localhost:3001",
  [string]$PublishableKey = "hpk_v1.local",
  [string]$Region = "ap-south-1",
  [string]$BeeCommand = "wsl -d Ubuntu -u root -- bee",
  [ValidateSet("caregiver", "person", "any")][string]$Wearer = "caregiver"
)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

$secure = Read-Host "Anbu password for $Email" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:ANBU_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
$env:ANBU_EMAIL = $Email
$env:AMPLIFY_BACKEND_URL = $BackendUrl
$env:AMPLIFY_BACKEND_PUBLISHABLE_KEY = $PublishableKey
$env:AWS_REGION = $Region
$env:ANBU_BEE_CMD = $BeeCommand
$env:ANBU_BEE_WEARER = $Wearer

Write-Host "Anbu is listening to your Bee every $IntervalSec s. Ctrl+C to stop." -ForegroundColor Yellow
try {
  npx tsx --require ./scripts/server-only-shim.cjs connector/bee-connector.ts --watch --interval $IntervalSec
} finally {
  Remove-Item Env:ANBU_PASSWORD -ErrorAction SilentlyContinue
}
