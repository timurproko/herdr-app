// Private Chromium CDP pipe. No DevTools listener, arbitrary CDP relay or agent API.
const { EventEmitter } = require('node:events');
const { StringDecoder } = require('node:string_decoder');
const {performance}=require('node:perf_hooks');
class Pipe extends EventEmitter {
  constructor(child, timeout = 10000) {
    super(); this.child = child; this.pending = new Map(); this.seq = 0; this.buffer = ''; this.decoder = new StringDecoder('utf8'); this.timeout = timeout;
    child.stdio[4].on('data', data => {
      this.buffer += this.decoder.write(data);
      if (this.buffer.length > 12 * 1024 * 1024) return this.close();
      let at;
      while ((at = this.buffer.indexOf('\0')) >= 0) {
        const line = this.buffer.slice(0, at); this.buffer = this.buffer.slice(at + 1);
        try {
          const parsedAt=performance.now();
          const msg = JSON.parse(line), call = this.pending.get(msg.id);
          if(msg.method==='Page.screencastFrame'&&msg.params)msg.params.transportParseMs=performance.now()-parsedAt;
          if (call) { clearTimeout(call.timer); this.pending.delete(msg.id); msg.error ? call.reject(Object.assign(Error('Browser operation refused'),{code:'CDP_REFUSED'})) : call.resolve(msg.result); }
          else if (msg.method) this.emit('event', msg);
        } catch { this.close(); }
      }
    });
    child.once('error', () => this.close()); child.once('exit', () => this.close());
    child.stdio[3].on('error', () => this.close()); child.stdio[4].on('error', () => this.close());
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
    if (this.closed) return; this.closed = true;
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(Object.assign(Error('Browser closed'),{code:'BROWSER_CLOSED'})); }
    this.pending.clear(); this.emit('closed');
  }
}
module.exports = { Pipe };
