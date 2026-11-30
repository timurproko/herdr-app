import assert from 'node:assert/strict';
import {RepositoryDisclosure,DISCLOSURE_KEY} from '../src/plugins/git/mod/repository-disclosure.js';

// A captured frame may still supply the pre-action storage snapshot after a
// successful event-time write. Immediate Map storage never exercises this path.
const data=new Map(),trace=[];
let snapshot;
const storage={getItem:key=>snapshot?.get(key)??data.get(key)??null,setItem(key,value){trace.push(['save',JSON.parse(value).collapsed]);data.set(key,value);}};
const folds=new RepositoryDisclosure(storage);
folds.toggleAll(); // Save a real expanded snapshot next.
folds.toggleAll();const oldFrame=new Map(data);
folds.toggleAll();const chosen=new Map(data);
assert.equal(folds.collapsed,true);
snapshot=oldFrame;folds.sync();
assert.equal(folds.collapsed,true,'A pre-action frame must not immediately undo Collapse all');
snapshot=chosen;folds.sync();assert.equal(folds.collapsed,true);
folds.toggle('owner/repo');assert.equal(folds.has('owner/repo'),false);
const current=new Map(data);snapshot=oldFrame;folds.sync();
assert.equal(folds.has('owner/repo'),false,'Old snapshots cannot undo individual exceptions either');
snapshot=current;folds.sync();
// A real later save by another view must still be adopted, including returning
// to an earlier collapsed value (ABA). A storage revision distinguishes it.
snapshot=undefined;
const other=new RepositoryDisclosure(storage);other.toggleAll();folds.sync();
assert.equal(folds.collapsed,false,'A genuinely newer cross-view expansion still wins');
other.toggleAll();folds.sync();assert.equal(folds.collapsed,true);
const restarted=new RepositoryDisclosure(storage);assert.equal(restarted.collapsed,true);
assert.equal(restarted.has('owner/repo'),true,'Bulk actions clear individual exceptions');
assert.ok(trace.length>=6);assert.ok(JSON.parse(data.get(DISCLOSURE_KEY)).revision>0);
console.log('PASS old-frame storage cannot reverse bulk or individual disclosure; newer cross-view saves and restart remain authoritative');
