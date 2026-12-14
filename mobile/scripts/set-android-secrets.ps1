# Uploads the release signing keys to the GitHub repo's Actions secrets, from
# credentials/signing.properties (STAG_/PROD_ STORE_FILE, STORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD).
# Creates {STAG,PROD}_{KEYSTORE_BASE64,STORE_PASSWORD,KEY_ALIAS,KEY_PASSWORD}.
# Needs the GitHub CLI, logged in as a repo admin.
#
#   powershell -ExecutionPolicy Bypass -File scripts/set-android-secrets.ps1
param(
  [string]$Dir = 'credentials',
  [string]$Repo
)
$ErrorActionPreference = 'Stop'

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'GitHub CLI (gh) is not installed.' }
if (-not $Repo) {
  $Repo = gh repo view --json nameWithOwner -q .nameWithOwner
  if ($LASTEXITCODE -ne 0 -or -not $Repo) { throw 'Could not detect the GitHub repo; pass -Repo owner/name.' }
}
$Dir = (Resolve-Path $Dir).Path

$signing = @{}
foreach ($line in Get-Content (Join-Path $Dir 'signing.properties')) {
  if ($line -match '^\s*([^#=\s]+)\s*=\s*(.*?)\s*$') { $signing[$Matches[1]] = $Matches[2] }
}
foreach ($envName in 'STAG', 'PROD') {
  foreach ($key in 'STORE_FILE', 'STORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD') {
    if (-not $signing["${envName}_$key"]) { throw "${envName}_$key is missing from $Dir\signing.properties" }
  }
  $keystore = Join-Path $Dir $signing["${envName}_STORE_FILE"]
  if (-not (Test-Path $keystore)) { throw "Keystore not found: $keystore" }
}

function Set-RepoSecret($name, $value) {
  gh secret set $name -R $Repo --body $value
  if ($LASTEXITCODE -ne 0) { throw "Failed to set $name" }
  Write-Host "Set $name"
}

foreach ($envName in 'STAG', 'PROD') {
  $keystore = Join-Path $Dir $signing["${envName}_STORE_FILE"]
  Set-RepoSecret "${envName}_KEYSTORE_BASE64" ([Convert]::ToBase64String([IO.File]::ReadAllBytes($keystore)))
  foreach ($key in 'STORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD') {
    Set-RepoSecret "${envName}_$key" $signing["${envName}_$key"]
  }
}
