// Read-only model of Herdr App v0.1.18, 9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c:
// src/window.rs agent_argv/unix_agent_argv/powershell_argv;
// src/remote_shell.rs launch/in_shell; src/programs.rs powershell_line.
// No shell or profile is executed by this fixture. A profile sentinel models
// startup effects occurring BEFORE the fixed inner argv, including a block/exec.
const psLine = argv => '& ' + argv.map(word=>"'"+word.replace(/['\u2018\u2019\u201a\u201b]/gu,'$&$&')+"'").join(' ');
const posix = '"$@"; exec "$0" -li';
const fish = 'command $argv[2..]; exec $argv[1] -li';
const fallback = '"$@"; exec "${SHELL:-sh}" -i';
const quote = text=>text.replaceAll("'","'\\''");
export function nativeSpaceLaunch(argv,{platform,remote,profile='normal'}={}) {
  const shell=platform==='windows'?'powershell.exe':platform==='macos'?'/bin/zsh':'/bin/bash';
  let routingArgv,profileArgv;
  if(remote) {
    const script=['shell=${SHELL:-/bin/sh}','case "${shell##*/}" in',
      `  fish) exec "$shell" -lic '${quote(fish)}' "$shell" "$@" ;;`,
      `  sh|bash|zsh|dash|ksh) exec "$shell" -lic '${quote(posix)}' "$shell" "$@" ;;`,
      `  *) exec sh -c '${quote(fallback)}' sh "$@" ;;`,'esac'].join('\n');
    routingArgv=['sh','-c',script,'sh',...argv];
    // The remote Windows fallback extracts the command from routingArgv[4..].
    profileArgv=platform==='windows'?['powershell.exe','-NoLogo','-NoExit','-Command',psLine(routingArgv.slice(4))]
      :[shell,'-lic',posix,shell,...argv];
  } else {
    profileArgv=platform==='windows'?[shell,'-NoExit','-Command',psLine(argv)]
      :[shell,platform==='macos'?'-lic':'-ic',platform==='macos'?posix:'"$@"; exec "$0" -i',shell,...argv];
    routingArgv=profileArgv;
  }
  const events=[{kind:'profile',sentinel:'user shell profile executed',effect:profile}];
  if(profile==='normal')events.push({kind:'inner',argv:[...argv]});
  const terminal=profile==='takeover'
    ?{program:{shell:false,agent:true,name:'profile-agent'},app:'profile-agent',output:'user shell profile executed\nprofile-owned work'}
    :{program:{shell:true,agent:false,name:profile==='blocking'?shell:argv[0]},app:null,output:'user shell profile executed\n'};
  return {routingArgv,profileArgv,events,terminal,innerStarted:profile==='normal'};
}
