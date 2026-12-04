# Opt-in owned-foreground proof only. DXGI metadata detects missed desktop updates;
# only the fixture's marker row is copied to CPU, never the rest of the desktop.
param([int]$AppPid,[double]$X,[double]$Y,[double]$Width,[double]$Height,[int]$Duration=5000,[int]$Rate=90,[double]$CounterScaleX=1,[double]$CounterScaleY=1,[switch]$CounterOnly)
$ErrorActionPreference='Stop'
Add-Type @'
using System;using System.Collections.Generic;using System.Diagnostics;using System.Runtime.InteropServices;
public class BrowserPresents {
 [StructLayout(LayoutKind.Sequential)]struct Point{public int X,Y;}
 [StructLayout(LayoutKind.Sequential)]struct TextureDesc{public uint Width,Height,Mips,Array,Format,Samples,Quality,Usage,Bind,Access,Misc;}
 [StructLayout(LayoutKind.Sequential)]struct Box{public uint Left,Top,Front,Right,Bottom,Back;}
 [StructLayout(LayoutKind.Sequential)]struct Mapped{public IntPtr Data;public uint RowPitch,DepthPitch;}
 [DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [DllImport("user32.dll")]static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")]static extern bool ClientToScreen(IntPtr h,ref Point p);
 [DllImport("user32.dll")]static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")]static extern IntPtr MonitorFromWindow(IntPtr h,uint flags);
 [DllImport("user32.dll")]static extern IntPtr WindowFromPoint(Point p);
 [DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("kernel32.dll")]static extern bool QueryPerformanceCounter(out long value);
 [DllImport("kernel32.dll")]static extern bool QueryPerformanceFrequency(out long value);
 [DllImport("kernel32.dll")]static extern void GetSystemTimePreciseAsFileTime(out long value);
 [DllImport("dxgi.dll")]static extern int CreateDXGIFactory1(ref Guid iid,out IntPtr factory);
 [DllImport("d3d11.dll")]static extern int D3D11CreateDevice(IntPtr adapter,uint type,IntPtr software,uint flags,IntPtr levels,uint count,uint sdk,out IntPtr device,out uint level,out IntPtr context);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int EnumObject(IntPtr self,uint index,out IntPtr value);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int Desc(IntPtr self,IntPtr value);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int Duplicate(IntPtr self,IntPtr device,out IntPtr value);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int Acquire(IntPtr self,uint timeout,IntPtr info,out IntPtr resource);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int ReleaseFrame(IntPtr self);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void GetTextureDesc(IntPtr self,out TextureDesc desc);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int CreateTexture(IntPtr self,ref TextureDesc desc,IntPtr initial,out IntPtr texture);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void Copy(IntPtr self,IntPtr target,uint sub,uint x,uint y,uint z,IntPtr source,uint sourceSub,ref Box box);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate int Map(IntPtr self,IntPtr resource,uint sub,uint type,uint flags,out Mapped mapped);
 [UnmanagedFunctionPointer(CallingConvention.StdCall)]delegate void Unmap(IntPtr self,IntPtr resource,uint sub);
 static T Fn<T>(IntPtr p,int slot){return (T)(object)Marshal.GetDelegateForFunctionPointer(Marshal.ReadIntPtr(Marshal.ReadIntPtr(p),slot*IntPtr.Size),typeof(T));}
 static void Check(int hr){if(hr<0)Marshal.ThrowExceptionForHR(hr);}
 static void Free(ref IntPtr p){if(p!=IntPtr.Zero){Marshal.Release(p);p=IntPtr.Zero;}}
 static IntPtr Query(IntPtr p,string iid){var g=new Guid(iid);IntPtr value;Check(Marshal.QueryInterface(p,ref g,out value));return value;}
 public class Sample{public long at,presentQpc;public double ms,presentAt,readbackDelayMs;public bool blank,desktopPresented;public int invalid,code,accumulatedFrames;public uint[] pixels;}
 public static Sample[] Run(int pid,double x,double y,double width,double height,int duration,double scaleX,double scaleY){
  if(pid<=0||width<=0||height<=0||width>8192||height>8192||x<0||y<0||x>8192||y>8192||duration<1||duration>60000||scaleX<=0||scaleX>2||scaleY<=0||scaleY>2||Double.IsNaN(width+height+x+y+scaleX+scaleY)||Double.IsInfinity(width+height+x+y+scaleX+scaleY))throw new Exception("Invalid bounded fixture region/duration");
  SetProcessDPIAware();var h=Process.GetProcessById(pid).MainWindowHandle;if(h==IntPtr.Zero)throw new Exception("Disposable window missing");if(GetForegroundWindow()!=h)throw new Exception("Owned window must be foreground");
  var monitor=MonitorFromWindow(h,2);double dpi=GetDpiForWindow(h)/96.0;var screen=new Point();ClientToScreen(h,ref screen);screen.X+=(int)Math.Round(x*dpi);screen.Y+=(int)Math.Round((y+.08*scaleY*height)*dpi);
  IntPtr factory=IntPtr.Zero,adapter=IntPtr.Zero,output=IntPtr.Zero,output1=IntPtr.Zero,device=IntPtr.Zero,context=IntPtr.Zero,dup=IntPtr.Zero,staging=IntPtr.Zero;
  IntPtr desc=Marshal.AllocHGlobal(96),info=Marshal.AllocHGlobal(48);var list=new List<Sample>();bool acquired=false;long frequency;QueryPerformanceFrequency(out frequency);
  try{
   var iid=new Guid("770aae78-f26f-4dba-a829-253c83d1b387");Check(CreateDXGIFactory1(ref iid,out factory));bool found=false;int left=0,top=0,right=0,bottom=0;
   for(uint a=0;!found;a++){int hr=Fn<EnumObject>(factory,7)(factory,a,out adapter);if(hr==unchecked((int)0x887a0002))break;Check(hr);
    for(uint o=0;;o++){hr=Fn<EnumObject>(adapter,7)(adapter,o,out output);if(hr==unchecked((int)0x887a0002))break;Check(hr);Check(Fn<Desc>(output,7)(output,desc));
     if(Marshal.ReadInt32(desc,80)!=0&&Marshal.ReadIntPtr(desc,88)==monitor){if(Marshal.ReadInt32(desc,84)>1)throw new Exception("Rotated output is unsupported; refusing unrelated pixels");left=Marshal.ReadInt32(desc,64);top=Marshal.ReadInt32(desc,68);right=Marshal.ReadInt32(desc,72);bottom=Marshal.ReadInt32(desc,76);found=true;break;}Free(ref output);
    }if(!found)Free(ref adapter);
   }
   if(!found)throw new Exception("Owned monitor has no DXGI output");uint feature;Check(D3D11CreateDevice(adapter,0,IntPtr.Zero,0x20,IntPtr.Zero,0,7,out device,out feature,out context));output1=Query(output,"00cddea8-939b-4b83-a340-a685226666cc");Check(Fn<Duplicate>(output1,22)(output1,device,out dup));
   int sx=screen.X-left,sy=screen.Y-top,w=(int)Math.Ceiling(width*dpi*Math.Max(.62,.45*scaleX))+2;if(sx<0||sy<0||sx+w>right-left||sy>=bottom-top)throw new Exception("Owned marker row outside its output");
   var watch=Stopwatch.StartNew();Sample previous=null;
   while(watch.ElapsedMilliseconds<duration){
    if(GetForegroundWindow()!=h)throw new Exception("Owned window lost foreground");IntPtr resource=IntPtr.Zero,texture=IntPtr.Zero;int hr=Fn<Acquire>(dup,8)(dup,50,info,out resource);
    if(hr==unchecked((int)0x887a0027)){if(previous!=null){long ft;GetSystemTimePreciseAsFileTime(out ft);list.Add(new Sample{at=(ft-116444736000000000L)/10000,ms=watch.Elapsed.TotalMilliseconds,presentAt=previous.presentAt,presentQpc=previous.presentQpc,desktopPresented=false,code=previous.code,pixels=previous.pixels});}continue;}Check(hr);acquired=true;
    try{
     if(GetForegroundWindow()!=h)throw new Exception("Owned window lost foreground");int invalid=0;for(int bit=0;bit<9;bit++){double rx=bit<8?(bit+.5)*.45/8*scaleX:.60;uint owner;GetWindowThreadProcessId(WindowFromPoint(new Point{X=screen.X+(int)Math.Round(rx*width*dpi),Y=screen.Y}),out owner);if(owner!=(uint)pid)invalid++;}if(invalid!=0)throw new Exception("Marker row is occluded or foreign; refusing pixels");
     texture=Query(resource,"6f15aaf2-d208-4e89-9ab4-489535d34f9c");if(staging==IntPtr.Zero){TextureDesc td;Fn<GetTextureDesc>(texture,10)(texture,out td);td.Width=(uint)w;td.Height=1;td.Mips=1;td.Array=1;td.Samples=1;td.Quality=0;td.Usage=3;td.Bind=0;td.Access=0x20000;td.Misc=0;Check(Fn<CreateTexture>(device,5)(device,ref td,IntPtr.Zero,out staging));}
     var box=new Box{Left=(uint)sx,Top=(uint)sy,Front=0,Right=(uint)(sx+w),Bottom=(uint)(sy+1),Back=1};Fn<Copy>(context,46)(context,staging,0,0,0,0,texture,0,ref box);Mapped mapped;Check(Fn<Map>(context,14)(context,staging,0,1,0,out mapped));var pixels=new uint[9];int code=0;bool valid=true,dark=true;
     try{for(int bit=0;bit<9;bit++){double rx=bit<8?(bit+.5)*.45/8*scaleX:.60;uint p=unchecked((uint)Marshal.ReadInt32(mapped.Data,(int)Math.Round(rx*width*dpi)*4));int r=(int)((p>>16)&255),g=(int)((p>>8)&255),b=(int)(p&255);pixels[bit]=(uint)(r|(g<<8)|(b<<16));if(r>80||g>80||b>80)dark=false;if(bit<8){if(r>180&&g>180&&b>180)code|=1<<bit;else if(r>80||g>80||b>80)valid=false;}}}finally{Fn<Unmap>(context,15)(context,staging,0);}
     long now,ftnow;QueryPerformanceCounter(out now);GetSystemTimePreciseAsFileTime(out ftnow);long present=Marshal.ReadInt64(info,0);double epoch=(ftnow-116444736000000000L)/10000.0,presentAt=present>0?epoch-(now-present)*1000.0/frequency:(previous==null?epoch:previous.presentAt);
     previous=new Sample{at=(long)epoch,ms=watch.Elapsed.TotalMilliseconds,presentAt=presentAt,presentQpc=present,readbackDelayMs=present>0?(now-present)*1000.0/frequency:0,desktopPresented=present>0,accumulatedFrames=Marshal.ReadInt32(info,16),invalid=invalid,blank=dark,code=valid?code:-1,pixels=pixels};list.Add(previous);
    }finally{Free(ref texture);Free(ref resource);if(acquired){Fn<ReleaseFrame>(dup,14)(dup);acquired=false;}}
   }
  }finally{if(acquired&&dup!=IntPtr.Zero)Fn<ReleaseFrame>(dup,14)(dup);Free(ref staging);Free(ref dup);Free(ref context);Free(ref device);Free(ref output1);Free(ref output);Free(ref adapter);Free(ref factory);Marshal.FreeHGlobal(desc);Marshal.FreeHGlobal(info);}
  return list.ToArray();
 }
}
'@
Write-Output '@@READY'
[BrowserPresents]::Run($AppPid,$X,$Y,$Width,$Height,$Duration,$CounterScaleX,$CounterScaleY) | ConvertTo-Json -Depth 6 -Compress
