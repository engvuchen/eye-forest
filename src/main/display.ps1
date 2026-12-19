param([int]$OwnerId)
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Windows.Forms -TypeDefinition @'
using System;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Diagnostics;

public sealed class DisplayListener : NativeWindow {
    static Guid display = new Guid("6FE69556-704A-47A0-8F24-C28D936FDA47");

    [DllImport("user32.dll")]
    static extern IntPtr RegisterPowerSettingNotification(IntPtr hwnd, ref Guid guid, int flags);
    [DllImport("user32.dll")]
    static extern bool UnregisterPowerSettingNotification(IntPtr handle);

    protected override void WndProc(ref Message m) {
        // WM_POWERBROADCAST / PBT_POWERSETTINGCHANGE: GUID, DWORD length, DWORD state
        if (m.Msg == 0x218 && m.WParam.ToInt64() == 0x8013 &&
            (Guid)Marshal.PtrToStructure(m.LParam, typeof(Guid)) == display &&
            Marshal.ReadInt32(m.LParam, 16) == 4) {
            Console.WriteLine(Marshal.ReadInt32(m.LParam, 20));
        }
        base.WndProc(ref m);
    }

    public void Run(int pid) {
        using (var owner = Process.GetProcessById(pid))
        using (var timer = new Timer()) {
            CreateHandle(new CreateParams());
            var token = RegisterPowerSettingNotification(Handle, ref display, 0);
            if (token == IntPtr.Zero) { DestroyHandle(); return; }
            try {
                timer.Interval = 2000;
                timer.Tick += delegate { if (owner.HasExited) Application.ExitThread(); };
                timer.Start();
                Application.Run();
            } finally {
                UnregisterPowerSettingNotification(token);
                DestroyHandle();
            }
        }
    }
}
'@
[DisplayListener]::new().Run($OwnerId)
