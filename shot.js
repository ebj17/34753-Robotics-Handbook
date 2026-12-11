const { chromium } = require('/opt/node22/lib/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args:['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  const errs=[]; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  const url='file://'+require('path').resolve(__dirname,'index.html')+'';
  const shots=process.argv.slice(2);
  for (const h of shots) { await p.goto(url+'#'+h.split('@')[0]); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/'+h.replace(/[\/@]/g,'_')+'.png', fullPage: h.includes('@full') }); }
  // check every calc renders with every preset without error
  await p.goto(url+'#home');
  const res = await p.evaluate(async () => {
    const out=[]; for (const c of CALCS) { for (const pr of [null, ...c.presets]) { location.hash = '#c/'+c.id+(pr?'/'+pr.id:''); await new Promise(r=>setTimeout(r,60)); const card=document.querySelector('#calc-'+c.id); const err=card&&card.querySelector('.error'); if(!card||err) out.push(c.id+'/'+(pr?pr.id:'-')+': '+(err?err.textContent:'no card')); } } return out; });
  console.log('preset errors:', res.length? res : 'none'); console.log('page errors:', errs.length?errs:'none');
  await b.close();
})();
