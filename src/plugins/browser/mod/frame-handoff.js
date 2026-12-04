// Current plus up to three cheaper preloads share at most three nominal raster
// pixel budgets (192 MiB absolute), and one atomic parent snapshot. Old companions
// without the explicit budget retain the conservative three-image limit.
export class FrameHandoff {
  constructor(){this.serial=0;this.order=0;this.pending=[];this.current=null;}
  obsolete(frame){const m=/^(.*\/)(\d+)\.[a-z]+$/.exec(frame.path);return Boolean(m&&this.owner===m[1]&&Number(m[2])<this.sequence);}
  offer(frame){
    const m=/^(.*\/)(\d+)\.[a-z]+$/.exec(frame.path);
    if(m){const n=Number(m[2]);if(this.owner===m[1]&&n<=this.sequence)return false;this.owner=m[1];this.sequence=n;}
    if([this.current,...this.pending,this.latest].some(f=>f?.path===frame.path))return false;
    const next={...frame,order:++this.order};
    if(!this.canStage(next)){this.latest=next;return false;}
    this.stage(next);return true;
  }
  canStage(frame){const frames=[this.current,...this.pending,frame].filter(Boolean),advanced=frames.every(f=>Number.isSafeInteger(f.retainedPixelBudget)&&f.retainedPixelBudget>0&&f.retainedPixelBudget<=3*4096*4096&&Number.isInteger(f.width)&&Number.isInteger(f.height)&&f.width>0&&f.height>0&&f.width<=4096&&f.height<=4096);return this.pending.length<(advanced?3:2)&&frames.length<=(advanced?4:3)&&(!advanced||frames.reduce((n,f)=>n+f.width*f.height,0)<=Math.max(...frames.map(f=>f.retainedPixelBudget)));}
  stage(frame){const used=new Set([this.current?.slot,...this.pending.map(f=>f.slot)]),slot=[0,1,2,3].find(n=>!used.has(n));this.pending.push({...frame,slot,serial:++this.serial,ready:false});}
  next(){if(this.latest&&this.canStage(this.latest)){const next=this.latest;this.latest=null;this.stage(next);}}
  prepared(path,serial){
    const frame=this.pending.find(f=>f.path===path&&f.serial===serial);if(!frame)return null;
    if(frame.ready||frame.order<=(this.current?.order??-1))return null;
    frame.ready=true;this.advance();return frame;
  }
  advance(){if(this.applying)return null;const frame=this.pending.find(f=>f.ready);if(!frame)return null;this.current=frame;this.pending=this.pending.filter(f=>f.order>frame.order);this.applying=true;this.next();return frame;}
  applied(path,serial){if(!this.applying||this.current?.path!==path||this.current?.serial!==serial)return null;this.applying=false;return this.advance();}
  expire(path,serial){if(!this.latest||this.pending.find(f=>f.path===path&&f.serial===serial)?.ready)return false;return this.discard(path,serial);}
  discard(path,serial){const index=this.pending.findIndex(f=>f.path===path&&f.serial===serial);if(index<0)return false;this.pending.splice(index,1);this.next();return true;}
  cancel(){this.applying=false;this.pending=[];this.latest=null;this.owner=null;this.sequence=0;}
  clear(){this.cancel();this.current=null;}
  layers(){return [...this.pending.map(f=>({...f,preload:true})),this.current].filter(Boolean);}
  keep(path){const owner=path.slice(0,path.lastIndexOf('/')+1);return [...new Set(this.layers().map(f=>f.path).filter(p=>p.startsWith(owner)))].slice(0,4);}
}
