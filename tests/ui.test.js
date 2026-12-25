// Exercise the actual event handlers with a minimal DOM. No pixel rendering.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function element() {
  return {
    children:[], append(...nodes){this.children.push(...nodes);},
    replaceChildren(){this.children=[];this.textContent='';},
    setAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},
    getContext(){return new Proxy({}, {get:()=>()=>{}});},
    focus(){this.focused=true;},
    click(){this.onclick?.();}
  };
}
function loadInspector() {
  const html=fs.readFileSync('index.html','utf8');
  const dom = Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],element()]));
  dom.min.value='44';
  dom.tol.value='0';
  let blob;
  const context=vm.createContext({
    document:{getElementById:id=>dom[id],createElement:element},
    Blob,URL:{createObjectURL:b=>{blob=b;return 'test';}},setTimeout:()=>{}
  });
  for(const file of ['audit.js','compare.js','ui.js']) vm.runInContext(fs.readFileSync(file,'utf8'),context);
  return {dom,download:async()=>JSON.parse(await blob.text())};
}
test('demo, selection, export, threshold, error and recovery',async()=>{
  const {dom,download}=loadInspector();
  assert.equal(dom.status.textContent,'3 findings');
  assert.deepEqual(JSON.parse(dom.source.value),require('../demo.json'));
  const btn=dom.results.children[2];
  btn.click();
  assert.equal(btn['aria-pressed'],'true');
  assert.equal(dom.example.hidden,false);
  dom.exportCase.click();
  const example=await download();
  assert.deepEqual(example.items.map(x=>x.id),['Control1','Control2']);
  assert.equal(require('../audit')(example)[0].detail,'19 × 55px');
  btn.click();
  assert.equal(dom.example.hidden,true);
  assert.equal(dom.exportCase.onclick,null);
  dom.save.click();
  assert.equal((await download()).findings.length,3);
  dom.clean.click();
  assert.equal(dom.status.textContent,'0 findings');
  dom.min.value='48';
  dom.min.onchange();
  assert.equal(dom.status.textContent,'1 finding');
  dom.source.value='{';
  dom.run.click();
  assert.equal(dom.save.disabled,true);
  dom.sample.click();
  assert.equal(dom.save.disabled,false);
});
test('standalone inspector loads offline and prevents stale exports',()=>{
  const html = require('../build')();
  assert.ok(html.includes('MIT License'));
  assert.ok(!html.includes('<script src='));
  const dom = Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],element()]));
  dom.min.value='44';
  dom.tol.value='0';
  const context=vm.createContext({document:{getElementById:id=>dom[id],createElement:element}});
  for(const chunk of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(chunk[1],context);
  assert.equal(dom.status.textContent,'3 findings');
  dom.source.value=JSON.stringify(require('../fixed.json'));
  dom.source.oninput();
  assert.equal(dom.save.disabled,true);
  assert.equal(dom.results.children.length,0);
  dom.run.click();
  assert.equal(dom.save.disabled,false);
  assert.equal(dom.status.textContent,'0 findings');
});

test('export allowlist removes metadata and unrelated controls for every rule',()=>{
  const demo=structuredClone(require('../demo.json'));
  demo.notes='do not include';
  demo.items.forEach(a=>{a.label='do not include';});
  const makeExample=require('../audit').exampleScene;
  const audit=require('../audit');
  for(const f of audit(demo)){
    const example=JSON.parse(JSON.stringify(makeExample(demo,f)));
    assert.deepEqual(Object.keys(example).sort(),['height','inset','items','width']);
    assert.equal(example.items.length,f.ids.length);
    assert.ok(!JSON.stringify(example).includes('do not include'));
    assert.ok(example.items.every((a,i)=>a.id==='Control'+(i+1)));
    assert.ok(audit(example).some(x=>x.rule===f.rule && x.detail===f.detail));
  }
});

test('all 105 overlaps are reachable, and filtering leaves the full report intact',async()=>{
  const {dom,download}=loadInspector();
  const items=Array.from({length:15},(_,i)=>({
    id:'Pad'+String(i).padStart(2,'0'),x:20,y:20,w:50,h:50,touch:true
  }));
  dom.source.value=JSON.stringify({width:320,height:240,items});
  dom.run.click();
  assert.equal(dom.prev.disabled,true);
  const names=()=>dom.results.children.map(btn=>btn.children[2]);
  const all=names();
  assert.equal(all.length,50);
  dom.next.click();
  assert.equal(dom.range.textContent,'51–100 of 105');
  all.push(...names());
  dom.next.click();
  assert.equal(dom.next.disabled,true);
  assert.equal(dom.results.children[0].focused,true);
  all.push(...names());
  assert.equal(new Set(all).size,105);
  assert.equal(all.at(-1),'Pad13 + Pad14');
  dom.prev.click();
  dom.results.children[0].click();
  const search=value=>{dom.filter.value=value;dom.filter.oninput();};
  search(' pAD14 ');
  assert.equal(dom.example.hidden,true);
  assert.equal(dom.paging.hidden,true);
  assert.deepEqual(names(),all.filter(pair=>pair.includes('Pad14')));
  search('target');
  assert.match(dom.range.textContent,/No matches/);
  assert.equal(dom.status.textContent,'105 findings');
  assert.equal(dom.results.children.length,0);
  dom.save.click();
  assert.deepEqual((await download()).findings.map(f=>f.ids.join(' + ')),all);
  search('OvErLaP');
  assert.equal(dom.range.textContent,'1–50 of 105 matching');
  dom.clean.click();
  assert.equal(dom.filter.value,'');
  assert.equal(dom.tools.hidden,true);
  assert.equal(dom.results.textContent,'All measured controls passed.');
});

test('one Studio Output line loads without exporting log metadata',async()=>{
  const {dom,download}=loadInspector();
  const scene=structuredClone(require('../demo.json'));
  scene.items[0].id='Health } - Client - {';
  const json=JSON.stringify(scene);
  const time='19:34:10.725  ', source='  -  Client - TestCapture:42';
  for (const line of [time+json+source, time+json, json+source, json+'  -  Client']) {
    dom.source.value='  '+line+'\r\n';
    dom.source.oninput();
    dom.run.click();
    assert.equal(dom.status.textContent,'3 findings');
    assert.deepEqual(JSON.parse(dom.source.value),scene);
    dom.save.click();
    const report=await download();
    assert.deepEqual(report.scene,scene);
    assert.doesNotMatch(JSON.stringify(report),/TestCapture|19:34:10/);
  }
});

test('mixed, truncated and ambiguous Output stays editable with exports disabled',()=>{
  const {dom}=loadInspector();
  const json=JSON.stringify(require('../demo.json'));
  for (const text of ['log '+json, json+'\n'+json, json+' - Client - '+json,
    '19:34:10.725  '+json.slice(0,-1), json+' unexpected', '19:34:10.725  {} - Client']) {
    dom.source.value=text;
    dom.source.oninput();
    dom.run.click();
    assert.equal(dom.source.value,text);
    assert.equal(dom.save.disabled,true);
    assert.equal(dom.results.children.length,0);
    assert.equal(dom.status.textContent,'Invalid capture');
  }
});

test('pasted browser reports recheck the scene using current thresholds',async()=>{
  const {dom,download}=loadInspector();
  dom.pin.click();
  dom.clean.click();
  dom.save.click();
  const saved=await download();
  dom.clear.click();
  dom.min.value='48';
  dom.source.value=JSON.stringify(saved);
  dom.source.oninput();
  dom.run.click();
  assert.equal(dom.status.textContent,'1 finding');
  assert.deepEqual(JSON.parse(dom.source.value),saved.scene);
  dom.save.click();
  const rechecked=await download();
  assert.equal(rechecked.minimum,48);
  assert.equal(rechecked.findings[0].rule,'target');
  assert.equal(rechecked.comparison,undefined);
});

test('UTF-8 BOM pastes load and malformed Studio or file input stays out of errors',async()=>{
  const {dom}=loadInspector();
  dom.source.value='\uFEFF'+JSON.stringify(require('../fixed.json'));
  dom.source.oninput();
  dom.run.click();
  assert.equal(dom.status.textContent,'0 findings');
  const broken='{"id":PRIVATE_MARKER}';
  dom.file.files=[{size:broken.length,text:async()=>broken}];
  await dom.file.onchange();
  assert.match(dom.error.textContent,/File not loaded\. Invalid JSON/);
  assert.doesNotMatch(dom.error.textContent,/PRIVATE/);
  assert.equal(dom.status.textContent,'0 findings');

  dom.source.value='10:11:12.123  '+broken+'  -  Client - LocalScript:5';
  dom.source.oninput();
  dom.run.click();
  assert.match(dom.error.textContent,/Invalid JSON/);
  assert.doesNotMatch(dom.error.textContent,/PRIVATE/);
  assert.equal(dom.save.disabled,true);
});
