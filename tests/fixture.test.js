const test = require('node:test');
const assert = require('node:assert/strict');
const audit = require('../audit');
const compare = require('../compare');

function fixture(corrected) {
  const size = corrected ? 48 : 36;
  return {width:320,height:240,items:[
    {id:'Tap',x:60,y:100,w:size,h:size,touch:true},
    {id:'Jump',x:corrected ? 120 : 88,y:100,w:48,h:48,touch:true}
  ]};
}

test('Studio fixture geometry has a small target and 8 by 36 overlap',()=>{
  const warnings = audit(fixture(false));
  assert.deepEqual(warnings.map(w=>w.rule),['target','overlap']);
  assert.equal(warnings[1].detail,'8 × 36px');
});
test('Studio fixture geometry resolves both findings with no missing buttons',()=>{
  const result = compare(fixture(false),fixture(true));
  assert.equal(result.resolved.length,2);
  assert.deepEqual(result.missingControls,[]);
  assert.deepEqual(audit(fixture(true)),[]);
});
