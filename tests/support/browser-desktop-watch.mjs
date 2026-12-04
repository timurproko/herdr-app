import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawn} from 'node:child_process';import {once} from 'node:events';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
export async function watchDesktop(root){
 await fs.mkdir(root,{recursive:true});
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('./browser-desktop-observer.ps1',import.meta.url)),'-Root',root],{windowsHide:true,stdio:['ignore','ignore','pipe']});const exited=once(child,'exit');let stderr='';child.stderr.on('data',x=>stderr=(stderr+x).slice(-8192));
 try{for(let n=0;;n++){try{await fs.access(path.join(root,'observer-ready'));break;}catch{}if(n>=200||child.exitCode!==null)throw Error('Desktop observer failed: '+stderr);await delay(100);}}
 catch(error){child.kill();await exited;throw error;}
 return async()=>{
  await fs.writeFile(path.join(root,'observer-stop'),'stop');await Promise.race([exited,delay(15000)]);if(child.exitCode===null&&child.signalCode===null){child.kill();await exited;}
  if(stderr)throw Error(stderr);const result=JSON.parse((await fs.readFile(path.join(root,'desktop-observation.json'),'utf8')).replace(/^\uFEFF/,''));
  if(result.error||result.dropped)throw Error('Incomplete native observation: '+JSON.stringify({error:result.error,dropped:result.dropped}));return result;
 };
}
