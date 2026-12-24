const test = require('node:test');
const assert = require('node:assert/strict');
const audit = require('../audit');
const demo = require('../demo.json');
const a = {id:'A',x:0,y:0,w:44,h:44,touch:true};
const scene = (...items)=>({width:100,height:100,items});
test('demo rules',()=>assert.deepEqual(audit(demo).map(x=>x.rule),['boundary','target','overlap']));
test('edge contact',()=>assert.deepEqual(audit(scene(a,{...a,id:'B',x:44})),[]));
test('containment',()=>assert.equal(audit(scene(a,{...a,id:'B',w:18,h:18,touch:false}))[0].detail,'18 × 18px'));
test('tolerance',()=>assert.deepEqual(audit(scene(a,{...a,id:'B',x:43}),44,1),[]));
test('custom minimum',()=>assert.equal(audit(scene(a),45)[0].rule,'target'));
test('insets',()=>assert.equal(audit({...scene(a),inset:[1,3,0,0]})[0].detail,'left 1px, top 3px'));
test('offscreen',()=>assert.equal(audit(scene({...a,x:60,y:60}))[0].detail,'right 4px, bottom 4px'));
test('no mutation',()=>assert.deepEqual(audit(Object.freeze(scene(Object.freeze(a)))),[]));
test('duplicate ids',()=>assert.throws(()=>audit(scene(a,a))));
test('bad geometry',()=>assert.throws(()=>audit(scene({...a,w:-1}))));
test('invalid safe area',()=>assert.throws(()=>audit({...scene(a),inset:[50,0,50,0]})));
test('reject oversized input',()=>assert.throws(()=>audit(scene(...Array(201).fill(a)))));
test('CLI status',()=>{
  const run = (...args)=>require('node:child_process').spawnSync(process.execPath,['cli.js',...args]).status;
  assert.equal(run('demo.json'),1);
  assert.equal(run('tests/pass.json'),0);
  assert.equal(run('missing.json'),2);
});
test('raw captures with extra metadata keep their own controls',()=>{
  const raw = {...demo,scene:require('../fixed.json'),findings:[]};
  assert.equal(audit.captureScene(raw),raw);
  assert.equal(audit(audit.captureScene(raw)).length,3);
});
