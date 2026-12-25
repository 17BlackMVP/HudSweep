const demo = {
  "width": 740, "height": 360, "inset": [24, 12, 24, 12],
  "items": [
    {"id":"Health","x":12,"y":22,"w":180,"h":22},
    {"id":"Stamina","x":34,"y":50,"w":158,"h":14},
    {"id":"Bag","x":665,"y":24,"w":36,"h":36,"touch":true},
    {"id":"Move","x":48,"y":219,"w":102,"h":102,"touch":true},
    {"id":"Heal","x":294,"y":274,"w":54,"h":54,"touch":true},
    {"id":"Shield","x":358,"y":274,"w":54,"h":54,"touch":true},
    {"id":"Dodge","x":556,"y":251,"w":82,"h":72,"touch":true},
    {"id":"Attack","x":619,"y":220,"w":86,"h":86,"touch":true}
  ]
}
const el = id => document.getElementById(id);
const canvas = el('map'), ctx = canvas.getContext('2d');
let report, baseline, revision=0;
function showChanges() {
  el('clear').hidden=!baseline;
  el('pin').disabled=!report?.scene.items.length;
  el('pin').textContent=baseline?'Replace baseline':'Pin baseline';
  el('hint').textContent=baseline
    ? 'Pinned '+baseline.width+' × '+baseline.height+' • '+baseline.items.length+' controls. Both layouts use the current thresholds.'
    : 'Pin this layout, then load another to see what changed.';
  const output=el('changes');
  output.textContent='';
  if (!baseline || !report) return;
  try {
    const diff=compare(baseline,report.scene,report.minimum,report.tolerance);
    report.comparison=diff;
    const lines=[diff.introduced.length+' new · '+diff.resolved.length+' resolved · '+diff.changed.length+' changed · '+diff.unchanged.length+' unchanged'];
    for(const [label,ids] of [['Missing controls',diff.missingControls],['Added controls',diff.addedControls]]) {
      if(ids.length) lines.push(label+' — '+ids.join(', '));
    }
    if(diff.missingControls.length) lines.push('A missing control can make a warning disappear. Check removed controls before accepting fixes.');
    for(const [label,group] of [['New',diff.introduced],['Resolved',diff.resolved],['Changed',diff.changed]]) {
      for(const entry of group.slice(0,3)) {
        const f=entry.current || entry;
        lines.push(label+' · '+f.rule+' · '+f.ids.join(' + ')+' · '+(entry.previous?entry.previous.detail+' → ':'')+f.detail);
      }
      if(group.length>3) lines.push('Export the report for all '+group.length+' '+label.toLowerCase()+' findings.');
    }
    output.textContent=lines.join('\n');
  } catch(error) {
    output.textContent='Cannot compare. '+error.message+'. The current layout can still be inspected.';
  }
}
function draw(selected) {
  const {scene,findings} = report;
  const {width,height,items,inset=[0,0,0,0]} = scene;
  const [l,t,r,b] = inset;
  const scale = Math.min(1320/width,680/height);
  ctx.resetTransform();
  ctx.clearRect(0,0,1400,760);
  ctx.translate((1400-width*scale)/2,(760-height*scale)/2);
  ctx.scale(scale,scale);
  ctx.fillStyle='#263343';
  ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#131f2b';
  ctx.fillRect(l,t,width-l-r,height-t-b);
  ctx.lineWidth=2/scale;
  ctx.strokeStyle='#93a8bc';
  ctx.setLineDash([9/scale,7/scale]);
  ctx.strokeRect(l,t,width-l-r,height-t-b);
  ctx.setLineDash([]);
  const bad = new Set(findings.flatMap(f=>f.ids));
  for (const a of items) {
    ctx.save();
    const colour = bad.has(a.id)?'#ffae83':'#64e5be';
    if (selected && !selected.ids.includes(a.id)) ctx.globalAlpha=.26;
    ctx.fillStyle=colour+'33';
    ctx.strokeStyle=colour;
    ctx.fillRect(a.x,a.y,a.w,a.h);
    ctx.strokeRect(a.x,a.y,a.w,a.h);
    ctx.fillStyle='#ffffff';
    ctx.font='bold '+Math.min(25/scale,a.h*.72)+'px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(a.id,a.x+a.w/2,a.y+a.h/2,a.w*.9);
    ctx.restore();
  }
}
function resetExample() {
  el('example').hidden=true;
  el('exportCase').onclick=null;
}

const pageSize=50;
let currentPage=0;

function clearResults() {
  resetExample();
  el('results').replaceChildren();
  el('tools').hidden=true;
  el('paging').hidden=true;
  el('range').textContent='';
  el('filter').value='';
}

function renderPage(page) {
  if (!report) return;
  const {scene,findings}=report;
  const query=el('filter').value.trim().toLowerCase();
  const matches=query ? findings.filter(f=>f.rule.includes(query) ||
    f.ids.some(id=>id.toLowerCase().includes(query))) : findings;
  const last=Math.max(0,Math.ceil(matches.length/pageSize)-1);
  currentPage=Math.max(0,Math.min(last,page));
  const start=currentPage*pageSize;
  const end=Math.min(start+pageSize,matches.length);
  resetExample();
  el('tools').hidden=!findings.length;
  el('range').textContent=matches.length
    ? (start+1)+'–'+end+' of '+matches.length+(query?' matching':'')
    : findings.length ? 'No matches. Clear the search to see all findings.' : '';
  el('paging').hidden=last===0;
  el('prev').disabled=currentPage===0;
  el('next').disabled=currentPage===last;
  el('results').replaceChildren();
  el('results').scrollTop=0;
  if (!findings.length && scene.items.length) {
    el('results').textContent='All measured controls passed.';
  }
  for (const f of matches.slice(start,end)) {
    const btn=document.createElement('button'), tag=document.createElement('small');
    tag.textContent=f.rule.toUpperCase();
    btn.append(tag,document.createElement('br'),f.ids.join(' + '),document.createElement('br'),f.detail);
    btn.setAttribute('aria-pressed','false');
    btn.onclick=()=>{
      const active=btn.getAttribute('aria-pressed')==='true';
      for (const other of el('results').children) other.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-pressed',String(!active));
      resetExample();
      if(!active) {
        el('example').hidden=false;
        el('exportCase').onclick=()=>downloadJSON(exampleScene(scene,f),'hudsweep-example.json');
      }
      draw(active?null:f);
    };
    el('results').append(btn);
  }
  draw();
}

function changePage(delta) {
  renderPage(currentPage+delta);
  el('results').children[0]?.focus();
}

el('filter').oninput=()=>renderPage(0);
el('prev').onclick=()=>changePage(-1);
el('next').onclick=()=>changePage(1);

// A copied Studio line may include a timestamp and a client/source label.
// Never pick a capture out of a multi-line log or discard arbitrary trailing text.
function readCapture(text) {
  try {
    return {scene:parseCaptureJSON(text),fromOutput:false};
  } catch {
    const line=text.trim();
    const start=line.indexOf('{'), end=line.lastIndexOf('}');
    const time=line.slice(0,start).trim(), source=line.slice(end+1).trim();
    if (start>=0 && end>start && !/[\r\n]/.test(line) && (time || source) &&
        (!time || /^\d{2}:\d{2}:\d{2}(?:\.\d{3})?$/.test(time)) &&
        (!source || /^-\s*Client(?:\s*-\s*[^{}]+:\d+)?$/.test(source))) {
      const scene=parseCaptureJSON(line.slice(start,end+1));
      return {scene,fromOutput:true};
    }
    throw Error('Paste one complete capture as JSON or a single Studio Output line.');
  }
}

function inspect() {
  clearResults();
  revision++;
  el('error').textContent='';
  try {
    const {scene:data,fromOutput}=readCapture(el('source').value);
    const scene=captureScene(data);
    const minimum=Number(el('min').value), tolerance=Number(el('tol').value);
    const findings=audit(scene,minimum,tolerance);
    if (fromOutput || scene!==data) el('source').value=JSON.stringify(scene,null,2);
    report={scene,minimum,tolerance,findings};
    el('save').disabled=false;
    el('meta').textContent=scene.width+' × '+scene.height+'  /  '+scene.items.length+' CONTROLS';
    el('status').textContent=!scene.items.length?'Empty capture':findings.length+(findings.length===1?' finding':' findings');
    renderPage(0);
  } catch(error) {
    report=null;
    clearResults();
    canvas.width=canvas.width;
    el('meta').textContent='';
    el('status').textContent='Invalid capture';
    el('save').disabled=true;
    el('error').textContent=error.message;
    el('panel').open=true;
  }
  showChanges();
}
function loadDemo(fixed) {
  const data=JSON.parse(JSON.stringify(demo));
  if(fixed) {
    data.items[0].x=30;
    Object.assign(data.items[2],{w:46,h:46});
    data.items[6].x=524;
  }
  el('source').value=JSON.stringify(data,null,2);
  inspect();
}
el('sample').onclick=()=>loadDemo(false);
el('clean').onclick=()=>loadDemo(true);
document.onkeydown=event=>{
  if(event.key!=='Escape' || event.defaultPrevented || event.target.tagName==='INPUT' || event.target.tagName==='TEXTAREA') return;
  const selected=Array.from(el('results').children).find(btn=>btn.getAttribute('aria-pressed')==='true');
  if(selected) {
    const returnFocus=event.target===el('exportCase');
    selected.click();
    if(returnFocus) selected.focus();
  }
};
el('min').onchange=el('tol').onchange=el('run').onclick=inspect;
el('save').onclick=()=>downloadJSON(report,'hudsweep-report.json');
function downloadJSON(data,filename) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
el('pin').onclick=()=>{
  if(!report?.scene.items.length) return;
  baseline=report.scene;
  showChanges();
};
el('clear').onclick=()=>{
  baseline=null;
  if(report) delete report.comparison;
  showChanges();
};
el('open').onclick=()=>el('file').click();
el('file').onchange=async()=>{
  const file=el('file').files[0];
  if(!file) return;
  el('file').value='';
  const ticket=++revision;
  try {
    if(file.size>2*1024*1024) throw Error('Choose a JSON file smaller than 2 MiB.');
    const data=parseCaptureJSON(await file.text());
    if(ticket!==revision) return;
    const scene=captureScene(data);
    audit(scene);
    el('source').value=JSON.stringify(scene,null,2);
    inspect();
  } catch(error) {
    if(ticket===revision) el('error').textContent='File not loaded. '+error.message;
  }
};
loadDemo(false);

// An edited capture must be inspected before its report can be downloaded.
el('source').oninput=()=>{
  clearResults();
  revision++;
  report=null;
  showChanges();
  el('save').disabled=true;
  el('status').textContent='Inspect edits to update';
  el('meta').textContent='';
  el('error').textContent='';
  canvas.width=canvas.width;
};
