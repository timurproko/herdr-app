// SVG-wrapped JPEG/layering adapted from Sina Dilek's herdr-browser (MIT).
// See the original license and revision packaged in custom-browser/LICENSE.txt and UPSTREAM.txt.
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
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
class Frames {
  constructor(home, id) { if (!/^[a-f0-9]{32}$/.test(id)) throw Error('Invalid frame owner'); this.home = home; this.relative = `mods/custom-browser-frames/${id}`; this.files = []; this.hashes = {}; this.n = 0; this.layers = []; }
  async init() { this.dir = await directory(this.home, this.relative); if ((await fs.readdir(this.dir)).length) throw Error('Frame owner already exists'); await this.record(); }
  async record() {
    const file=path.join(this.dir,'owner.json'),temp=file+'.tmp';
    await fs.writeFile(temp,JSON.stringify({version:1,pid:process.pid,files:this.hashes}),{flag:'wx',mode:0o600});await fs.rename(temp,file);
  }
  async put(p) {
    let { deviceWidth: width, deviceHeight: height } = p.metadata ?? {};
    if (![width,height].every(x => Number.isInteger(x) && x > 0 && x <= 8192) || typeof p.data !== 'string' || p.data.length > MAX_FRAME || !/^[A-Za-z0-9+/]+={0,2}$/.test(p.data)) throw Error('Invalid browser frame');
    const raster=jpegSize(Buffer.from(p.data,'base64'));if(raster){width=raster.width;height=raster.height;}
    if (![width,height].every(x=>Number.isInteger(x)&&x>0&&x<=8192))throw Error('Invalid raster size');
    if (this.closed || this.busy) return null;
    this.busy = true;
    const name = `${++this.n}.svg`, file = path.join(this.dir,name), temp = file + '.tmp';
    let created = false;
    try {
      await directory(this.home, this.relative);
      // Intrinsic dimensions must match raster pixels: quarter-size SVGs rasterized
      // the capture down before the host enlarged it, destroying high-DPI text.
      await fs.writeFile(temp, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" xlink:href="data:image/jpeg;base64,${p.data}"/></svg>`, { flag: 'wx', mode: 0o600 });
      created = true;
      if (await fs.lstat(file).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;})) throw Error('Frame filename conflict');
      await fs.rename(temp,file); this.files.push(name);this.hashes[name]=digest(await fs.readFile(file));await this.record();
      const frame = { path: `${this.relative}/${name}`, width, height, at: Date.now() };
      this.layers[2] = frame;
      if (!this.layers[1]) this.layers[1] = frame;
      else if (frame.at - this.layers[1].at >= 1000) { this.layers[0] = this.layers[1]; this.layers[1] = frame; }
      const protectedFiles = new Set(this.layers.filter(Boolean).map(f => path.basename(f.path)));
      const recent = new Set(this.files.slice(-KEEP));
      for (const old of [...this.files]) if (!recent.has(old) && !protectedFiles.has(old)) {
        await fs.unlink(path.join(this.dir,old)); this.files.splice(this.files.indexOf(old),1);delete this.hashes[old];
      }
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
async function recoverFrames(home) {
  const root=await directory(home,'mods/custom-browser-frames');
  for(const name of await fs.readdir(root)) {
    if(!/^[a-f0-9]{32}$/.test(name))continue;
    const dir=await directory(home,`mods/custom-browser-frames/${name}`),file=path.join(dir,'owner.json');
    let owner;try{const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>16384)continue;owner=JSON.parse(await fs.readFile(file,'utf8'));}catch{continue;}
    if(owner?.version!==1||!Number.isInteger(owner.pid)||alive(owner.pid)||!owner.files||typeof owner.files!=='object'||Array.isArray(owner.files)||Object.keys(owner.files).length>44)continue;
    for(const [name,hash]of Object.entries(owner.files))if(/^\d+\.svg$/.test(name)&&/^[a-f0-9]{64}$/.test(hash)){
      const target=path.join(dir,name);try{const stat=await fs.lstat(target);if(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=MAX_FRAME+1024&&digest(await fs.readFile(target))===hash)await fs.unlink(target);}catch{}
    }
    if((await fs.readdir(dir)).every(name=>name==='owner.json')){await fs.unlink(file);await fs.rmdir(dir);}
  }
}
module.exports = { directory, Frames, recoverFrames, KEEP, MAX_FRAME, jpegSize };
