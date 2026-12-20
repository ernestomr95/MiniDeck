$ErrorActionPreference = 'Stop'
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.Control.GlobalSystemMediaTransportControlsSession,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.RandomAccessStreamReference,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asStreamMethod = [System.IO.WindowsRuntimeStreamExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsStreamForRead' -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
function AwaitOp($WinRtTask, $ResultTypeName) {
  $ResultType = $null
  foreach($a in [AppDomain]::CurrentDomain.GetAssemblies()){ $ResultType = $a.GetType($ResultTypeName); if($ResultType){break} }
  if (-not $ResultType) { throw "Type not found: $ResultTypeName" }
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  return $netTask.Result
}
try {
  $op = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
  $mgr = AwaitOp $op 'Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager'
  $session = $mgr.GetCurrentSession()
  if ($null -eq $session) { Write-Output '{"title":"","artist":"","album":"","status":"","app":"","thumb":""}'; exit }
  $propsOp = $session.TryGetMediaPropertiesAsync()
  $props = AwaitOp $propsOp 'Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties'
  $status = ''
  try { $status = $session.GetPlaybackInfo().PlaybackStatus.ToString() } catch {}
  $app = ''
  try { $app = $session.SourceAppUserModelId } catch {}
  $thumb = ''
  try {
    $ref = $props.Thumbnail
    if ($null -ne $ref) {
      $streamOp = $ref.OpenReadAsync()
      $stream = AwaitOp $streamOp 'Windows.Storage.Streams.IRandomAccessStreamWithContentType'
      $netStream = $asStreamMethod.Invoke($null, @($stream))
      $ms = New-Object System.IO.MemoryStream
      $netStream.CopyTo($ms)
      $bytes = $ms.ToArray()
      if ($bytes.Length -gt 0 -and $bytes.Length -lt 300000) { $thumb = [Convert]::ToBase64String($bytes) }
      try { $netStream.Dispose() } catch {}
      try { $ms.Dispose() } catch {}
    }
  } catch {}
  @{title=$props.Title;artist=$props.Artist;album=$props.AlbumTitle;status=$status;app=$app;thumb=$thumb} | ConvertTo-Json -Compress
} catch {
  Write-Output '{"title":"","artist":"","album":"","status":"","app":"","thumb":""}'
}
