global.window={devicePixelRatio:1};
require('./src/engine.js'); require('./src/sym.js'); require('./src/ui.js'); require('./src/viz.js'); require('./src/calcs.js'); require('./src/content.js'); require('./src/extra.js'); require('./src/calcs_sym.js'); require('./src/calcs_angvel.js'); require('./src/calcs_traj.js'); require('./src/calcs_calculus.js'); require('./src/calcs_ikf.js'); require('./src/calcs_atan2.js');
const only=process.argv[2];
for (const c of CALCS) for (const p of (c.presets.length?c.presets:[{id:'default',vals:{}}])) {
  if (only && !(c.id+'/'+p.id).includes(only)) continue;
  const vals={}; c.inputs.forEach(i=>vals[i.id]=i.def); Object.assign(vals,p.vals);
  const v={raw:id=>vals[id]==null?'':String(vals[id]), n:(id,d)=>{const s=(vals[id]==null?'':String(vals[id])).trim(); if(!s){ if(d!=null) return d; throw new Error('missing '+id);} return RB.num(s);}};
  const o=new UI.Out();
  try { c.run(v,o); } catch(e){ console.log('!!',c.id,p.id,e.stack.split('\n').slice(0,3).join(' | ')); continue; }
  const txt=o.html().replace(/<\/td><td>/g,' ').replace(/<\/tr>/g,'\n').replace(/<sub>|<\/sub>|<sup>|<\/sup>/g,'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n');
  console.log('=== '+c.id+'/'+p.id+'  EXPECT: '+(p.expect||'-')); console.log(txt.slice(0, +(process.argv[3]||900)));
}
