// Private Chromium CDP pipe. No DevTools listener, arbitrary CDP relay or agent API.
const { EventEmitter } = require('node:events');
const { StringDecoder } = require('node:string_decoder');
const {performance}=require('node:perf_hooks');
const {FRAME_DIAGNOSTICS=false}=require('./config.cjs');
const MAX_MESSAGE=12*1024*1024;
class Pipe extends EventEmitter {
  constructor(child, timeout = 10000) {
    super(); this.child = child; this.pending = new Map(); this.seq = 0; this.parts=[];this.block='';this.blockParts=0;this.length=0;this.decoder = new StringDecoder('utf8'); this.timeout = timeout;
    child.stdio[4].on('data', data => {
      if(this.closed)return;
      const text=this.decoder.write(data);let start=0,at;
      // Scan each chunk once, joining only a complete message. Repeatedly flattening
      // and scanning a growing multi-MB base64 JSON string made this quadratic.
      while((at=text.indexOf('\0',start))>=0){
        if(!this.append(text.slice(start,at)))return;
        const line=this.parts.length?[...this.parts,this.block].join(''):this.block;this.parts=[];this.block='';this.blockParts=0;this.length=0;
        if(!this.message(line))return;
        start=at+1;
      }
      if(start<text.length)this.append(text.slice(start));
    });
    child.once('error', () => this.close()); child.once('exit', () => this.close());
    child.stdio[3].on('error', () => this.close()); child.stdio[4].on('error', () => this.close());
  }
  append(part){
    if(!this.length&&FRAME_DIAGNOSTICS)this.messageStarted=performance.now();
    this.length+=part.length;
    if(this.length>MAX_MESSAGE){this.close();return false;}
    this.block+=part;this.blockParts++;
    if(this.block.length>=65536){
      // Flatten at most one bounded block, also bounding tiny-fragment rope nodes.
      this.parts.push(this.blockParts>1?Buffer.from(this.block,'utf8').toString('utf8'):this.block);
      this.block='';this.blockParts=0;
    }
    return true;
  }
  message(line){
    try {
      const parsedAt=performance.now();
      const msg = JSON.parse(line), call = this.pending.get(msg.id);
      if(msg.method==='Page.screencastFrame'&&msg.params){
        msg.params.transportParseMs=performance.now()-parsedAt;
        if(FRAME_DIAGNOSTICS){
          msg.params.pipeReadMs=Math.max(0,parsedAt-this.messageStarted);
          const age=Date.now()-msg.params.metadata?.timestamp*1000;
          if(Number.isFinite(age)&&Math.abs(age)<60000){
            // Wall-clock residual includes browser/transport work and clock skew.
            msg.params.captureClockResidualMs=age;
            if(age>=0)msg.params.captureToArrivalMs=age;
          }
        }
      }
      if (call) { clearTimeout(call.timer); this.pending.delete(msg.id); msg.error ? call.reject(Object.assign(Error('Browser operation refused'),{code:'CDP_REFUSED'})) : call.resolve(msg.result); }
      else if (msg.method) this.emit('event', msg);
      return !this.closed;
    } catch { this.close();return false; }
  }
  send(method, params = {}, sessionId, {timeout = this.timeout} = {}) {
    // Trusted internal callers may extend a single operation, never the default
    // frame/control budget. Keep every pending slot finite and bounded.
    if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 60000) return Promise.reject(Error('Invalid Browser timeout'));
    if (this.closed || this.pending.size >= 64) return Promise.reject(Object.assign(Error('Browser is unavailable'),{code:'BROWSER_CLOSED'}));
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(Object.assign(Error('Browser request timed out'),{code:'BROWSER_TIMEOUT'})); }, timeout);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0', error => {
        if (error) this.close();
      });
    });
  }
  close() {
    if (this.closed) return; this.closed = true;this.parts=[];this.block='';this.blockParts=0;this.length=0;
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(Object.assign(Error('Browser closed'),{code:'BROWSER_CLOSED'})); }
    this.pending.clear(); this.emit('closed');
  }
}
module.exports = { Pipe };
