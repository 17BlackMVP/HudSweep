#!/usr/bin/env node
'use strict';
const readCapture = require('./read-capture');
const audit = require('./audit');
try {
  const paths = process.argv.slice(2);
  if (!paths.length) throw Error('Usage: node cli.js capture.json [more.json ...]');
  const reports = paths.map((file,index) => {
    const scene = readCapture(file,index+1);
    return {file, controls:scene.items?.length, findings:audit(scene)};
  });
  console.log(JSON.stringify(reports,null,2));
  process.exitCode = reports.some(r=>r.findings.length || !r.controls) ? 1 : 0;
} catch (err) {
  console.error(err.message);
  process.exitCode = 2;
}
