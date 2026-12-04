// Published distinct-frame throughput, not the configured target or compositor FPS.
export class FrameRate {
  constructor(now = Date.now()) { this.reset(now); }
  reset(now = Date.now()) { this.start=null;this.last=null;this.times=[];this.total=0;this.now=now; }
  add(identity, now = Date.now()) {
    now=Math.max(this.now,now);this.now=now;
    if(identity===this.last)return false;this.last=identity;this.total++;
    if(this.start===null)this.start=now;else this.times.push(now);
    this.prune(now);return true;
  }
  prune(now) {this.times=this.times.filter(t=>t>now-2000).slice(-256);}
  // Private publication diagnostics. Receipt, decoded geometry and layout
  // admission cannot prove compositor presentation or visible-frame identity.
  displayText() { return '— fps'; }
  displayLabel() { return 'Displayed frames per second unavailable: host provides no presentation feedback.'; }
  value(now = Date.now()) {
    now=Math.max(this.now,now);this.now=now;this.prune(now);
    const elapsed=this.start===null?0:Math.min(2000,now-this.start);
    return elapsed>=250?this.times.length*1000/elapsed:0;
  }
}
