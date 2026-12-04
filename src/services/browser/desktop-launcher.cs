// Owned desktop launcher only: no CDP parsing, page scripts, shell or debugger listener.
// Win64 ABI; built from source by tools/browser-launcher.mjs. Same-user account is trusted.
using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Collections.Generic;
using System.Globalization;
using System.Security.Principal;
using System.Runtime.InteropServices;
using System.Web.Script.Serialization;

internal static class DesktopLauncher {
    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] struct Startup {
        public int cb; public IntPtr reserved, desktop, title;
        public int x,y,width,height,xChars,yChars,fill,flags;
        public short show, reservedSize; public IntPtr reservedBytes,input,output,error;
    }
    [StructLayout(LayoutKind.Sequential)] struct StartupEx { public Startup si; public IntPtr attributes; }
    [StructLayout(LayoutKind.Sequential)] struct ProcessInfo { public IntPtr process,thread; public uint pid,tid; }
    [StructLayout(LayoutKind.Sequential)] struct Security { public int length; public IntPtr descriptor; public int inherit; }
    [StructLayout(LayoutKind.Sequential)] struct Limits {
        public long processTime,jobTime; public uint flags; public UIntPtr minimum,maximum;
        public uint active; public UIntPtr affinity; public uint priority,scheduling;
    }
    [StructLayout(LayoutKind.Sequential)] struct Io { public ulong a,b,c,d,e,f; }
    [StructLayout(LayoutKind.Sequential)] struct Extended { public Limits limits; public Io io; public UIntPtr processMemory,jobMemory,peakProcess,peakJob; }
    [StructLayout(LayoutKind.Sequential)] struct Accounting { public long user,kernel,periodUser,periodKernel; public uint faults,total,active,terminated; }
    [StructLayout(LayoutKind.Sequential)] struct FileTime { public uint low,high; }
    [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateDesktop(string name,IntPtr device,IntPtr mode,int flags,uint access,ref Security security);
    [DllImport("user32.dll")] static extern IntPtr GetProcessWindowStation();
    [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool GetUserObjectInformation(IntPtr handle,int index,StringBuilder name,int length,out int needed);
    [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr OpenDesktop(string name,int flags,bool inherit,uint access);
    [DllImport("user32.dll",SetLastError=true)] static extern bool CloseDesktop(IntPtr desktop);
    [DllImport("advapi32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool ConvertStringSecurityDescriptorToSecurityDescriptor(string s,int revision,out IntPtr descriptor,IntPtr size);
    [DllImport("advapi32.dll",SetLastError=true)] static extern bool GetTokenInformation(IntPtr token,int info,IntPtr data,int length,out int needed);
    [DllImport("kernel32.dll")] static extern IntPtr LocalFree(IntPtr p);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern void GetStartupInfo(out Startup si);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetHandleInformation(IntPtr handle,out uint flags);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetHandleInformation(IntPtr handle,uint mask,uint flags);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool InitializeProcThreadAttributeList(IntPtr list,int count,int flags,ref IntPtr size);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool UpdateProcThreadAttribute(IntPtr list,uint flags,IntPtr attribute,IntPtr value,IntPtr size,IntPtr previous,IntPtr returned);
    [DllImport("kernel32.dll")] static extern void DeleteProcThreadAttributeList(IntPtr list);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool CreateProcess(string app,StringBuilder cmd,IntPtr ps,IntPtr ts,bool inherit,uint flags,IntPtr env,string cwd,ref StartupEx si,out ProcessInfo pi);
    [DllImport("kernel32.dll",SetLastError=true)] static extern IntPtr CreateJobObject(IntPtr security,string name);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool SetInformationJobObject(IntPtr job,int info,ref Extended data,int size);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool QueryInformationJobObject(IntPtr job,int info,ref Accounting data,int size,IntPtr length);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool IsProcessInJob(IntPtr process,IntPtr job,out bool result);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool TerminateJobObject(IntPtr job,uint code);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool TerminateProcess(IntPtr process,uint code);
    [DllImport("kernel32.dll",SetLastError=true)] static extern uint ResumeThread(IntPtr thread);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr handle,uint ms);
    [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetProcessTimes(IntPtr process,out FileTime creation,out FileTime exit,out FileTime kernel,out FileTime user);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateFile(string name,uint access,uint sharing,ref Security security,uint disposition,uint flags,IntPtr template);

    static TextReader input = new StreamReader(Console.OpenStandardInput(),new UTF8Encoding(false,true),false,4096);
    static JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength=16384, RecursionLimit=8 };
    static IntPtr desktop,job,attributes,handles,jobs,crt,desktopText,nul;
    static bool attributesInitialized,created;
    static ProcessInfo browser;
    static string desktopName,owner,operation="configuration";
    static AutoResetEvent permit = new AutoResetEvent(false);
    static void Check(bool ok) { if(!ok) throw new InvalidOperationException("native"); }
    static string Line(int limit) {
        var b=new StringBuilder(); int c;
        while((c=input.Read())!=-1) { if(c=='\n')return b.ToString().TrimEnd('\r'); if(b.Length>=limit)throw new InvalidOperationException("input"); b.Append((char)c); }
        return null;
    }
    static void Emit(string phase) {
        var data=new Dictionary<string,object>{{"version",1},{"owner",owner},{"phase",phase},{"desktop",desktopName},{"helperPid",System.Diagnostics.Process.GetCurrentProcess().Id}};
        FileTime hc,he,hk,hu;Check(GetProcessTimes(new IntPtr(-1),out hc,out he,out hk,out hu));data["helperCreated"]=(((ulong)hc.high<<32)|hc.low).ToString(CultureInfo.InvariantCulture);
        if(created) { FileTime c,e,k,u; Check(GetProcessTimes(browser.process,out c,out e,out k,out u)); data["browserPid"]=browser.pid; data["browserCreated"]=(((ulong)c.high<<32)|c.low).ToString(CultureInfo.InvariantCulture); }
        Console.WriteLine(json.Serialize(data)); Console.Out.Flush();
    }
    static void Phase(string phase) { Emit(phase); Check(permit.WaitOne(10000)); }
    static string Quote(string s) {
        var b=new StringBuilder("\"");int slashes=0;
        foreach(char c in s) { if(c=='\\'){slashes++;continue;} b.Append('\\',slashes*(c=='\"'?2:1));slashes=0;if(c=='\"')b.Append('\\');b.Append(c); }
        b.Append('\\',slashes*2);return b.Append('"').ToString();
    }
    static string Absolute(string value,bool directory) {
        Check(value!=null && value.Length<4096 && value.IndexOfAny(new char[]{'\0','\r','\n','"'})<0 && Path.IsPathRooted(value));
        string full=Path.GetFullPath(value);Check(directory?Directory.Exists(full):File.Exists(full));
        // Profile ancestor junctions/reparse points are not an ownership boundary.
        for(string p=full;!String.IsNullOrEmpty(p);p=Path.GetDirectoryName(p))Check((File.GetAttributes(p)&FileAttributes.ReparsePoint)==0);
        return full;
    }
    static bool Elevated(IntPtr token) {
        IntPtr data=Marshal.AllocHGlobal(4);int needed;
        try{Check(GetTokenInformation(token,20,data,4,out needed));return Marshal.ReadInt32(data)!=0;}
        finally{Marshal.FreeHGlobal(data);}
    }
    static void Setup() {
        Check(IntPtr.Size==8);
        operation="logon-identity";string logon=null;int needed;
        using(var identity=WindowsIdentity.GetCurrent()) {
            // Elevated Chromium can de-elevate through Explorer outside this desktop/job.
            // Refuse the unsafe launch context, never add de-elevation/sandbox bypass flags.
            operation="normal-user-token";Check(!Elevated(identity.Token));
            operation="logon-identity";
            GetTokenInformation(identity.Token,28,IntPtr.Zero,0,out needed);Check(needed>0&&needed<65536);
            IntPtr tokenGroups=Marshal.AllocHGlobal(needed);
            try{Check(GetTokenInformation(identity.Token,28,tokenGroups,needed,out needed));Check(Marshal.ReadInt32(tokenGroups)==1);logon=new SecurityIdentifier(Marshal.ReadIntPtr(tokenGroups,8)).Value;}
            finally{Marshal.FreeHGlobal(tokenGroups);}
        }
        Check(logon!=null&&logon.StartsWith("S-1-5-5-",StringComparison.Ordinal));
        operation="desktop-security";
        IntPtr sd; // Desktop rights minus SWITCHDESKTOP/HOOKCONTROL/JOURNAL*: no input-desktop switching.
        Check(ConvertStringSecurityDescriptorToSecurityDescriptor("D:P(A;;0xC7;;;SY)(A;;0xC7;;;"+logon+")",1,out sd,IntPtr.Zero));
        try { var sa=new Security{length=Marshal.SizeOf(typeof(Security)),descriptor=sd};
            operation="desktop-create";
            desktopName="HerdrBrowser-"+Guid.NewGuid().ToString("N");
            desktop=CreateDesktop(desktopName,IntPtr.Zero,IntPtr.Zero,0,0xC7,ref sa);
            if(desktop==IntPtr.Zero) { int error=Marshal.GetLastWin32Error();if(error==5||error==50||error==120)throw new NotSupportedException();Check(false); }
        } finally { LocalFree(sd); }
        Phase("desktop");
        job=CreateJobObject(IntPtr.Zero,null);Check(job!=IntPtr.Zero);
        var limits=new Extended();limits.limits.flags=0x2000; // KILL_ON_JOB_CLOSE, no breakaway.
        Check(SetInformationJobObject(job,9,ref limits,Marshal.SizeOf(typeof(Extended))));
        IntPtr size=IntPtr.Zero;InitializeProcThreadAttributeList(IntPtr.Zero,2,0,ref size);
        Check(size.ToInt64()>0&&size.ToInt64()<65536);attributes=Marshal.AllocHGlobal(size);
        Check(InitializeProcThreadAttributeList(attributes,2,0,ref size));attributesInitialized=true;
        jobs=Marshal.AllocHGlobal(IntPtr.Size);Marshal.WriteIntPtr(jobs,job);
        if(!UpdateProcThreadAttribute(attributes,0,new IntPtr(0x2000d),jobs,new IntPtr(IntPtr.Size),IntPtr.Zero,IntPtr.Zero)) {
            int error=Marshal.GetLastWin32Error();if(error==87||error==50||error==120)throw new NotSupportedException();Check(false);
        }
        Phase("job");
    }
    static void Launch(string exe,string profile,double scale) {
        Startup inherited;GetStartupInfo(out inherited);
        Check(inherited.reservedBytes!=IntPtr.Zero&&inherited.reservedSize>=4);
        int count=Marshal.ReadInt32(inherited.reservedBytes);Check(count>=5&&count<=32&&inherited.reservedSize>=4+count*(1+IntPtr.Size));
        var pipes=new IntPtr[2];
        for(int i=0;i<2;i++) { pipes[i]=Marshal.ReadIntPtr(inherited.reservedBytes,4+count+(i+3)*IntPtr.Size);uint f;Check(pipes[i]!=IntPtr.Zero&&pipes[i]!=new IntPtr(-1)&&GetHandleInformation(pipes[i],out f));Check(SetHandleInformation(pipes[i],1,1)); }
        Check(pipes[0]!=pipes[1]);
        var sa=new Security{length=Marshal.SizeOf(typeof(Security)),inherit=1};
        nul=CreateFile("NUL",0xC0000000,3,ref sa,3,0,IntPtr.Zero);Check(nul!=new IntPtr(-1)&&nul!=IntPtr.Zero);
        // Construct exactly 5 CRT descriptors. Never forward the parent's descriptor table.
        int bytes=4+5*(1+IntPtr.Size);crt=Marshal.AllocHGlobal(bytes);Marshal.WriteInt32(crt,5);
        for(int i=0;i<5;i++) { Marshal.WriteByte(crt,4+i,(byte)(i<3?0x81:0x09));Marshal.WriteIntPtr(crt,4+5+i*IntPtr.Size,i<3?nul:pipes[i-3]); }
        handles=Marshal.AllocHGlobal(3*IntPtr.Size);Marshal.WriteIntPtr(handles,nul);Marshal.WriteIntPtr(handles,IntPtr.Size,pipes[0]);Marshal.WriteIntPtr(handles,2*IntPtr.Size,pipes[1]);
        Check(UpdateProcThreadAttribute(attributes,0,new IntPtr(0x20002),handles,new IntPtr(3*IntPtr.Size),IntPtr.Zero,IntPtr.Zero));
        var station=new StringBuilder(256);int stationBytes;Check(GetUserObjectInformation(GetProcessWindowStation(),2,station,512,out stationBytes));
        Check(System.Text.RegularExpressions.Regex.IsMatch(station.ToString(),"\\A[a-zA-Z0-9._$-]{1,128}\\z"));
        desktopText=Marshal.StringToHGlobalUni(station.ToString()+"\\"+desktopName);
        var start=new StartupEx{attributes=attributes};start.si.cb=Marshal.SizeOf(typeof(StartupEx));start.si.desktop=desktopText;
        start.si.flags=0x100;start.si.input=nul;start.si.output=nul;start.si.error=nul;start.si.reservedSize=(short)bytes;start.si.reservedBytes=crt;
        string command=Quote(exe)+" --remote-debugging-pipe --user-data-dir="+Quote(profile)+" --force-device-scale-factor="+scale.ToString(CultureInfo.InvariantCulture)+
            " --no-first-run --no-default-browser-check --disable-extensions --disable-background-networking --disable-component-update --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling about:blank";
        // JOB_LIST makes membership atomic with creation: a crash here cannot strand a suspended child.
        Check(CreateProcess(exe,new StringBuilder(command),IntPtr.Zero,IntPtr.Zero,true,0x80004|0x400,IntPtr.Zero,null,ref start,out browser));created=true;
        bool member;Check(IsProcessInJob(browser.process,job,out member)&&member);
        Phase("created"); // Parent persists identity before permitting resume.
        Check(ResumeThread(browser.thread)!=0xffffffff);Emit("ready");
        Check(WaitForSingleObject(browser.process,0xffffffff)==0);
    }
    static bool Cleanup(bool graceful) {
        bool clean=true;
        if(job!=IntPtr.Zero) {
            var a=new Accounting();bool empty=false;
            // Normal root exit may precede a utility process flushing profile data.
            if(graceful)for(int i=0;i<20;i++){if(QueryInformationJobObject(job,1,ref a,Marshal.SizeOf(typeof(Accounting)),IntPtr.Zero)&&a.active==0){empty=true;break;}Thread.Sleep(50);}
            if(!empty)clean=TerminateJobObject(job,0);
            for(int i=0;i<100;i++){if(QueryInformationJobObject(job,1,ref a,Marshal.SizeOf(typeof(Accounting)),IntPtr.Zero)&&a.active==0){empty=true;break;}Thread.Sleep(50);}
            clean=clean&&empty;CloseHandle(job);job=IntPtr.Zero;
        }
        // Only this exact handle, never a PID/name lookup. Defensive path for failed atomic creation.
        if(created&&WaitForSingleObject(browser.process,0)!=0){TerminateProcess(browser.process,1);clean=WaitForSingleObject(browser.process,5000)==0&&clean;}
        if(browser.thread!=IntPtr.Zero)CloseHandle(browser.thread);if(browser.process!=IntPtr.Zero)CloseHandle(browser.process);
        if(attributesInitialized)DeleteProcThreadAttributeList(attributes);
        foreach(IntPtr p in new IntPtr[]{attributes,handles,jobs,crt,desktopText})if(p!=IntPtr.Zero)Marshal.FreeHGlobal(p);
        if(nul!=IntPtr.Zero&&nul!=new IntPtr(-1))CloseHandle(nul);
        if(desktop!=IntPtr.Zero)clean=CloseDesktop(desktop)&&clean;
        return clean;
    }
    public static int Main(string[] args) {
        if(args.Length==2&&args[0]=="--inspect"&&System.Text.RegularExpressions.Regex.IsMatch(args[1],"\\AHerdrBrowser-[a-f0-9]{32}\\z")) {
            IntPtr d=OpenDesktop(args[1],0,false,1);int error=Marshal.GetLastWin32Error();
            if(d!=IntPtr.Zero){CloseDesktop(d);Console.WriteLine("{\"present\":true}");return 0;}
            if(error==2){Console.WriteLine("{\"present\":false}");return 0;}return 1;
        }
        if(args.Length==1&&args[0]=="--check")try{
            using(var identity=WindowsIdentity.GetCurrent()){Console.WriteLine(json.Serialize(new {elevated=Elevated(identity.Token)}));return 0;}
        }catch{return 1;}
        bool unsupported=false,success=false;
        // If parent fails to send config/phase permits, kernel handle cleanup is still guaranteed.
        var startupTimer=new Timer(delegate{Environment.Exit(3);},null,15000,Timeout.Infinite);
        try {
            Check(args.Length==0);
            var config=json.Deserialize<Dictionary<string,object>>(Line(16384));
            Check(config!=null&&config.Count==5&&config["version"] is int&&(int)config["version"]==1);
            owner=(string)config["owner"];Check(owner!=null&&System.Text.RegularExpressions.Regex.IsMatch(owner,"\\A[a-f0-9]{32}\\z"));
            operation="executable";string exe=Absolute((string)config["exe"],false);
            operation="profile";string profile=Absolute((string)config["profile"],true);
            string basename=Path.GetFileName(exe);Check(basename.Equals("msedge.exe",StringComparison.OrdinalIgnoreCase)||basename.Equals("chrome.exe",StringComparison.OrdinalIgnoreCase));
            double scale=Convert.ToDouble(config["scale"],CultureInfo.InvariantCulture);Check(!Double.IsNaN(scale)&&scale>=1&&scale<=4);
            var watcher=new Thread(delegate(){try{string line;while((line=Line(32))!=null){if(line!="continue")Environment.Exit(4);permit.Set();} }catch{}Environment.Exit(4);});watcher.IsBackground=true;watcher.Start();
            Setup();
            startupTimer.Change(Timeout.Infinite,Timeout.Infinite); // Phase waits remain bounded; worker owns full startup deadline.
            Launch(exe,profile,scale);success=true;
        } catch(NotSupportedException) { unsupported=!created; }
          catch { }
        finally { startupTimer.Dispose(); }
        bool clean=Cleanup(success);
        // Final status contains no page data. Worker requires successful cleanup before capability fallback.
        Console.WriteLine(json.Serialize(new {version=1,owner=owner,phase=clean?(unsupported?"unavailable":success?"closed":"error"):"uncertain",desktop=desktopName,operation=operation}));
        return clean&&success?0:unsupported&&clean?2:1;
    }
}
