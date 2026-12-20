param([string]$Action='list',[string]$Id='')
$ErrorActionPreference = 'Stop'
if (-not ('Audio.Dev2' -as [type])) {
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;
namespace Audio {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class MMDeviceEnumerator2 {}
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceEnumerator2 {
    [PreserveSig] int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IMMDeviceCollection2 ppDevices);
    [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice2 ppDevice);
    [PreserveSig] int GetDevice(string pwstrId, out IMMDevice2 ppDevice);
    int RegisterEndpointNotificationCallback(IntPtr pClient);
    int UnregisterEndpointNotificationCallback(IntPtr pClient);
  }
  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceCollection2 {
    [PreserveSig] int GetCount(out uint pcDevices);
    [PreserveSig] int Item(uint nDevice, out IMMDevice2 ppDevice);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDevice2 {
    [PreserveSig] int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    [PreserveSig] int OpenPropertyStore(int stgmAccess, out IPropertyStore2 ppProperties);
    [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string ppstrId);
    [PreserveSig] int GetState(out uint pdwState);
  }
  [Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IPropertyStore2 {
    [PreserveSig] int GetCount(out uint cProps);
    [PreserveSig] int GetAt(uint iProp, out PROPERTYKEY2 pkey);
    [PreserveSig] int GetValue(ref PROPERTYKEY2 key, out PROPVARIANT2 pv);
    int SetValue(ref PROPERTYKEY2 key, ref PROPVARIANT2 pv);
    int Commit();
  }
  [StructLayout(LayoutKind.Sequential)] public struct PROPERTYKEY2 { public Guid fmtid; public uint pid; }
  [StructLayout(LayoutKind.Explicit)] public struct PROPVARIANT2 {
    [FieldOffset(0)] public ushort vt;
    [FieldOffset(8)] public IntPtr pwszVal;
  }
  [ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")] internal class PolicyConfigClient2 {}
  [Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  internal interface IPolicyConfig2 {
    [PreserveSig] int GetMixFormat(string pszDeviceName, IntPtr ppFormat);
    [PreserveSig] int GetDeviceFormat(string pszDeviceName, bool bDefault, IntPtr ppFormat);
    [PreserveSig] int ResetDeviceFormat(string pszDeviceName);
    [PreserveSig] int SetDeviceFormat(string pszDeviceName, IntPtr pEndpointFormat, IntPtr MixFormat);
    [PreserveSig] int GetProcessingPeriod(string pszDeviceName, bool bDefault, IntPtr pmftDefaultPeriod, IntPtr pmftMinimumPeriod);
    [PreserveSig] int SetProcessingPeriod(string pszDeviceName, IntPtr pmftPeriod);
    [PreserveSig] int GetShareMode(string pszDeviceName, IntPtr pMode);
    [PreserveSig] int SetShareMode(string pszDeviceName, IntPtr mode);
    [PreserveSig] int GetPropertyValue(string pszDeviceName, bool bFxStore, IntPtr key, IntPtr pv);
    [PreserveSig] int SetPropertyValue(string pszDeviceName, bool bFxStore, IntPtr key, IntPtr pv);
    [PreserveSig] int SetDefaultEndpoint(string pszDeviceName, uint role);
    [PreserveSig] int SetEndpointVisibility(string pszDeviceName, bool bVisible);
  }
  public class Dev2 {
    static string ReadName(IMMDevice2 dev) {
      IPropertyStore2 store; dev.OpenPropertyStore(0, out store);
      PROPERTYKEY2 key; key.fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"); key.pid = 14;
      PROPVARIANT2 pv; store.GetValue(ref key, out pv);
      string name = Marshal.PtrToStringUni(pv.pwszVal);
      return name ?? "";
    }
    public static string List() {
      var e = (IMMDeviceEnumerator2)new MMDeviceEnumerator2();
      string defId = "";
      try { IMMDevice2 def; e.GetDefaultAudioEndpoint(0, 1, out def); def.GetId(out defId); } catch {}
      IMMDeviceCollection2 col; e.EnumAudioEndpoints(0, 1, out col);
      uint count; col.GetCount(out count);
      var items = new List<string>();
      for (uint i=0;i<count;i++) {
        IMMDevice2 d; col.Item(i, out d);
        string id; d.GetId(out id);
        string name = "";
        try { name = ReadName(d); } catch {}
        name = (name ?? "").Replace("\\","\\\\").Replace("\"","\\\"");
        id = (id ?? "").Replace("\\","\\\\").Replace("\"","\\\"");
        string isDef = (id == defId) ? "true" : "false";
        items.Add("{\"id\":\""+id+"\",\"name\":\""+name+"\",\"default\":"+isDef+"}");
      }
      return "{\"defaultId\":\""+(defId??"").Replace("\\","\\\\").Replace("\"","\\\"")+"\",\"devices\":["+String.Join(",", items.ToArray())+"]}";
    }
    public static string SetDefault(string id) {
      var cfg = (IPolicyConfig2)new PolicyConfigClient2();
      cfg.SetDefaultEndpoint(id, 0);
      cfg.SetDefaultEndpoint(id, 1);
      cfg.SetDefaultEndpoint(id, 2);
      return "{\"ok\":true}";
    }
  }
}
"@
}
if ($Action -eq 'list') { [Audio.Dev2]::List() }
elseif ($Action -eq 'set') { [Audio.Dev2]::SetDefault($Id) }
else { '{"error":"unknown"}' }
