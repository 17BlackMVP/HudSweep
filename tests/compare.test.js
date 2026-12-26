const test = require('node:test');
const assert = require('node:assert/strict');
const compare = require('../compare');
const demo = require('../demo.json');
const fixed = require('../fixed.json');
test('corrected screen resolves all three findings',()=>{
  const diff = compare(demo,fixed);
  assert.equal(diff.resolved.length,3);
  assert.equal(diff.missingControls.length,0);
  assert.equal(compare(fixed,demo).introduced.length,3);
});
test('reordered controls preserve overlap identity',()=>{
  assert.equal(compare(demo,{...demo,items:[...demo.items].reverse()}).unchanged.length,3);
});
test('overlap change is reviewable',()=>{
  const current = structuredClone(demo);
  current.items[6].x++;
  assert.equal(compare(demo,current).changed[0].current.detail,'20 × 55px');
});
test('missing controls listed separately',()=>{
  assert.deepEqual(compare(demo,{...demo,items:demo.items.slice(1)}).missingControls,['Health']);
});
test('unmatched scenes rejected',()=>{
  for (const update of [{height:500},{inset:[0,0,0,0]},{items:[]}])
    assert.throws(()=>compare(demo,{...demo,...update}));
});
test('comparison CLI checks both directions and usage',()=>{
  const run = (...args)=>require('node:child_process').spawnSync(process.execPath,['compare.js',...args]).status;
  assert.equal(run('demo.json','fixed.json'),0);
  assert.equal(run('fixed.json','demo.json'),1);
  assert.equal(run('demo.json'),2);
});
test('both snapshots use the same custom tap size and overlap threshold',()=>{
  const diff = compare(demo,fixed,35,20);
  assert.deepEqual(diff.resolved.map(f=>f.rule),['boundary']);
  assert.equal(diff.unchanged.length,0);
});

test('CLI tools recheck browser reports and reject invalid saved scenes',t=>{
  const fs=require('node:fs'), path=require('node:path');
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'hudsweep-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'report.json');
  const run=(...args)=>require('node:child_process').spawnSync(process.execPath,args,{encoding:'utf8'});
  fs.writeFileSync(file,JSON.stringify({scene:demo,findings:[],minimum:1,tolerance:99}));
  const result=run('cli.js',file);
  assert.equal(result.status,1);
  assert.equal(JSON.parse(result.stdout)[0].findings.length,3);
  const compared=run('compare.js',file,'fixed.json');
  assert.equal(compared.status,0);
  assert.equal(JSON.parse(compared.stdout).resolved.length,3);
  assert.equal(run('compare.js','fixed.json',file).status,1);
  fs.writeFileSync(file,JSON.stringify({scene:{...demo,items:null},findings:[]}));
  assert.equal(run('cli.js',file).status,2);
  assert.equal(run('compare.js',file,'fixed.json').status,2);
});

test('CLI tools accept a leading UTF-8 BOM and keep malformed JSON out of logs',t=>{
  const fs=require('node:fs'), path=require('node:path');
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'hudsweep-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'capture.json');
  const run=script=>require('node:child_process').spawnSync(
    process.execPath,[script,'fixed.json',file],{encoding:'utf8'});
  fs.writeFileSync(file,'\uFEFF'+JSON.stringify(fixed));
  for (const script of ['cli.js','compare.js']) assert.equal(run(script).status,0);

  fs.writeFileSync(file,'{"id":PRIVATE_MARKER}');
  for (const script of ['cli.js','compare.js']) {
    const result=run(script);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Invalid JSON in input 2/);
    assert.doesNotMatch(result.stderr,/PRIVATE/);
  }
});

test('CLI read errors identify the input without disclosing its path',t=>{
  const fs=require('node:fs'), path=require('node:path');
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'hudsweep-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const missing=path.join(dir,'PRIVATE_MARKER.json');
  for (const script of ['cli.js','compare.js']) {
    for (const files of [[missing,'fixed.json'],['fixed.json',missing]]) {
      const result=require('node:child_process').spawnSync(
        process.execPath,[script,...files],{encoding:'utf8'});
      assert.equal(result.status,2);
      assert.equal(result.stdout,'');
      assert.equal(result.stderr.trim(),'Cannot read input '+(files.indexOf(missing)+1)+' (ENOENT)');
    }
  }
});
