# Writes the size, place and main colours of the parts of Windows' own shell to out/<scene>.txt. Keeps no picture.
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force out | Out-Null
Add-Type -AssemblyName WindowsBase, System.Drawing, System.Windows.Forms, UIAutomationClient, UIAutomationTypes
Add-Type @'
using System; using System.Runtime.InteropServices;
public class K { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
 [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint x, uint y, uint d, UIntPtr e); [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
 [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
 [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")] public static extern int SendMessageTimeout(IntPtr h, uint m, UIntPtr w, string l, uint f, uint t, out UIntPtr r); }
'@
[K]::SetProcessDPIAware() | Out-Null
function Win([byte]$k) { [K]::keybd_event(0x5B,0,0,[UIntPtr]::Zero); if($k){[K]::keybd_event($k,0,0,[UIntPtr]::Zero);[K]::keybd_event($k,0,2,[UIntPtr]::Zero)}; [K]::keybd_event(0x5B,0,2,[UIntPtr]::Zero) }
function Esc { [K]::keybd_event(0x1B,0,0,[UIntPtr]::Zero); [K]::keybd_event(0x1B,0,2,[UIntPtr]::Zero) }
$scr = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
function Snap { $b = New-Object System.Drawing.Bitmap $scr.Width, $scr.Height; $g = [System.Drawing.Graphics]::FromImage($b); $g.CopyFromScreen(0,0,0,0,$b.Size); $g.Dispose(); $b }
function Hex($c) { '{0:x2}{1:x2}{2:x2}' -f $c.R,$c.G,$c.B }
function Colours($b, $r) {
  $n=@{}; $x0=[Math]::Max(0,[int]$r.X); $y0=[Math]::Max(0,[int]$r.Y); $x1=[Math]::Min($b.Width,[int]($r.X+$r.Width)); $y1=[Math]::Min($b.Height,[int]($r.Y+$r.Height))
  if($x1 -le $x0 -or $y1 -le $y0){ return 'off' }
  $sx=[Math]::Max(1,[int](($x1-$x0)/24)); $sy=[Math]::Max(1,[int](($y1-$y0)/16))
  for($y=$y0;$y -lt $y1;$y+=$sy){ for($x=$x0;$x -lt $x1;$x+=$sx){ $h=Hex $b.GetPixel($x,$y); $n[$h]=1+$n[$h] } }
  ($n.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 3 | ForEach-Object { "$($_.Key)x$($_.Value)" }) -join ' '
}
$walker=[System.Windows.Automation.TreeWalker]::ControlViewWalker
function Walk($el,$b,$depth,$out) {
  if($script:left -le 0 -or $depth -gt 14){return}; $script:left--
  try { $c=$el.Current; $r=$c.BoundingRectangle
    if(-not $r.IsEmpty){ $out.Add(('{0}{1} "{2}" #{3} .{4} [{5},{6} {7}x{8}] {9}' -f (' '*$depth),$c.ControlType.ProgrammaticName.Replace('ControlType.',''),$c.Name,$c.AutomationId,$c.ClassName,[int]$r.X,[int]$r.Y,[int]$r.Width,[int]$r.Height,(Colours $b $r))) }
    $k=$walker.GetFirstChild($el); while($k){ Walk $k $b ($depth+1) $out; $k=$walker.GetNextSibling($k) } } catch {}
}
function Scene($name,$filter,$px=0,$py=0) {
  $b=Snap; $out=New-Object System.Collections.Generic.List[string]; $script:left=170
  $k=$walker.GetFirstChild([System.Windows.Automation.AutomationElement]::RootElement)
  while($k){ $c=$k.Current; $line="$($c.ClassName) | $($c.Name)"; if($line -match $filter){ Walk $k $b 0 $out } else { $out.Add("(skipped $line)") }; $k=$walker.GetNextSibling($k) }
  if($px){ try { $e=[System.Windows.Automation.AutomationElement]::FromPoint((New-Object System.Windows.Point $px,$py)); $root=[System.Windows.Automation.AutomationElement]::RootElement
    while($e){ $u=$walker.GetParent($e); if(-not $u -or $u -eq $root){ break }; $e=$u }; $out.Add("at $px,$py"); $script:left=260; Walk $e $b 0 $out } catch { $out.Add("$_") }
    $run='';$last='';$n=0; for($y=0;$y -lt $scr.Height;$y++){ $h=Hex $b.GetPixel($px,$y); if($h -ne $last){ if($n){$run+="$last*$n "}; $last=$h;$n=0 }; $n++ }; $out.Add("fine $px : $run$last*$n") }
  # a column of pixels through the middle and through the bottom centre, as runs of one colour
  foreach($x in @([int]($scr.Width/2), 40)){ $run='';$last='';$n=0; for($y=0;$y -lt $scr.Height;$y++){ $h=Hex $b.GetPixel($x,$y); if($h -ne $last){ if($n -gt 2){$run+="$last*$n "}; $last=$h;$n=0 }; $n++ }; $out.Add("column $x : $run$last*$n") }
  $b.Dispose(); $out | Set-Content -Encoding utf8 "out/$name.txt"
}
"screen $($scr.Width)x$($scr.Height) session $([Diagnostics.Process]::GetCurrentProcess().SessionId) explorer $((Get-Process explorer -ErrorAction SilentlyContinue).Count)" | Set-Content out/info.txt
(Get-ComputerInfo -Property OsName,OsVersion,OsBuildNumber | Out-String) | Add-Content out/info.txt
(New-Object System.Drawing.Text.InstalledFontCollection).Families.Name -match 'Segoe' | Add-Content out/info.txt
$sc='HKCU:\Software\Microsoft\Windows\CurrentVersion\UserProfileEngagement'
New-Item $sc -Force | Out-Null; Set-ItemProperty $sc ScoobeSystemSettingEnabled 0 -Type DWord
# Windows' own first-run sheet and a stray dialog lie over the runner's desktop: close them.
foreach($i in 1..3) { $k=$walker.GetFirstChild([System.Windows.Automation.AutomationElement]::RootElement)
  while($k){ $c=$k.Current; $n=(Get-Process -Id $c.ProcessId).ProcessName; "top $($c.ClassName) | $($c.Name) | $n | $($c.BoundingRectangle)" | Add-Content out/info.txt
    if($c.ClassName -match 'OOBE|32770' -or $c.Name -match 'Microsoft account'){ if($n -ne 'explorer'){ Stop-Process -Id $c.ProcessId -Force } else { [K]::PostMessage([IntPtr]$c.NativeWindowHandle,0x10,[IntPtr]::Zero,[IntPtr]::Zero) | Out-Null } }
    if($c.ClassName -match 'Console'){ [K]::ShowWindow([IntPtr]$c.NativeWindowHandle,6) | Out-Null }
    $k=$walker.GetNextSibling($k) }
  Get-Process WWAHost,UserOOBEBroker,CloudExperienceHostBroker,FirstLogonAnim -ErrorAction SilentlyContinue | ForEach-Object { "stop $($_.ProcessName)" | Add-Content out/info.txt; $_ | Stop-Process -Force }
  Start-Sleep 2 }
$p='HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
Start-Sleep 8
foreach($m in @('light','dark')) {
  $v=[int]($m -eq 'light'); Set-ItemProperty $p AppsUseLightTheme $v -Type DWord; Set-ItemProperty $p SystemUsesLightTheme $v -Type DWord; Set-ItemProperty $p EnableTransparency 1 -Type DWord
  $r=[UIntPtr]::Zero; [K]::SendMessageTimeout([IntPtr]0xffff,0x1A,[UIntPtr]::Zero,'ImmersiveColorSet',2,3000,[ref]$r) | Out-Null; Start-Sleep 4
  Scene "taskbar-$m" 'Shell_TrayWnd'
  foreach($t in @(@('start','StartButton','',512,400),@('quick','','Volume',850,600),@('calendar','','Clock',850,600))) {
    $tb=$walker.GetFirstChild([System.Windows.Automation.AutomationElement]::RootElement); while($tb -and $tb.Current.ClassName -ne 'Shell_TrayWnd'){ $tb=$walker.GetNextSibling($tb) }
    $hit=$null; foreach($e in $tb.FindAll('Descendants',[System.Windows.Automation.Condition]::TrueCondition)){ if(($t[1] -and $e.Current.AutomationId -eq $t[1]) -or ($t[2] -and $e.Current.Name -like "$($t[2])*")){ $hit=$e; break } }
    if($hit){ $r=$hit.Current.BoundingRectangle; [K]::SetCursorPos([int]($r.X+$r.Width/2),[int]($r.Y+$r.Height/2)) | Out-Null; Start-Sleep -Milliseconds 400; [K]::mouse_event(2,0,0,0,[UIntPtr]::Zero); [K]::mouse_event(4,0,0,0,[UIntPtr]::Zero) } else { "no $($t[0])" | Add-Content out/info.txt }
    Start-Sleep 4; Scene "$($t[0])-$m" 'CoreWindow|ControlCenter|Start|Quick|Notification|Calendar|XamlExplorer' $t[3] $t[4]; Esc; Start-Sleep 1
  }
  Start-Process notepad; Start-Sleep 5; Scene "notepad-$m" 'Notepad'
  Get-Process SystemSettings -ErrorAction SilentlyContinue | Stop-Process -Force
}
