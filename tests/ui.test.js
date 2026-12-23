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
    click(){this.onclick?.();}
  };
}
test('demo, selection, export, threshold, error and recovery',async()=>{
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
  assert.equal(dom.status.textContent,'3 findings');
  assert.deepEqual(JSON.parse(dom.source.value),require('../demo.json'));
  const btn=dom.results.children[2];
  btn.click();
  assert.equal(btn['aria-pressed'],'true');
  assert.equal(dom.example.hidden,false);
  dom.exportCase.click();
  const example=JSON.parse(await blob.text());
  assert.deepEqual(example.items.map(x=>x.id),['Control1','Control2']);
  assert.equal(require('../audit')(example)[0].detail,'19 × 55px');
  btn.click();
  assert.equal(dom.example.hidden,true);
  assert.equal(dom.exportCase.onclick,null);
  dom.save.click();
  assert.equal(JSON.parse(await blob.text()).findings.length,3);
  dom.clean.click();
  assert.equal(dom.status.textContent,'0 findings');
  dom.min.value='48';
  dom.min.onchange();
  assert.equal(dom.status.textContent,'1 findings');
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
