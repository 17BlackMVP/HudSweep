'use strict';
const fs = require('node:fs');
const {captureScene,parseCaptureJSON} = require('./audit');

module.exports = function readCapture(file, inputNumber) {
  let text;
  try {
    text = fs.readFileSync(file,'utf8');
  } catch (error) {
    // Native errors can expose private project and user names in CI logs.
    throw Error('Cannot read input '+inputNumber+' ('+(error.code || 'read error')+')');
  }
  return captureScene(parseCaptureJSON(text,inputNumber));
};
