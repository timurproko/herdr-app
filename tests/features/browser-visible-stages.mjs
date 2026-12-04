// Offline only: decode fixture barcodes AFTER the native run has fully stopped.
// This never attaches to a browser, captures a desktop or counts render callbacks.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
import {distribution} from '../support/browser-profile.mjs';
const root=path.resolve(process.argv[2]??'');assert.ok(process.argv[2],'Pass a closed native receipt directory');const receipt=JSON.parse(fs.readFileSync(path.join(root,'receipt.json')));
assert.ok(receipt.appStopped&&receipt.serviceStopped&&receipt.browserStopped&&receipt.serversStopped&&receipt.coreStop?.stopped,'Refusing analysis before fixture shutdown');
const output=[];
for(const [index,row]of (receipt.pipeline??[]).entries()){
 const snapshot=row.metrics.stats.sourceSnapshot;if(!snapshot)continue;assert.match(snapshot.directory,/^data\/proof-sources\/\d+$/);
 const source=[];for(const extension of ['jpg','png']){
  const frames=snapshot.frames.filter(f=>f.path.endsWith('.'+extension));if(!frames.length)continue;
  const files=frames.map(f=>{const name=path.basename(f.path);assert.match(name,/^\d+\.(jpg|png)$/);const file=path.join(root,'home',snapshot.directory,name);assert.ok(fs.existsSync(file));return file;});
  const list=path.join(root,`source-marker-${index}-${extension}.txt`);fs.writeFileSync(list,files.map(f=>"file '"+f.replaceAll('\\','/').replaceAll("'","'\\''")+"'").join('\n'));
  const bytes=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-threads','1',...(extension==='jpg'?['-lowres','3']:[]),'-f','concat','-safe','0','-i',list,'-vf','crop=iw*0.45:2:0:ih*0.08,scale=8:1:flags=neighbor,format=rgb24,setpts=N/(30*TB)','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{timeout:60000,maxBuffer:1024*1024,windowsHide:true});
  assert.equal(bytes.length,frames.length*24,'Each immutable fixture image must decode exactly once');
  for(let n=0;n<frames.length;n++){let code=0,valid=true;for(let bit=0;bit<8;bit++){const rgb=[...bytes.subarray(n*24+bit*3,n*24+bit*3+3)];if(rgb.every(v=>v>180))code|=1<<bit;else if(!rgb.every(v=>v<80))valid=false;}source.push({...frames[n],code:valid?code:-1});}
 }
 source.sort((a,b)=>a.fileAt-b.fileAt);const samples=JSON.parse(fs.readFileSync(path.join(root,`pipeline-${row.workload}-${row.quality}-${row.repeat}-pixels.json`))),bounds=[];let previous=null,unmatched=0,ambiguous=0;
 for(const sample of samples){if(sample.invalid||sample.blank||sample.code<0){previous=null;continue;}const changed=previous!==null&&sample.code!==previous;previous=sample.code;if(!changed)continue;
  const at=sample.presentAt??sample.at,candidates=source.filter(f=>f.code===sample.code&&f.fileAt<=at+16&&f.fileAt>=row.sampleStartAt-2000);if(!candidates.length){unmatched++;continue;}if(candidates.length>1)ambiguous++;
  // Wall-clock timestamps are not invented as exact decode/paint timings. Give
  // the full matching-barcode range plus conservative ±16ms clock uncertainty.
  bounds.push({at,code:sample.code,lowerMs:Math.max(0,at-Math.max(...candidates.map(f=>f.fileAt))-16),upperMs:Math.max(0,at-Math.min(...candidates.map(f=>f.fileAt))+16),candidates:candidates.map(f=>f.path)});
 }
 const changing=source.filter(f=>f.fileAt>=row.sampleStartAt&&f.fileAt<=row.sampleEndAt);let unique=0;for(let n=1;n<changing.length;n++)if(changing[n].code>=0&&changing[n].code!==changing[n-1].code)unique++;
 output.push({workload:row.workload,quality:row.quality,repeat:row.repeat,sampler:row.sampler,missedDesktopUpdates:row.missedDesktopUpdates,copiedSources:source.length,validSourceMarkers:source.filter(f=>f.code>=0).length,sourceTailSeconds:changing.length>1?(changing.at(-1).fileAt-changing[0].fileAt)/1000:0,sourceTailUniqueFps:changing.length>1?unique*1000/(changing.at(-1).fileAt-changing[0].fileAt):0,jointFileToVisibleLowerMs:distribution(bounds.map(b=>b.lowerMs)),jointFileToVisibleUpperMs:distribution(bounds.map(b=>b.upperMs)),ambiguous,unmatched,interpretation:'Last40 owned source images only; full matching-barcode bounds, ±16ms clock uncertainty. Joint reload/decode/upload/layout/OS-composition, not separated component timings or physical-photon latency.',source,bounds});
}
fs.writeFileSync(path.join(root,'visible-stage-summary.json'),JSON.stringify(output,null,2));console.log(JSON.stringify(output.map(({source,bounds,...summary})=>summary),null,2));
