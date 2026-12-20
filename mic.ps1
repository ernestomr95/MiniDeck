param([string]$Action)
$ErrorActionPreference = 'Stop'
if (-not ('Audio.MicOp' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
namespace Audio {
  [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioEndpointVolumeX {
    int _0(); int _1(); int _2(); int _3();
    int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
    int _5(); int _6(); int _7(); int _8(); int _9(); int _10();
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
    int GetMute(out bool pbMute);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceX {
    int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.Interface)] out IAudioEndpointVolumeX ppInterface);
  }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceEnumeratorX {
    int _0();
    int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDeviceX ppDevice);
  }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class MMDeviceEnumeratorX {}
  public static class MicOp {
    static IAudioEndpointVolumeX GetDev() {
      var e = (IMMDeviceEnumeratorX)new MMDeviceEnumeratorX();
      IMMDeviceX d = null;
      int hr = e.GetDefaultAudioEndpoint(1, 0, out d);
      if (hr != 0 || d == null) e.GetDefaultAudioEndpoint(1, 1, out d);
      if (d == null) e.GetDefaultAudioEndpoint(1, 2, out d);
      if (d == null) throw new Exception("No mic device");
      Guid g = typeof(IAudioEndpointVolumeX).GUID;
      IAudioEndpointVolumeX v; d.Activate(ref g, 1, IntPtr.Zero, out v);
      return v;
    }
    public static string GetMute() { bool m=false; GetDev().GetMute(out m); return m ? "1" : "0"; }
    public static string Toggle() { var v=GetDev(); bool m=false; v.GetMute(out m); v.SetMute(!m, Guid.Empty); return (!m) ? "1" : "0"; }
  }
}
"@
}
switch ($Action) {
  'get' { [Audio.MicOp]::GetMute() }
  'mute' { [Audio.MicOp]::Toggle() }
}
