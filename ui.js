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
let report;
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
function inspect() {
  el('results').replaceChildren();
  el('error').textContent='';
  try {
    const scene=JSON.parse(el('source').value);
    const minimum=Number(el('min').value), tolerance=Number(el('tol').value);
    const findings=audit(scene,minimum,tolerance);
    report={scene,minimum,tolerance,findings};
    el('save').disabled=false;
    el('meta').textContent=scene.width+' × '+scene.height+'  /  '+scene.items.length+' CONTROLS';
    el('status').textContent=!scene.items.length?'Empty capture':findings.length+' findings';
    if (scene.items.length && !findings.length) el('results').textContent='All measured controls passed.';
    for (const f of findings.slice(0,100)) {
      const btn=document.createElement('button'), tag=document.createElement('small');
      tag.textContent=f.rule.toUpperCase();
      btn.append(tag,document.createElement('br'),f.ids.join(' + '),document.createElement('br'),f.detail);
      btn.onclick=()=>{
        const active=btn.getAttribute('aria-pressed')==='true';
        for (const other of el('results').children) other.setAttribute('aria-pressed','false');
        btn.setAttribute('aria-pressed',String(!active));
        draw(active?null:f);
      };
      el('results').append(btn);
    }
    if (findings.length>100) el('results').append('Showing first 100. Export for the full list.');
    draw();
  } catch(error) {
    report=null;
    canvas.width=canvas.width;
    el('meta').textContent='';
    el('status').textContent='Invalid capture';
    el('save').disabled=true;
    el('error').textContent=error.message;
    el('panel').open=true;
  }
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
el('min').onchange=el('tol').onchange=el('run').onclick=inspect;
el('save').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download='hudsweep-report.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
loadDemo(false);

// An edited capture must be inspected before its report can be downloaded.
el('source').oninput=()=>{
  el('save').disabled=true;
  el('status').textContent='Inspect edits to update';
  el('results').replaceChildren();
  el('meta').textContent='';
  el('error').textContent='';
  canvas.width=canvas.width;
};
