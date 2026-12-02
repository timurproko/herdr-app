// SVG-wrapped JPEG/layering adapted from Sina Dilek's herdr-browser (MIT).
// See the original license and revision packaged in custom-browser/LICENSE.txt and UPSTREAM.md.
const fs = require('node:fs/promises');
const path = require('node:path');
const KEEP = 40, MAX_FRAME = 8 * 1024 * 1024;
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
  constructor(home, id) { if (!/^[a-f0-9]{32}$/.test(id)) throw Error('Invalid frame owner'); this.home = home; this.relative = `mods/custom-browser-frames/${id}`; this.files = []; this.n = 0; this.layers = []; }
  async init() { this.dir = await directory(this.home, this.relative); if ((await fs.readdir(this.dir)).length) throw Error('Frame owner already exists'); }
  async put(p) {
    const { deviceWidth: width, deviceHeight: height } = p.metadata ?? {};
    if (![width,height].every(x => Number.isInteger(x) && x > 0 && x <= 8192) || typeof p.data !== 'string' || p.data.length > MAX_FRAME || !/^[A-Za-z0-9+/]+={0,2}$/.test(p.data)) throw Error('Invalid browser frame');
    if (this.closed || this.busy) return null;
    this.busy = true;
    const name = `${++this.n}.svg`, file = path.join(this.dir,name), temp = file + '.tmp';
    let created = false;
    try {
      await directory(this.home, this.relative);
      await fs.writeFile(temp, `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width / 2}" height="${height / 2}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" xlink:href="data:image/jpeg;base64,${p.data}"/></svg>`, { flag: 'wx', mode: 0o600 });
      created = true;
      if (await fs.lstat(file).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e;})) throw Error('Frame filename conflict');
      await fs.rename(temp,file); this.files.push(name);
      const frame = { path: `${this.relative}/${name}`, width, height, at: Date.now() };
      this.layers[2] = frame;
      if (!this.layers[1]) this.layers[1] = frame;
      else if (frame.at - this.layers[1].at >= 1000) { this.layers[0] = this.layers[1]; this.layers[1] = frame; }
      const protectedFiles = new Set(this.layers.filter(Boolean).map(f => path.basename(f.path)));
      const recent = new Set(this.files.slice(-KEEP));
      for (const old of [...this.files]) if (!recent.has(old) && !protectedFiles.has(old)) {
        await fs.unlink(path.join(this.dir,old)); this.files.splice(this.files.indexOf(old),1);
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
    this.files = []; await fs.rmdir(this.dir).catch(e => { if (!['ENOENT','ENOTEMPTY'].includes(e.code)) throw e; });
  }
}
module.exports = { directory, Frames, KEEP, MAX_FRAME };
