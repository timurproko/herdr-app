// Standalone bookmark transactions; deliberately independent of the Browser companion.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function bookmarks(home,request,{io=fs}={}) {
  const model=await import('./bookmark-model.mjs');
  if(!request||typeof request!=='object'||Array.isArray(request))throw Error('Invalid bookmark request.');
  const root=path.resolve(home);
  function directory(dir,create){
    let stat;try{stat=io.lstatSync(dir);}catch(e){if(e.code!=='ENOENT'||!create)throw e;io.mkdirSync(dir,{mode:0o700});stat=io.lstatSync(dir);}
    if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('Unsafe bookmark storage directory.');
  }
  // Refuse links in every existing component, including the selected app home.
  const parsed=path.parse(root);let cursor=parsed.root;
  for(const part of root.slice(parsed.root.length).split(path.sep).filter(Boolean)){cursor=path.join(cursor,part);directory(cursor,false);}
  const dir=path.join(root,'data','browser');
  for(const part of [path.join(root,'data'),dir]){try{directory(part,request.op!=='read');}catch(e){if(e.code==='ENOENT'&&request.op==='read')return model.emptyBookmarks();throw e;}}
  const file=path.join(dir,'bookmarks.json'),lock=file+'.lock';
  function regular(name,missing=true){try{const stat=io.lstatSync(name);if(stat.isSymbolicLink()||!stat.isFile()||stat.nlink!==1)throw Error('Unsafe bookmark storage file.');return stat;}catch(e){if(missing&&e.code==='ENOENT')return null;throw e;}}
  function read(){
    const stat=regular(file);if(!stat)return model.emptyBookmarks();
    if(stat.size>model.BOOKMARK_LIMITS.bytes)throw Error('Bookmark collection exceeds the size limit.');
    const fd=io.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
    try{const opened=io.fstatSync(fd);if(opened.ino!==stat.ino||opened.dev!==stat.dev||opened.size>model.BOOKMARK_LIMITS.bytes)throw Error('Bookmark file changed. Refresh before trying again.');return model.validateBookmarks(JSON.parse(io.readFileSync(fd,'utf8')));}finally{io.closeSync(fd);}
  }
  if(request.op==='read')return read();
  let lockFd,temp,tempFd;
  try{
    try{lockFd=io.openSync(lock,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error('Bookmarks are busy. Refresh before trying again.');throw e;}
    const collection=read(),next=model.mutateBookmarks(collection,request,()=>crypto.randomUUID());
    const bytes=JSON.stringify(next)+'\n';if(Buffer.byteLength(bytes)>model.BOOKMARK_LIMITS.bytes)throw Error('Bookmark collection exceeds the size limit.');
    temp=path.join(dir,`.bookmarks-${crypto.randomUUID()}.tmp`);tempFd=io.openSync(temp,'wx',0o600);
    io.writeFileSync(tempFd,bytes);io.fsyncSync(tempFd);io.closeSync(tempFd);tempFd=null;
    directory(root,false);directory(path.join(root,'data'),false);directory(dir,false);regular(file);
    io.renameSync(temp,file);temp=null;
    return next;
  }finally{
    if(tempFd!=null)io.closeSync(tempFd);
    if(temp){try{io.unlinkSync(temp);}catch{}}
    if(lockFd!=null){io.closeSync(lockFd);io.unlinkSync(lock);}
  }
}
module.exports={bookmarks};
if(require.main===module){
  (async()=>{
    // UI uses encoded JSON, never interpolated shell text; error output contains no paths/URLs.
    let request;try{const input=process.argv[3]??'';if(input.length>32768)throw Error();request=JSON.parse(Buffer.from(input,'base64').toString('utf8'));}catch{throw Error('Invalid bookmark request.');}
    return bookmarks(process.argv[2],request);
  })().then(collection=>console.log(JSON.stringify({ok:true,collection}))).catch(error=>{console.log(JSON.stringify({ok:false,error:/^(?:Bookmark|Folder|Page|Only credential|Enter a name|Unsupported bookmark|Invalid bookmark|Unsafe bookmark)/.test(error.message)?error.message:'Bookmark operation did not finish. Refresh before trying again.'}));process.exitCode=1;});
}
