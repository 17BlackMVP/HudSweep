'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const audit = require('../audit');

// Independent integer-pixel oracle. Seed and case index reproduce a failure.
test('10,000 rectangle pairs agree with pixel occupancy', () => {
  let seed = 1729;
  function random(n) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed % n;
  }
  function rectangle(id) {
    return {id, x:random(28)-6, y:random(30)-6, w:random(15)+1, h:random(17)+1};
  }
  function pixels(r) {
    const positions = new Set();
    for (let x=r.x; x<r.x+r.w; x++)
      for (let y=r.y; y<r.y+r.h; y++) positions.add(x+100*y);
    return positions;
  }
  for (let i=0; i<10000; i++) {
    const a=rectangle('one'), b=rectangle('two'), cells=pixels(b);
    const expected = [...pixels(a)].filter(p=>cells.has(p)).length;
    const scene = {width:20, height:20, items:[a,b]};
    const overlap = audit(scene).find(f=>f.rule==='overlap');
    const actual = overlap ? overlap.detail.match(/\d+/g).map(Number).reduce((x,y)=>x*y) : 0;
    assert.equal(actual,expected,'Seed 1729, pair '+i+' '+JSON.stringify(scene));
  }
});
