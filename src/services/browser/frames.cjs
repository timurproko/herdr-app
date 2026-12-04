// SVG-wrapped JPEG/layering adapted from Sina Dilek's herdr-browser (MIT).
// See the original license and revision packaged in custom-browser/LICENSE.txt and UPSTREAM.txt.
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {performance}=require('node:perf_hooks');
const {FRAME_FORMAT='svg',BUFFER_OVERLAP_MS=500,FRAME_DIAGNOSTICS=false}=require('./config.cjs');
const digest = value => createHash('sha256').update(value).digest('hex');
const alive = pid => {try{process.kill(pid,0);return true;}catch{return false;}};
const KEEP = 40, MAX_FRAME = 8 * 1024 * 1024;
function jpegSize(bytes){
  if(bytes[0]!==255||bytes[1]!==216)return null;
  for(let at=2;at+8<bytes.length;){
    if(bytes[at++]!==255)return null;while(bytes[at]===255)at++;
    const marker=bytes[at++];if(marker===217||marker===218)return null;if(marker===1||marker>=208&&marker<=215)continue;
    if(at+2>bytes.length)return null;const length=bytes.readUInt16BE(at);if(length<2||at+length>bytes.length)return null;
    if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return {width:bytes.readUInt16BE(at+5),height:bytes.readUInt16BE(at+3)};
    at+=length;
  }return null;
}
async function directory(home, relative) {
  if (!path.isAbsolute(home)) throw Error('App home must be absolute');
  let current = path.resolve(home);
  const base = await fs.lstat(current); if (!base.isDirectory() || base.isSymbolicLink()) throw Error('Unsafe app home');
  for (const part of relative.split('/')) {
    if (!/^[a-zA-Z0-9._-]+$/.test(part) || part === '..' || part === '.') throw Error('Unsafe browser directory');
    current = path.join(current, part);
    await fs.mkdir(current, { mode: 0o700 }).catch(e => { if (e.code !== 'EEXIST') throw e; });
    const stat = await fs.lstat(current); if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('Unsafe browser directory');
  }
  return current;
}
// data/ is intentionally outside Herdr's watched mod tree. A directory event
// under mods/ expands to all its assets and evicts still-displayed GPU images.
class Frames {
  constructor(home, id, format=FRAME_FORMAT) { if (!['svg','jpeg','png'].includes(format))throw Error('Invalid frame format');this.format=format; if (!/^[a-f0-9]{32}$/.test(id)) throw Error('Invalid frame owner'); this.home = home; this.relative = `data/browser/frames/${id}`; this.files = []; this.hashes = {}; this.n = 0; this.layers = []; this.recent=[]; }
  async init() { this.dir = await directory(this.home, this.relative); if ((await fs.readdir(this.dir)).length) throw Error('Frame owner already exists'); await this.record(); }
  async record() {
    const file=path.join(this.dir,'owner.json'),temp=file+'.tmp';
    await fs.writeFile(temp,JSON.stringify({version:1,pid:process.pid,files:this.hashes}),{flag:'wx',mode:0o600});await fs.rename(temp,file);
  }
  async put(p) {
    const started=performance.now(),queueMs=Number.isFinite(p.receivedAt)?Math.max(0,Date.now()-p.receivedAt):undefined;
    let { deviceWidth: width, deviceHeight: height } = p.metadata ?? {};
    if (![width,height].every(x => Number.isInteger(x) && x > 0 && x <= 8192) || typeof p.data !== 'string' || p.data.length > MAX_FRAME || !/^[A-Za-z0-9+/]+={0,2}$/.test(p.data)) throw Error('Invalid browser frame');
    const bytes=Buffer.from(p.data,'base64');
    const raster=bytes.length>=24&&bytes.readUInt32BE(0)===0x89504e47?{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)}:jpegSize(bytes);if(raster){width=raster.width;height=raster.height;}
    const decoded=performance.now();
    if (![width,height].every(x=>Number.isInteger(x)&&x>0&&x<=4096))throw Error('Invalid raster size');
    const format=this.format==='svg'?'svg':bytes.length>=24&&bytes.readUInt32BE(0)===0x89504e47?'png':this.format;
    if (this.closed || this.busy) return null;
    if(this.files.length>=KEEP+4)throw Error('Frame cache unavailable');
    this.busy = true;
    const name = `${++this.n}.${format==='jpeg'?'jpg':format}`, file = path.join(this.dir,name), temp = file + '.tmp';
    let created = false;
    try {
      await directory(this.home, this.relative);
      // Intrinsic dimensions must match raster pixels: quarter-size SVGs rasterized
      // the capture down before the host enlarged it, destroying high-DPI text.
      const payload=this.format==='svg'?Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" xlink:href="data:image/jpeg;base64,${p.data}"/></svg>`):bytes;
      const prepared=performance.now(),hash=digest(payload),hashed=performance.now();
      await fs.writeFile(temp,payload,{flag:'wx',mode:0o600});
      const written=performance.now();
      created = true;
      if (await fs.lstat(file).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;})) throw Error('Frame filename conflict');
      await fs.rename(temp,file);const renamed=performance.now();this.files.push(name);this.hashes[name]=hash;await this.record();
      const recorded=performance.now();
      const frame = { path: `${this.relative}/${name}`, width, height, scroll:{x:p.metadata?.scrollOffsetX,y:p.metadata?.scrollOffsetY},at: Date.now(),slot:(this.n-1)%3,
        timings:{transportParseMs:p.transportParseMs,queueMs,decodeBase64Ms:decoded-started,prepareMs:prepared-decoded,writeHashManifestMs:recorded-prepared,...(FRAME_DIAGNOSTICS?{pipeReadMs:p.pipeReadMs,captureToArrivalMs:p.captureToArrivalMs,captureClockResidualMs:p.captureClockResidualMs,hashMs:hashed-prepared,writeMs:written-hashed,renameMs:renamed-written,manifestMs:recorded-renamed}:{}),captureBytes:bytes.length,fileBytes:payload.length,format},effectiveScale:p.physicalWidth>0&&p.physicalHeight>0?Math.min(width/p.physicalWidth,height/p.physicalHeight):p.effectiveScale??1,...(p.displayScale>=1&&p.physicalWidth>0?{display:{width:p.physicalWidth,height:p.physicalHeight,scale:p.displayScale}}:{}) };
      // Fallbacks remain unchanged long enough to finish the host's asynchronous
      // load. Rotating all three sources on every publication can evict each
      // candidate before decode finishes even though three elements are mounted.
      if(BUFFER_OVERLAP_MS>0){
        this.recent=[frame,...this.recent].slice(0,KEEP);
        const previous=this.layers[2];this.layers[2]={...frame,slot:2};
        this.layers[1]={...(previous??frame),slot:1};
        if(!this.layers[0]){this.layers[0]={...frame,slot:0};this.fallbackAt=frame.at;}
        else if(frame.at-this.fallbackAt>=BUFFER_OVERLAP_MS){
          // Never swap the long-held fallback to another just-arrived image.
          const aged=this.recent.find(f=>frame.at-f.at>=Math.min(250,BUFFER_OVERLAP_MS/2));
          if(aged){this.layers[0]={...aged,slot:0};this.fallbackAt=frame.at;}
        }
      }else this.layers=[...this.layers.slice(-2),frame];
      const protectedFiles = this.retained??new Set(this.layers.filter(Boolean).map(f => path.basename(f.path)));
      // Four cheaper UI images may hide decode latency without increasing the
      // original KEEP+3 live-file bound or KEEP+4 in-progress ownership ledger.
      const retained=new Set(protectedFiles);
      for(const name of this.files.slice(-KEEP).reverse())if(retained.size<KEEP+3)retained.add(name);
      for (const old of [...this.files]) if (!retained.has(old)) {
        await fs.unlink(path.join(this.dir,old)); this.files.splice(this.files.indexOf(old),1);delete this.hashes[old];
      }
      frame.timings.totalMs=performance.now()-started;
      if(FRAME_DIAGNOSTICS)frame.timings.retentionMs=performance.now()-recorded;
      return { ...frame, layers: this.layers.filter(Boolean) };
    } finally { this.busy = false; if(created) await fs.rm(temp,{force:true}); }
  }
  async close() {
    this.closed = true;
    // Never recursive-delete unknown files, even in an owned session directory.
    if (!this.dir) return;
    await directory(this.home,this.relative);
    for (const name of this.files) await fs.unlink(path.join(this.dir,name)).catch(e => { if (e.code !== 'ENOENT') throw e; });
    this.files = []; await fs.unlink(path.join(this.dir,'owner.json')).catch(e=>{if(e.code!=='ENOENT')throw e;});await fs.rmdir(this.dir).catch(e => { if (!['ENOENT','ENOTEMPTY'].includes(e.code)) throw e; });
  }
}
async function recoverFrameRoot(home,base) {
  const root=await directory(home,base);
  for(const name of await fs.readdir(root)) {
    if(!/^[a-f0-9]{32}$/.test(name))continue;
    const dir=await directory(home,`${base}/${name}`),file=path.join(dir,'owner.json');
    let owner;try{const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>16384)continue;owner=JSON.parse(await fs.readFile(file,'utf8'));}catch{continue;}
    if(owner?.version!==1||!Number.isInteger(owner.pid)||alive(owner.pid)||!owner.files||typeof owner.files!=='object'||Array.isArray(owner.files)||Object.keys(owner.files).length>44)continue;
    for(const [name,hash]of Object.entries(owner.files))if(/^\d+\.(svg|jpg|png)$/.test(name)&&/^[a-f0-9]{64}$/.test(hash)){
      const target=path.join(dir,name);try{const stat=await fs.lstat(target);if(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=MAX_FRAME+1024&&digest(await fs.readFile(target))===hash)await fs.unlink(target);}catch{}
    }
    if((await fs.readdir(dir)).every(name=>name==='owner.json')){await fs.unlink(file);await fs.rmdir(dir);}
  }
}
async function recoverFrames(home){
  await recoverFrameRoot(home,'data/browser/frames');
  // Retire only manifest-proven stale files from the former watched asset root.
  const legacy=path.join(home,'mods/custom-browser-frames');
  if(await fs.lstat(legacy).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;}))await recoverFrameRoot(home,'mods/custom-browser-frames');
}
module.exports = { directory, Frames, recoverFrames, KEEP, MAX_FRAME, jpegSize };
