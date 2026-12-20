$ErrorActionPreference = 'SilentlyContinue'

function Find-Adb {
  $cmd = Get-Command adb -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe",
    "$env:USERPROFILE\AppData\Local\Android\Sdk\platform-tools\adb.exe",
    "C:\Android\platform-tools\adb.exe",
    "C:\platform-tools\adb.exe",
    "$PSScriptRoot\platform-tools\adb.exe"
  )
  foreach ($p in $candidates) { if (Test-Path $p) { return $p } }
  return "adb"
}

$adb = Find-Adb
$wasConnected = $false
$wasLocked = $false

function Adb-Connected {
  try {
    $out = & $adb devices 2>$null
    return (($out | Select-String "`tdevice").Count -gt 0)
  } catch { return $false }
}
function Phone-OpenPanel {
  try {
    & $adb reverse tcp:47823 tcp:47823 2>$null | Out-Null
    Start-Sleep -Milliseconds 500
    & $adb shell am start -a android.intent.action.VIEW -d "http://127.0.0.1:47823" 2>$null | Out-Null
  } catch {}
}
function Phone-ScreenOff {
  try {
    if (-not (Adb-Connected)) { return }
    & $adb shell input keyevent 223 2>$null | Out-Null
  } catch {}
}
function Phone-WakeAndShow {
  try {
    if (-not (Adb-Connected)) { return }
    & $adb reverse tcp:47823 tcp:47823 2>$null | Out-Null
    & $adb shell input keyevent 224 2>$null | Out-Null
    Start-Sleep -Milliseconds 600
    & $adb shell input swipe 540 1600 540 500 250 2>$null | Out-Null
    Start-Sleep -Milliseconds 300
    & $adb shell input keyevent 82 2>$null | Out-Null
    Start-Sleep -Milliseconds 300
    & $adb shell am start -a android.intent.action.VIEW -d "http://127.0.0.1:47823" 2>$null | Out-Null
  } catch {}
}

while ($true) {
  try {
    $connected = Adb-Connected
    if ($connected -and -not $wasConnected) {
      Start-Sleep -Seconds 2
      Phone-OpenPanel
      $wasConnected = $true
    }
    if (-not $connected) { $wasConnected = $false }

    $locked = (Get-Process -Name LogonUI -ErrorAction SilentlyContinue) -ne $null
    if ($locked -and -not $wasLocked) {
      Phone-ScreenOff
      $wasLocked = $true
    }
    if (-not $locked -and $wasLocked) {
      Start-Sleep -Seconds 1
      Phone-WakeAndShow
      $wasLocked = $false
    }
  } catch {}
  Start-Sleep -Seconds 3
}
