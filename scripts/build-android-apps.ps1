param(
  [int]$VersionCode = 1,
  [string]$VersionName = '1.0.0',
  [string]$KidHost = '',
  [string]$ParentHost = '',
  [switch]$SkipBundle
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $repoRoot 'apps\android'
$gradlew = Join-Path $androidDir 'gradlew.bat'

$tasks = @(':app:lintKidRelease', ':app:lintParentRelease', ':app:assembleKidRelease', ':app:assembleParentRelease')
if (-not $SkipBundle) {
  $tasks += @(':app:bundleKidRelease', ':app:bundleParentRelease')
}

$gradleArgs = @('-p', $androidDir) + $tasks + @(
  "-PkidsplusVersionCode=$VersionCode",
  "-PkidsplusVersionName=$VersionName",
  '--no-daemon'
)
if ($KidHost) { $gradleArgs += "-PkidsplusKidHost=$KidHost" }
if ($ParentHost) { $gradleArgs += "-PkidsplusParentHost=$ParentHost" }

Write-Host "Building KidsPlus Android TWA v$VersionName ($VersionCode)..." -ForegroundColor Cyan
& $gradlew @gradleArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$sdkRoot = if ($env:ANDROID_SDK_ROOT) { $env:ANDROID_SDK_ROOT } elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$apksigner = Get-ChildItem (Join-Path $sdkRoot 'build-tools\*\apksigner.bat') -ErrorAction SilentlyContinue |
  Sort-Object FullName -Descending |
  Select-Object -First 1 -ExpandProperty FullName

$apks = @(
  Join-Path $androidDir 'app\build\outputs\apk\kid\release\app-kid-release.apk'
  Join-Path $androidDir 'app\build\outputs\apk\parent\release\app-parent-release.apk'
)

foreach ($apk in $apks) {
  if (-not (Test-Path $apk)) {
    Write-Warning "Signed release APK not found at $apk (check KIDSPLUS_* signing properties in ~/.gradle/gradle.properties)."
    continue
  }
  Write-Host "`nAPK: $apk" -ForegroundColor Green
  if ($apksigner) {
    & $apksigner verify --print-certs $apk
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
}
