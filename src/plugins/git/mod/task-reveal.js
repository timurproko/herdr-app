// Pure revealed-prefix and anchor facts. No viewport virtualization/spacers.
// Native cold 200-row builds exceed the safe budget; cap each mounted batch.
export const MAX_MOUNTED_ROWS=60;
export const MAX_MOUNTED_ITEMS=100;
export class TaskReveal {
  constructor(){this.start=0;this.limit=10;this.chunk=0;this.maxRows=MAX_MOUNTED_ROWS;this.items=[];this.starts=[0];this.offset=0;this.viewport=0;this.generation=0;this.selectionGeneration=0;this.noticeHeights=new Map();this.headerHeight=28;this.gap=2;}
  get stop(){const c=this.stopCache;if(c&&c.items===this.items&&c.start===this.start&&c.maxRows===this.maxRows)return c.end;let rows=0,end=this.items.length;const extra=this.leading?1:0;for(let i=this.start;i<this.items.length;i++){if((this.maxRows!==Infinity&&i-this.start>=MAX_MOUNTED_ITEMS-extra)||(this.items[i].row&&++rows>this.maxRows)){end=this.items[i-1]?.header?i-1:i;break;}}this.stopCache={items:this.items,start:this.start,maxRows:this.maxRows,end};return end;}
  get end(){
    const end=Math.min(this.limit,this.stop,this.items.length),last=this.items[end-1];
    // An unfolded section is revealed atomically with its first content item.
    // Hold a boundary header for the next batch; intentional folds stay usable.
    return end>this.start&&last?.header&&!last.folded?end-1:end;
  }
  get length(){return Math.max(0,this.end-this.start);}
  get leading(){return !this.noticesOnly&&this.items[this.start]&&!this.items[this.start].header&&!this.items[this.start].headerless?this.headerHeight+this.gap:0;}
  position(i){return (this.starts[i]??0)-(this.starts[this.start]??0)+this.leading;}
  get height(){return this.position(this.end);}
  get contentHeight(){return this.height+8+(this.canTurn?28:0);}
  get max(){return Math.max(0,this.contentHeight-this.viewport);}
  get atCap(){return this.end>=this.stop&&(this.stop<this.items.length||this.pendingNew>0);}
  get more(){return this.end<this.items.length||this.pendingNew>0;}
  get canTurn(){return this.atCap||(this.start>0&&!this.more);}
  index(y){let lo=this.start,hi=this.end;while(lo<hi){const mid=(lo+hi)>>>1;if(this.position(mid+1)<=y)lo=mid+1;else hi=mid;}return lo;}
  project(sections,folded,headerHeight,gap,geometryKey,noticesOnly=false){
    const foldKey=[...folded].sort().join('\0');
    const inputs=[foldKey,headerHeight,gap,geometryKey,noticesOnly,this.chunk,this.start,this.limit,this.maxRows];
    const previous=this.projected;
    const noticeHeight=section=>section.error?this.noticeHeights.get(`${geometryKey}\0${section.repo}\0${section.error}`)??28:0;
    if(previous && inputs.every((value,i)=>value===previous.inputs[i]) && sections.length===previous.sections.length
      && sections.every((section,i)=>{
        const prior=previous.sections[i];
        return section.repo===prior.repo && section.more===prior.more && section.foldedOnly===prior.foldedOnly
          && section.error===prior.error && noticeHeight(section)===prior.height && section.rows.length===prior.rows.length
          && section.rows.every((row,index)=>row===prior.rows[index] && row.key===prior.keys[index]);
      }))return;
    // Retain pure row and geometry facts only. Native children and handlers
    // must still belong to the current render even if these slots are reused.
    this.projected={inputs,sections:sections.map(section=>({repo:section.repo,more:section.more,foldedOnly:section.foldedOnly,
      error:section.error,rows:section.rows.slice(),keys:section.rows.map(row=>row.key),height:noticeHeight(section)}))};
    let items=[];this.headerHeight=headerHeight;this.gap=gap;this.noticesOnly=noticesOnly;
    for(const section of sections){
      // All may know a positive tab total before its folded first page is read.
      // That is a real folded header, not a synthetic row or list read demand.
      const foldedOnly=section.foldedOnly&&folded.has(section.repo);
      if(!section.rows.length&&!section.error&&!foldedOnly)continue;
      // A notice is not evidence of PRs. Zero-row failures never acquire a
      // header or fold suppression, including in a continued mounted batch.
      const headerless=noticesOnly||!section.rows.length&&!foldedOnly;
      const group=headerless?[]:[{key:`header:${section.repo}`,repo:section.repo,header:true,folded:folded.has(section.repo),height:headerHeight}];
      if(headerless||!folded.has(section.repo)){
        for(const row of (noticesOnly?[]:section.rows))group.push({key:row.key,repo:section.repo,row,height:74});
        if(section.more&&!noticesOnly)group.push({key:`more:${section.repo}`,repo:section.repo,more:true,height:28});
        if(section.error){const measureKey=`${geometryKey}\0${section.repo}\0${section.error}`;group.push({key:`notice:${section.repo}`,repo:section.repo,error:section.error,measureKey,height:this.noticeHeights.get(measureKey)??28});}
      }
      group.forEach((item,i)=>{item.headerless=headerless;item.gap=i<group.length-1?gap:0;items.push(item);});
    }
    const rawKeys=new Map(items.map((item,i)=>[item.key,i])),prior=this.items.slice(this.start,this.end);
    const switched=this.projectionChunk!=null&&this.projectionChunk!==this.chunk;
    const tail=switched?null:prior.slice().reverse().find(item=>rawKeys.has(item.key))?.key;
    const startKey=this.start?prior.find(item=>rawKeys.has(item.key))?.key:null;
    this.pendingNew=0;
    if(this.projectionChunk===this.chunk&&this.foldKey===foldKey&&tail){
      const from=startKey?rawKeys.get(startKey):0,to=rawKeys.get(tail),span=items.slice(from,to+1);
      let overflow=Math.max(0,span.filter(item=>item.row).length-this.maxRows);
      let excessItems=this.maxRows===Infinity?0:Math.max(0,span.length+(span[0]&&!span[0].header&&!span[0].headerless?1:0)-MAX_MOUNTED_ITEMS);
      if(overflow||excessItems){
        const known=new Set(prior.map(item=>item.key)),deferred=new Set();
        for(const item of span)if(!known.has(item.key)&&((item.row&&(overflow>0||excessItems>0))||((item.error||item.folded)&&excessItems>0))){
          deferred.add(item.key);if(item.row)overflow--;excessItems--;
        }
        this.pendingNew=deferred.size;items=items.filter(item=>!deferred.has(item.key));
        // Deferring a new repository's only row must also defer its header.
        items=items.filter((item,i)=>!item.header||item.folded||(!items[i+1]?.header&&items[i+1]?.repo===item.repo));
        items.forEach((item,i)=>{item.gap=items[i+1]?.repo===item.repo?gap:0;});
      }
    }
    // A full batch never evicts an already revealed PR to insert a new one.
    // Deferred arrivals enter on a freed slot or the next explicit batch cycle.
    this.projectionChunk=this.chunk;this.foldKey=foldKey;
    const changed=items.length!==this.items.length||items.some((item,i)=>{const old=this.items[i];return item.key!==old?.key||item.height!==old.height||item.gap!==old.gap||item.error!==old.error||item.folded!==old.folded||item.headerless!==old.headerless;});
    const anchorIndex=this.index(Math.max(0,this.offset-4)),anchor=this.items[anchorIndex],inset=this.offset-this.position(anchorIndex);
    this.items=items;if(!changed)return;
    if(this.start){const at=items.findIndex(item=>item.key===startKey);this.start=at>=0?at:0;}
    if(switched)this.limit=this.start+10-(this.leading?1:0);
    const last=items.findIndex(item=>item.key===tail);if(last>=this.start)this.limit=Math.max(this.limit,last+1);
    this.starts=[0];for(const item of items)this.starts.push(this.starts.at(-1)+item.height+item.gap);
    if(anchor&&!switched){const at=items.findIndex(item=>item.key===anchor.key);if(at>=this.start){this.limit=Math.max(this.limit,at+1);const target=Math.max(0,Math.min(this.max,this.position(at)+inset));if(target!==this.offset){this.correction={from:this.offset,to:target};this.offset=target;}}}
    this.offset=Math.min(this.offset,this.max);this.generation++;
  }
  range(){
    const items=this.items.slice(this.start,this.end);
    if(!this.noticesOnly&&items[0]&&!items[0].header&&!items[0].headerless)items.unshift({key:`header:${items[0].repo}`,repo:items[0].repo,header:true,height:this.headerHeight,gap:this.gap});
    const revealedRows=items.filter(item=>item.row).map(item=>item.row),selection=revealedRows.map(row=>row.key).join('\0');
    // Layout/height changes invalidate layout checks, not held safety reads.
    // Only changed PR identities advance this selection generation; explicit
    // fold/tab/home transitions also have a controller-owned epoch.
    if(this.selection!==selection){this.selection=selection;this.selectionGeneration++;this.generation++;}
    return {items,revealedRows};
  }
  revealMore(){if(this.atCap)return false;const before=this.end;this.limit=Math.min(this.items.length,this.limit+10);if(this.end!==before){this.generation++;return true;}return false;}
  nextChunk(){this.start=this.end<this.items.length?this.end:0;this.limit=this.start+10-(this.leading?1:0);this.chunk++;this.pendingNew=0;this.offset=0;this.correction=null;this.generation++;this.selection=null;}
  observe(offset,viewport,preserveAnchor=false){this.viewport=Math.max(0,viewport);this.offset=Math.max(0,Math.min(this.max,preserveAnchor&&this.correction?this.offset:offset));if(!preserveAnchor)this.correction=null;}
  move(offset,viewport,preserveAnchor=false){this.observe(offset,viewport,preserveAnchor);return this.max-this.offset<=120?this.revealMore():false;}
}
