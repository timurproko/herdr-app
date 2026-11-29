import assert from 'node:assert/strict';
import {rowHarness,find,nodes,t,rowGeometry} from './support/git-row.mjs';
const h=await rowHarness(),{panel:p}=h;h.setAgent(true);
for(const coordinator of [false,true])for(const state of ['OPEN','CLOSED','MERGED','DRAFT'])for(const ghost of [false,true])for(const zoom of [1,1.3]) {
 const open=['OPEN','DRAFT'].includes(state),pr={...h.facts.pullRow({number:7,title:'Related live agent',state:state==='DRAFT'?'OPEN':state,isDraft:state==='DRAFT',body:'- [x] task'}),...(coordinator?{repo:'owner/repo',key:'owner/repo#7'}:{})};
 const row=h.render(()=>p.renderPullRow(t,pr,ghost)),prefix=ghost?'swap-':'',id=pr.key??pr.number;
 assert.equal(Boolean(find(row,`${prefix}pr-agent-slot-${id}`)),open,`${state}: robot title reservation`);
 assert.equal(Boolean(nodes(row).find(n=>String(n.attrs.id?.[0]).startsWith(`${prefix}pr-agent-`)&&!String(n.attrs.id[0]).includes('slot'))),open);
 assert.equal(rowGeometry(row,400,zoom).get(row).height,74*zoom);
 assert.equal(find(row,`${prefix}pr-title-${id}`).attrs.tooltip[0],pr.title,'Title hover stays intact');
 if(!open)assert.equal(nodes(row).some(n=>String(n.attrs.accessibility_label?.[0]).startsWith('Open related agent')),false);
 else {const button=find(row,`${prefix}pr-agent-${id}`);assert.equal(Boolean(button.attrs.on_click),!ghost);}
}
console.log('PASS completed ordinary/coordinator/pinned-shared/ghost rows omit live-agent robots and slots; open/draft, title hover and 74px geometry retained');
