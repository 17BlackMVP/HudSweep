'use strict';
// Pure geometry. No DOM, file access or network.
function audit(scene, minimum = 44, tolerance = 0) {
  const fail = message => { throw new Error(message); };
  const size = n => Number.isFinite(n) && n > 0 && n <= 100000;
  if (!size(minimum) || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 100000)
    fail('Invalid minimum target or overlap tolerance');
  if (!scene || !size(scene.width) || !size(scene.height) ||
      !Array.isArray(scene.items) || scene.items.length > 200)
    fail('Expected positive width and height and up to 200 items');
  const {width, height, items, inset = [0,0,0,0]} = scene;
  if (!Array.isArray(inset) || inset.length !== 4 ||
      !inset.every(n => Number.isFinite(n) && n >= 0) ||
      inset[0]+inset[2] >= width || inset[1]+inset[3] >= height)
    fail('Invalid safe area [left, top, right, bottom]');
  const [left,top,right,bottom] = inset;
  const ids = new Set(), findings = [];
  for (const a of items) {
    if (!a || typeof a.id !== 'string' || !a.id.trim() || a.id.length > 512 ||
        ids.has(a.id) || !size(a.w) || !size(a.h) ||
        ![a.x,a.y].every(n => Number.isFinite(n) && Math.abs(n)<=100000) ||
        (a.touch !== undefined && typeof a.touch !== 'boolean'))
      fail('Check item IDs (unique), coordinates, dimensions and touch flags');
    ids.add(a.id);
    const out = [left-a.x,top-a.y,a.x+a.w-width+right,a.y+a.h-height+bottom];
    if (out.some(n => n>0)) findings.push({rule:'boundary',ids:[a.id],
      detail:out.map((n,i)=> n>0 ? ['left','top','right','bottom'][i]+' '+n+'px':'').filter(Boolean).join(', ')});
    if (a.touch && Math.min(a.w,a.h)<minimum)
      findings.push({rule:'target',ids:[a.id],detail:a.w+' × '+a.h+'px, minimum '+minimum});
  }
  items.forEach((a,i) => {
    for (const b of items.slice(i+1)) {
      const w = Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
      const h = Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
      if (Math.min(w,h)>tolerance) findings.push({rule:'overlap',ids:[a.id,b.id],detail:w+' × '+h+'px'});
    }
  });
  return findings;
}
// Native JSON errors can quote private control names in CI logs or screenshots.
function parseCaptureJSON(text, inputNumber) {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    const where = inputNumber ? ' in input ' + inputNumber : '';
    throw Error('Invalid JSON' + where + '. Check for missing quotes, trailing commas or a truncated capture.');
  }
}

// Use only the geometry from browser reports. Recompute findings on every import.
// A raw capture may contain extra fields, so its top-level items take precedence.
function captureScene(data) {
  return data?.scene && !Object.hasOwn(data,'items') && Array.isArray(data.findings)
    ? data.scene : data;
}

// Construct a new scene from allowed fields only. Never copy extra metadata,
// report details, the baseline or the original control names into examples.
function exampleScene(scene, finding) {
  const {width,height,inset} = scene;
  const items=scene.items.filter(a=>finding.ids.includes(a.id)).map(
    ({x,y,w,h,touch},i)=>({id:'Control'+(i+1),x,y,w,h,touch})
  );
  return {width,height,inset,items};
}

if (typeof module !== 'undefined') {
  module.exports = audit;
  module.exports.parseCaptureJSON = parseCaptureJSON;
  module.exports.captureScene = captureScene;
  module.exports.exampleScene = exampleScene;
}
