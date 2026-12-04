param([int]$AppPid,[double]$X,[double]$Y,[double]$Width,[double]$Height,[int]$Duration=5000,[int]$Rate=30,[double]$CounterScaleX=1,[double]$CounterScaleY=1,[switch]$CounterOnly)
Add-Type @'
using System;using System.Collections.Generic;using System.Diagnostics;using System.Runtime.InteropServices;using System.Threading;
public class BrowserPixels {
 [StructLayout(LayoutKind.Sequential)]struct Point{public int X,Y;}
 [StructLayout(LayoutKind.Sequential)]struct Info{public uint size;public int width,height;public ushort planes,bits;public uint compression,image;public int x,y;public uint used,important;}
 [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]static extern bool ClientToScreen(IntPtr h,ref Point p);
 [DllImport("user32.dll")]static extern IntPtr GetDC(IntPtr h);
 [DllImport("user32.dll")]static extern int ReleaseDC(IntPtr h,IntPtr dc);
 [DllImport("user32.dll")]static extern IntPtr WindowFromPoint(Point p);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("gdi32.dll")]static extern IntPtr CreateCompatibleDC(IntPtr dc);
 [DllImport("gdi32.dll")]static extern IntPtr CreateDIBSection(IntPtr dc,ref Info info,uint usage,out IntPtr pixels,IntPtr section,uint offset);
 [DllImport("gdi32.dll")]static extern IntPtr SelectObject(IntPtr dc,IntPtr value);
 [DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr value);
 [DllImport("gdi32.dll")]static extern bool DeleteDC(IntPtr dc);
 [DllImport("gdi32.dll")]static extern bool BitBlt(IntPtr target,int x,int y,int width,int height,IntPtr source,int sx,int sy,uint op);
 public class Sample {public long at;public double ms;public bool blank;public int invalid;public int code;public uint[] pixels;}
 public static Sample[] Run(int pid,double x,double y,double width,double height,int duration,int rate,double scaleX,double scaleY,bool counterOnly){
  SetProcessDPIAware();var h=Process.GetProcessById(pid).MainWindowHandle;if(h==IntPtr.Zero)throw new Exception("Disposable window missing");
  double dpi=GetDpiForWindow(h)/96.0;var origin=new Point();ClientToScreen(h,ref origin);origin.X+=(int)Math.Round(x*dpi);origin.Y+=(int)Math.Round(y*dpi);
  if(counterOnly)origin.Y+=(int)Math.Round(.08*scaleY*height*dpi);
  int w=(int)Math.Ceiling(width*dpi*.62)+2,ht=counterOnly?1:(int)Math.Ceiling(height*dpi*.62)+2;var dc=GetDC(IntPtr.Zero);var memory=CreateCompatibleDC(dc);var info=new Info{size=40,width=w,height=-ht,planes=1,bits=32};IntPtr bits;var bitmap=CreateDIBSection(dc,ref info,0,out bits,IntPtr.Zero,0);if(bitmap==IntPtr.Zero)throw new Exception("Cannot allocate sampler bitmap");var previous=SelectObject(memory,bitmap);
  var list=new List<Sample>();var watch=Stopwatch.StartNew();double next=0;
  try {while(watch.ElapsedMilliseconds<duration){
   bool copied=BitBlt(memory,0,0,w,ht,dc,origin.X,origin.Y,0x40cc0020);var colors=new List<uint>();int invalid=0,code=0,index=0;bool dark=true,codeValid=true;
   var points=new List<double[]>();for(int bit=0;bit<8;bit++)points.Add(new double[]{(bit+.5)*.45/8*scaleX,.08*scaleY});if(counterOnly)points.Add(new double[]{.60,.08});else for(int iy=3;iy<=12;iy++)for(int ix=1;ix<=12;ix++)points.Add(new double[]{ix*.05,iy*.05});
   foreach(var point in points){
    int px=(int)Math.Round(point[0]*width*dpi),py=counterOnly?0:(int)Math.Round(point[1]*height*dpi);uint owner;GetWindowThreadProcessId(WindowFromPoint(new Point{X=origin.X+px,Y=origin.Y+py}),out owner);if(!copied||owner!=(uint)pid)invalid++;
    uint pixel=unchecked((uint)Marshal.ReadInt32(bits,(py*w+px)*4));int r=(int)((pixel>>16)&255),g=(int)((pixel>>8)&255),b=(int)(pixel&255);colors.Add((uint)(r|(g<<8)|(b<<16)));if(r>80||g>80||b>80)dark=false;
    if(index<8){if(r>180&&g>180&&b>180)code|=1<<index;else if(r>80||g>80||b>80)codeValid=false;}index++;
   }
   list.Add(new Sample{at=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),ms=watch.Elapsed.TotalMilliseconds,blank=dark&&invalid==0,invalid=invalid,code=codeValid?code:-1,pixels=colors.ToArray()});
   next+=1000.0/rate;int delay=(int)(next-watch.Elapsed.TotalMilliseconds);if(delay>0)Thread.Sleep(delay);
  }}finally{SelectObject(memory,previous);DeleteObject(bitmap);DeleteDC(memory);ReleaseDC(IntPtr.Zero,dc);}return list.ToArray();
 }
}
'@
Write-Output '@@READY'
[BrowserPixels]::Run($AppPid,$X,$Y,$Width,$Height,$Duration,$Rate,$CounterScaleX,$CounterScaleY,[bool]$CounterOnly) | ConvertTo-Json -Depth 6 -Compress
