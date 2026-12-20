param([string]$Action, [string]$Value)
$ErrorActionPreference = 'Stop'
if (-not ('Audio.Vol' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
namespace Audio {
  [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr pNotify);
    int UnregisterControlChangeNotify(IntPtr pNotify);
    int GetChannelCount(out uint pnChannelCount);
    int SetMasterVolumeLevel(float fLevelDB, Guid pguidEventContext);
    int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
    int GetMasterVolumeLevel(out float pfLevelDB);
    int GetMasterVolumeLevelScalar(out float pfLevel);
    int SetChannelVolumeLevel(uint nChannel, float fLevelDB, Guid pguidEventContext);
    int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, Guid pguidEventContext);
    int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
    int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
    int GetMute(out bool pbMute);
    int GetVolumeStepInfo(out uint pnStep, out uint pnStepCount);
    int VolumeStepUp(Guid pguidEventContext);
    int VolumeStepDown(Guid pguidEventContext);
    int QueryHardwareSupport(out uint pdwHardwareSupportMask);
    int GetVolumeRange(out float pflVolumeMindB, out float pflVolumeMaxdB, out float pflVolumeIncrementdB);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDevice {
    int Activate(ref Guid id, int clsCtx, IntPtr actParams, [MarshalAs(UnmanagedType.IUnknown)] out object aev);
  }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceEnumerator {
    int NotImpl1();
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice dev);
  }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class MMDeviceEnumerator {}
  public static class Vol {
    public static IAudioEndpointVolume Get() {
      var e = (IMMDeviceEnumerator)new MMDeviceEnumerator();
      IMMDevice d; e.GetDefaultAudioEndpoint(0, 1, out d);
      Guid g = typeof(IAudioEndpointVolume).GUID; object o;
      d.Activate(ref g, 1, IntPtr.Zero, out o);
      return (IAudioEndpointVolume)o;
    }
  }
}
"@
}
$v = [Audio.Vol]::Get()
switch ($Action) {
  'get' {
    $level = 0.0; $mute = $false
    $v.GetMasterVolumeLevelScalar([ref]$level)
    $v.GetMute([ref]$mute)
    Write-Output (([int][Math]::Round($level*100)).ToString() + ',' + ($(if($mute){'1'}else{'0'})))
  }
  'set' {
    $n = [Math]::Max(0,[Math]::Min(100,[int]$Value))
    $v.SetMasterVolumeLevelScalar([float]($n/100.0), [Guid]::Empty)
    Write-Output $n
  }
  'mute' {
    $mute = $false; $v.GetMute([ref]$mute)
    $v.SetMute((-not $mute), [Guid]::Empty)
    Write-Output ($(if(-not $mute){'1'}else{'0'}))
  }
}
