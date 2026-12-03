' Creates a Desktop shortcut (with the app icon) to AMR Plate Report.exe in this folder.
Option Explicit
Dim sh, fso, dir, exe, lnk
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
exe = dir & "\AMR Plate Report.exe"
If Not fso.FileExists(exe) Then
  MsgBox "AMR Plate Report.exe was not found next to this file.", 16, "AMR Plate Report"
  WScript.Quit
End If
Set lnk = sh.CreateShortcut(sh.SpecialFolders("Desktop") & "\AMR Plate Report.lnk")
lnk.TargetPath = exe
lnk.WorkingDirectory = dir
lnk.IconLocation = exe & ",0"
lnk.Description = "AMR Plate Report"
lnk.Save
MsgBox "Shortcut created on your Desktop.", 64, "AMR Plate Report"
