// GUI-local explicit selections only; never called with a path supplied by a page.
const fs=require('node:fs/promises'),path=require('node:path'),{randomBytes}=require('node:crypto'),{execFileSync}=require('node:child_process');
const MAX=10*1024*1024,CHUNK=20480;
function mime(bytes){if(bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))return 'image/png';if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';if(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')return 'image/webp';throw Error('Use PNG, JPEG or WebP images.');}
const directory=(home,id)=>{if(!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid selection');return path.join(home,'data/lavish/selections',id);};
async function cleanup(home,id){await fs.rm(directory(home,id),{recursive:true,force:true});}
async function prepare(home,paths,caps={}){
 if(!Array.isArray(paths)||paths.length>Math.min(4,Number(caps.count)||4))throw Error('Too many images selected. Select up to '+Math.min(4,Number(caps.count)||4)+'.');
 if(!paths.length)return {cancelled:true};
 const id=randomBytes(16).toString('hex'),dir=directory(home,id),files=[];await fs.mkdir(dir,{recursive:true,mode:0o700});
 try{for(const [i,file]of paths.entries()){
  if(typeof file!=='string'||!path.isAbsolute(file))throw Error('Invalid selected file');
  const before=await fs.lstat(file);if(!before.isFile()||before.isSymbolicLink()||before.size<1||before.size>Math.min(MAX,Number(caps.bytes)||MAX))throw Error('Select regular images within the upload size limit.');
  const handle=await fs.open(file,'r');let bytes;
  try{const stat=await handle.stat();if(!stat.isFile()||stat.ino!==before.ino||stat.size!==before.size)throw Error('Selected image changed');bytes=Buffer.alloc(stat.size+1);const result=await handle.read(bytes,0,bytes.length,0);const after=await handle.stat();if(result.bytesRead!==stat.size||after.size!==stat.size||after.mtimeMs!==stat.mtimeMs)throw Error('Selected image changed');bytes=bytes.subarray(0,result.bytesRead);}finally{await handle.close();}
  const type=mime(bytes);if(caps.mimes&&!caps.mimes.includes(type))throw Error('This image format is not accepted by this session.');
  const name=path.basename(file).replace(/[\x00-\x1f\x7f]/g,'').slice(0,200),chunks=Math.ceil(bytes.length/CHUNK);
  for(let n=0;n<chunks;n++)await fs.writeFile(path.join(dir,`${i}-${n}.json`),JSON.stringify({id:id+'-'+i,offset:n*CHUNK,base64:bytes.subarray(n*CHUNK,(n+1)*CHUNK).toString('base64')}),{mode:0o600});
  files.push({id:id+'-'+i,name,mime:type,size:bytes.length,chunks});
 }return {id,files};}catch(e){await cleanup(home,id);throw e;}
}
function pick(platform=process.platform,execute=execFileSync){
 const options={encoding:'utf8',timeout:120000,windowsHide:true,maxBuffer:65536};
 try{
  if(platform==='win32')return JSON.parse(execute('powershell.exe',['-NoProfile','-NonInteractive','-STA','-EncodedCommand',Buffer.from(require('./picker.cjs'),'utf16le').toString('base64')],options).replace(/^\uFEFF/,''));
  if(platform==='darwin')return JSON.parse(execute('osascript',['-l','JavaScript','-e',"const a=Application.currentApplication();a.includeStandardAdditions=true;JSON.stringify(a.chooseFile({withPrompt:'Attach images to Lavish',ofType:['public.png','public.jpeg','org.webmproject.webp'],multipleSelectionsAllowed:true}).map(p=>p.toString()))"],options));
  if(platform==='linux'){const raw=execute('zenity',['--file-selection','--title=Attach image to Lavish','--file-filter=Images | *.png *.jpg *.jpeg *.webp'],options);return raw?[raw.endsWith('\n')?raw.slice(0,-1):raw]:[];}
  throw Error('Use the full editor for file selection on this platform');
 }catch(error){if(platform==='darwin'&&String(error.stderr).includes('-128')||platform==='linux'&&error.status===1)return [];throw error;}
}
function savePick(platform=process.platform,execute=execFileSync){
 const options={encoding:'utf8',timeout:120000,windowsHide:true,maxBuffer:65536};
 try{
  if(platform==='win32')return JSON.parse(execute('powershell.exe',['-NoProfile','-NonInteractive','-STA','-EncodedCommand',Buffer.from(require('./save-picker.cjs'),'utf16le').toString('base64')],options).replace(/^\uFEFF/,''));
  if(platform==='darwin')return JSON.parse(execute('osascript',['-l','JavaScript','-e',"const a=Application.currentApplication();a.includeStandardAdditions=true;JSON.stringify(a.chooseFileName({withPrompt:'Export Lavish HTML',defaultName:'artifact.export.html'}).toString())"],options));
  if(platform==='linux'){const raw=execute('zenity',['--file-selection','--save','--confirm-overwrite','--title=Export Lavish HTML','--filename=artifact.export.html'],options);return raw.endsWith('\n')?raw.slice(0,-1):raw;}
  throw Error('Save dialog unavailable');
 }catch(error){if(platform==='darwin'&&String(error.stderr).includes('-128')||platform==='linux'&&error.status===1)return null;throw error;}
}
const signature=stat=>stat?{ino:stat.ino,size:stat.size,mtimeMs:stat.mtimeMs}:null;
async function saveOpen(home,destination){
 if(!destination)return {cancelled:true};if(!path.isAbsolute(destination))throw Error('Invalid destination');
 const stat=await fs.lstat(destination).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});if(stat&&(!stat.isFile()||stat.isSymbolicLink()))throw Error('Invalid destination');
 const id=randomBytes(16).toString('hex'),dir=directory(home,id);await fs.mkdir(dir,{recursive:true,mode:0o700});await fs.writeFile(path.join(dir,'destination.json'),JSON.stringify({destination,before:signature(stat)}),{mode:0o600});return {id};
}
async function saveCommit(home,id,count){
 if(!Number.isSafeInteger(count)||count<0||count>410)throw Error('Invalid export');const dir=directory(home,id),meta=JSON.parse(await fs.readFile(path.join(dir,'destination.json'),'utf8'));
 const chunks=[];let size=0;for(let n=0;n<count;n++){const item=JSON.parse(await fs.readFile(path.join(dir,`${n}.json`),'utf8'));if(typeof item.base64!=='string'||item.base64.length>27308||!/^[A-Za-z0-9+/]*={0,2}$/.test(item.base64))throw Error('Invalid export chunk');const bytes=Buffer.from(item.base64,'base64');size+=bytes.length;if(size>8388608)throw Error('Export too large');chunks.push(bytes);}
 const stat=await fs.lstat(meta.destination).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});if(JSON.stringify(signature(stat))!==JSON.stringify(meta.before))throw Error('Destination changed; select it again');
 const temporary=path.join(path.dirname(meta.destination),'.herdr-lavish-'+id+'.tmp');
 try{await fs.writeFile(temporary,Buffer.concat(chunks),{flag:'wx',mode:0o600});if(meta.before)await fs.rename(temporary,meta.destination);else{await fs.link(temporary,meta.destination);await fs.unlink(temporary);}return {saved:true,bytes:size};}finally{await fs.rm(temporary,{force:true});await cleanup(home,id);}
}
async function main(args){const[command,home,value,count]=args;if(command==='save-open')return saveOpen(home,savePick());if(command==='save-commit')return saveCommit(home,value,Number(count));if(command==='pick')return prepare(home,pick(),JSON.parse(value??'{}'));if(command==='cleanup'){await cleanup(home,value);return {removed:true};}throw Error('Unknown file operation');}
if(require.main===module)main(process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(()=>{console.error('Local selection or save was refused. Reselect regular image files within the session limits, or choose an unchanged writable export destination.');process.exitCode=1;});
module.exports={prepare,cleanup,mime,pick,savePick,saveOpen,saveCommit,CHUNK,MAX};
