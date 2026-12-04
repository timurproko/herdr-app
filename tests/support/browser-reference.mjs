// Owned ordinary headed-browser reference only; never attaches to a personal profile.
import fs from 'node:fs/promises';import {spawn} from 'node:child_process';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{executable}=require('../../src/services/browser/browser.cjs'),{Pipe}=require('../../src/services/browser/transport.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export async function browserReference({root,url,width,height,scale}){
 const child=spawn(executable(),['--remote-debugging-pipe',`--user-data-dir=${root}/reference-profile`,'--no-first-run','--no-default-browser-check','--disable-extensions','--window-size=1280,900','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']}),pipe=new Pipe(child);
 const receipt={pid:child.pid,headed:true,profile:root+'/reference-profile'};
 try{receipt.version=await pipe.send('Browser.getVersion');receipt.gpu=(await pipe.send('SystemInfo.getInfo')).gpu.featureStatus;
  const {targetId}=await pipe.send('Target.createTarget',{url:'about:blank',newWindow:true});const {sessionId:s}=await pipe.send('Target.attachToTarget',{targetId,flatten:true});await pipe.send('Page.enable',{},s);
  await pipe.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:scale,mobile:false},s);await pipe.send('Page.navigate',{url},s);await sleep(1000);
  receipt.geometry=(await pipe.send('Runtime.evaluate',{expression:'({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,svg:document.querySelector("svg")?.getBoundingClientRect().toJSON()})',returnByValue:true},s)).result?.value;
  const image=await pipe.send('Page.captureScreenshot',{format:'png',fromSurface:true},s);await fs.writeFile(root+'/headed-reference.png',Buffer.from(image.data,'base64'));
  receipt.width=width*scale;receipt.height=height*scale;
 }finally{await pipe.send('Browser.close').catch(()=>{});if(child.exitCode===null)await Promise.race([new Promise(r=>child.once('exit',r)),sleep(2500)]);if(child.exitCode===null){child.kill();await sleep(300)}pipe.close();receipt.stopped=child.exitCode!==null;await fs.writeFile(root+'/headed-reference.json',JSON.stringify(receipt,null,2));if(!receipt.stopped)throw Error('Owned reference browser did not stop');}
 return receipt;
}
