// Pure facts only. Never store native elements, render closures or event handlers.
export class RowPresentations {
  constructor(){this.rows=new WeakMap();this.layouts=new Map();}
  get(pr,ghost=false){
    const signature=[pr.key,pr.number,pr.title,pr.meta,pr.login,pr.when,pr.compactWhen,pr.tasks?.done,pr.tasks?.total,pr.tasks?.label,pr.checks?.state,pr.checks?.label,pr.checks?.details,pr.state,pr.createdAt,pr.closedAt,pr.mergedAt];
    let entry=this.rows.get(pr);
    if(!entry||signature.some((value,i)=>value!==entry.signature[i])){
      entry={signature,number:`#${pr.number}`,taskFraction:pr.tasks?`${pr.tasks.done}/${pr.tasks.total}`:'',
        accessibility:`Open pull request #${pr.number} on GitHub`,ids:new Map()};
      entry.tooltip=[pr.tasks?.label,pr.checks?.label].filter(Boolean).join('\n');
      const timestamp=pr.state==='merged'?(pr.mergedAt??pr.closedAt):pr.state==='closed'?pr.closedAt:pr.createdAt;
      const exact=Number.isFinite(Date.parse(timestamp??''))?new Date(timestamp).toISOString():null;
      entry.timeInfo=exact&&pr.when?`${pr.when}\n${exact}`:null;
      entry.checkInfo=pr.checks?.details?.length?`${pr.checks.label}\n${pr.checks.details.join('\n')}`:null;
      this.rows.set(pr,entry);
    }
    const prefix=ghost?'swap-':'',key=prefix+(pr.key??pr.number);
    let ids=entry.ids.get(key);
    if(!ids){ids=new Map();entry.ids.set(key,ids);}
    return {facts:entry,id:(kind,probe=false)=>{
      const key=`${kind}:${probe}`;let id=ids.get(key);
      if(id===undefined){id=`${prefix}pr-${kind}-${pr.key??pr.number}${probe?'-probe':''}`;ids.set(key,id);}return id;
    }};
  }
  // `force` maps an item kind to a held compact choice while its new text is
  // still being measured (see pullLine); those items are not re-decided.
  layout(id,sizes,items,clipOrder,force=new Map()){
    const signature=[sizes.available,clipOrder.join('\0'),[...force].join('\0'),...items.flatMap(item=>[item.kind,item.measureKey,item.compactKey,sizes[`${item.kind}-full`],sizes[`${item.kind}-compact`]])];
    const cached=this.layouts.get(id);if(cached&&signature.every((v,i)=>v===cached.signature[i])&&signature.length===cached.signature.length)return cached.value;
    const widths=items.map(item=>sizes[`${item.kind}-full`]),ready=Number.isFinite(sizes.available)&&widths.every(Number.isFinite),compact=new Set();
    const total=()=>{let shown=0,sum=0;items.forEach((item,i)=>{if(widths[i]>0)shown++;sum+=widths[i];});return sum+Math.max(0,shown-1)*15;};
    if(ready){
      for(const [i,item]of items.entries())if(force.get(item.kind)&&Number.isFinite(sizes[`${item.kind}-compact`])){compact.add(item.kind);widths[i]=sizes[`${item.kind}-compact`];}
      for(const [i,item]of items.entries()){if(total()<=sizes.available+0.01)break;if(!force.has(item.kind)&&item.compact&&Number.isFinite(sizes[`${item.kind}-compact`])){compact.add(item.kind);widths[i]=sizes[`${item.kind}-compact`];}}
      for(const kind of clipOrder){const i=items.findIndex(item=>item.kind===kind);if(i>=0&&total()>sizes.available+0.01)widths[i]=Math.max(0,widths[i]-(total()-sizes.available));}
    }
    const value={widths,ready,compact,visible:items.map((_,i)=>i).filter(i=>!ready||widths[i]>0)};
    this.layouts.set(id,{signature,value});if(this.layouts.size>512)this.layouts.delete(this.layouts.keys().next().value);return value;
  }
}
