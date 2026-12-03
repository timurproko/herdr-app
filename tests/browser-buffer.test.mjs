import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {browserView} from './support/browser-view.mjs';
const require=createRequire(import.meta.url),{Frames,recoverFrames}=require('../src/services/browser/frames.cjs');
const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-buffer-'));
try{
 for(const format of ['jpeg','png','svg']){
  const frames=new Frames(home,(format==='jpeg'?'1':format==='png'?'2':'3').repeat(32),format);await frames.init();assert.ok(frames.relative.startsWith('data/browser/frames/'),'Transient writes never enter watched mods');
  for(let n=0;n<8;n++){const data=Buffer.from('owned-frame-'+n),frame=await frames.put({metadata:{deviceWidth:100,deviceHeight:60},data:data.toString('base64')});assert.ok(frame.layers.length<=3);assert.ok(frame.layers.some(f=>f.path===frame.path));for(const layer of frame.layers)assert.ok(frames.files.includes(path.basename(layer.path)));if(format!=='svg')assert.deepEqual(await fs.readFile(path.join(home,frame.path)),data);}
  await frames.close();
 }
 const dir=path.join(home,'mods/custom-browser-frames','4'.repeat(32));await fs.mkdir(dir,{recursive:true});const bytes=Buffer.from('legacy owned');await fs.writeFile(path.join(dir,'1.svg'),bytes);await fs.writeFile(path.join(dir,'unknown.txt'),'keep');await fs.writeFile(path.join(dir,'owner.json'),JSON.stringify({version:1,pid:2147483647,files:{'1.svg':createHash('sha256').update(bytes).digest('hex')}}));await recoverFrames(home);assert.deepEqual((await fs.readdir(dir)).sort(),['owner.json','unknown.txt'],'Legacy cleanup removes only recorded unchanged bytes');
 const entities=[];const {browser:b,cx}=await browserView({}, {new(){const entity={updates:[],set_props(p){this.updates.push(p);},release(){}};entities.push(entity);return entity;}});b.ws={close:async()=>{}};b.send=async()=>({});
 const a={path:'a.jpg',slot:0},mid={path:'b.jpg',slot:1},top={path:'c.jpg',slot:2};b.present({...top,width:100,height:60,layers:[a,mid,top]},cx);assert.equal(entities.length,3);assert.deepEqual(entities.map(e=>e.updates.length),[1,1,1]);
 b.present({path:'d.jpg',slot:2,width:100,height:60,layers:[a,mid,{path:'d.jpg',slot:2}]},cx);assert.deepEqual(entities.map(e=>e.updates.length),[1,1,2],'Only the new candidate invalidates its retained image entity');await new Promise(r=>setImmediate(r));await b.disconnect();
 console.log('PASS unwatched raster/SVG storage, protected overlapping buffers, retained child updates and conservative legacy recovery');
}finally{await fs.rm(home,{recursive:true,force:true});}
