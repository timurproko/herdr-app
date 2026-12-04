// Bounded elapsed-time throughput; never a configured target or compositor FPS.
class RateWindow {
  constructor(now = Date.now()) { this.reset(now); }
  reset(now = Date.now()) { this.start=null;this.last=null;this.times=[];this.total=0;this.now=now; }
  add(identity, now = Date.now()) {
    now=Math.max(this.now,now);this.now=now;
    if(identity===this.last)return false;this.last=identity;this.total++;
    if(this.start===null)this.start=now;else this.times.push(now);
    this.prune(now);return true;
  }
  prune(now) {this.times=this.times.filter(t=>t>now-2000).slice(-256);}
  value(now = Date.now()) {
    now=Math.max(this.now,now);this.now=now;this.prune(now);
    const elapsed=this.start===null?0:Math.min(2000,now-this.start);
    return elapsed>=250?this.times.length*1000/elapsed:0;
  }
}
const sequenceOf=identity=>{
  const match=/^(.*\/)(\d+)\.(?:jpg|png|svg)$/.exec(identity);
  return match?{owner:match[1],n:Number(match[2])}:null;
};
export class FrameRate extends RateWindow {
  constructor(now = Date.now()) { super(now);this.handed=new RateWindow(now); }
  reset(now = Date.now(), retained = this.handed?.last) {
    super.reset(now);this.handed?.reset(now);this.source=false;
    this.retained=retained;this.sequence=sequenceOf(retained);
  }
  setSource(available) { this.source=available===true; }
  // Called only for the current image in the returned parent-view snapshot.
  // Received files, decode-ready preloads, ACKs and layout callbacks do not count.
  deliver(identity, now = Date.now()) {
    if(!identity||identity===this.retained)return false;
    const next=sequenceOf(identity);
    if(next){
      if(this.sequence?.owner===next.owner&&next.n<=this.sequence.n)return false;
      this.sequence=next;
    }
    return this.handed.add(identity,now);
  }
  deliveryValue(now = Date.now()) { return this.source?this.handed.value(now):null; }
  displayText(now = Date.now()) { const rate=this.deliveryValue(now);return rate===null?'— fps':`${rate.toFixed(1)} fps`; }
  displayLabel() { return this.source?'Frames delivered to the view; on-screen rate may be lower.':'No Browser frame source is available.'; }
}
