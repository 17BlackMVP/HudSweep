#!/usr/bin/env node
'use strict';
const audit = require('./audit');
const fs = require('node:fs');

function compare(before, after) {
  function index(scene) {
    const results = audit(scene);
    if (!scene.items.length) throw Error('Cannot compare empty captures');
    return new Map(results.map(f => [
      JSON.stringify([f.rule, [...f.ids].sort()]), f
    ]));
  }
  const past = index(before), current = index(after);
  if (before.width !== after.width || before.height !== after.height ||
      JSON.stringify(before.inset ?? [0,0,0,0]) !== JSON.stringify(after.inset ?? [0,0,0,0]))
    throw Error('Use matching viewports and safe areas');
  const oldIds = new Set(before.items.map(it => it.id));
  const newIds = new Set(after.items.map(it => it.id));
  const diff = {
    introduced: [], resolved: [], changed: [], unchanged: [],
    addedControls: [...newIds].filter(id => !oldIds.has(id)),
    missingControls: [...oldIds].filter(id => !newIds.has(id))
  };
  for (const [key,f] of current) {
    const previous = past.get(key);
    if (!previous) diff.introduced.push(f);
    else if (previous.detail !== f.detail) diff.changed.push({previous,current:f});
    else diff.unchanged.push(f);
  }
  for (const [key,f] of past) if (!current.has(key)) diff.resolved.push(f);
  return diff;
}

module.exports = compare;
if (require.main === module) {
  try {
    const files = process.argv.slice(2);
    if (files.length !== 2) throw Error('Usage: node compare.js before.json after.json');
    const diff = compare(...files.map(file => JSON.parse(fs.readFileSync(file,'utf8'))));
    console.log(JSON.stringify(diff,null,2));
    process.exitCode = diff.introduced.length || diff.changed.length || diff.missingControls.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
