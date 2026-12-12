/* App shell: routing, rendering, search */
(function () {
'use strict';
const RB = window.RB, UI = window.UI, CALCS = window.CALCS, TOPICS = window.TOPICS, NOTES = window.NOTES, FINDER = window.FINDER, STATUS = window.STATUS, GUIDE = window.GUIDE || {}, FIGS = window.FIGS || {};
const $ = (s, el) => (el || document).querySelector(s);
const esc = UI.esc;
const byId = Object.fromEntries(CALCS.map(c => [c.id, c]));
const main = $('#main');
const store = { get(k) { try { return JSON.parse(localStorage.getItem('rb34753:' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('rb34753:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };

/* ---------- navigation ---------- */
function nav() {
  const cur = location.hash || '#home';
  const link = (h, label, extra) => '<a href="' + h + '" class="' + (cur === h || cur.startsWith(h + '/') ? 'on' : '') + '">' + label + (extra || '') + '</a>';
  $('#nav').innerHTML = link('#home', 'Start here') + link('#finder', 'Exam &amp; exercise finder') + Object.entries(GUIDE).map(([k, g]) => link('#g/' + k, g.title + ' <span class="new">solved problems</span>')).join('') +
    '<div class="navh">Topics</div>' + TOPICS.map(t => link('#t/' + t.id, '<span class="tn">' + t.n + '</span>' + t.short, '<span class="cnt">' + CALCS.filter(c => c.topic === t.id).length + '</span>')).join('');
}

/* ---------- calculator card ---------- */
function inputHTML(c, i, val) {
  const id = c.id + '__' + i.id;
  let ctl;
  if (i.type === 'dh') return '<div class="in wide dhwrap"><span>' + i.label + '</span><div class="dhed"></div><label class="dhtxt"><input type="checkbox" class="dhtoggle"> edit as text</label><textarea id="' + id + '" rows="' + (i.rows || 4) + '" spellcheck="false" hidden>' + esc(val) + '</textarea></div>';
  if (i.type === 'area') ctl = '<textarea id="' + id + '" rows="' + (i.rows || 3) + '" spellcheck="false">' + esc(val) + '</textarea>';
  else if (i.type === 'select') ctl = '<select id="' + id + '">' + i.opts.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === val ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
  else ctl = '<input id="' + id + '" type="text" spellcheck="false" autocomplete="off" value="' + esc(val) + '">';
  return '<label class="in ' + (i.type === 'area' ? 'wide' : '') + '"><span>' + i.label + '</span>' + ctl + '</label>';
}
function cardHTML(c) {
  const saved = store.get('in:' + c.id) || {};
  const vals = {}; c.inputs.forEach(i => vals[i.id] = saved[i.id] != null ? saved[i.id] : i.def);
  return '<section class="calc" id="calc-' + c.id + '" data-id="' + c.id + '">' +
    '<h3><a href="#c/' + c.id + '" class="anchor">#</a> ' + c.title + '</h3>' +
    '<div class="desc">' + c.desc + '</div>' + (c.fig && FIGS[c.fig] ? '<details class="cfig"><summary>Show the exam figure</summary><img class="gfig" src="' + FIGS[c.fig] + '" alt="figure"></details>' : '') +
    (c.presets.length ? '<div class="presets"><span>Load a problem:</span> <select class="preset"><option value="">— choose an exercise or exam question —</option>' + c.presets.map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select> <button class="reset" title="Back to the default example">Reset</button></div>' : '') +
    '<div class="expect" hidden></div>' +
    '<div class="inputs">' + c.inputs.map(i => inputHTML(c, i, vals[i.id])).join('') + '</div>' +
    '<div class="out"></div></section>';
}
function dhRender(wrap) {
  const ta = wrap.querySelector('textarea'), ed = wrap.querySelector('.dhed');
  const rows = ta.value.split('\n').map(l => l.replace(/%.*$|#.*$/, '').trim()).filter(l => l).map(l => { const t = RB.splitTop(l.replace(/,/g, ' ')); return { type: (t[0] || 'R').toUpperCase(), f: [t[1] || '0', t[2] || '0', t[3] || '0', t[4] || '0'] }; });
  const cell = (r, k, j) => { const varc = (r.type === 'R' && k === 0) || (r.type === 'P' && k === 1); return '<td class="' + (varc ? 'var' : '') + '"><input data-r="' + j + '" data-k="' + k + '" value="' + esc(r.f[k]) + '" spellcheck="false" title="' + (varc ? 'joint variable: current value / initial guess' : 'fixed parameter') + '"></td>'; };
  ed.innerHTML = '<table class="dht"><tr><th>joint</th><th>type</th><th>θ (°)</th><th>d</th><th>a</th><th>α (°)</th><th></th></tr>' + rows.map((r, j) =>
    '<tr><td>' + (j + 1) + '</td><td><select data-r="' + j + '" data-k="t"><option value="R"' + (r.type === 'R' ? ' selected' : '') + '>Revolute</option><option value="P"' + (r.type === 'P' ? ' selected' : '') + '>Prismatic</option></select></td>' + [0, 1, 2, 3].map(k => cell(r, k, j)).join('') +
    '<td class="act"><button data-r="' + j + '" data-a="up" title="move up">↑</button><button data-r="' + j + '" data-a="down" title="move down">↓</button><button data-r="' + j + '" data-a="del" title="remove">✕</button></td></tr>').join('') + '</table>' +
    '<div class="dhbtns"><button data-a="addR">+ Revolute joint</button><button data-a="addP">+ Prismatic joint</button><span class="mute small">Shaded cell = joint variable (its value is the current configuration, and the starting guess for inverse kinematics).</span></div>';
  wrap._rows = rows;
}
function dhWire(wrap) {
  const ta = wrap.querySelector('textarea');
  const save = (rerender) => { ta.value = wrap._rows.map(r => r.type + '  ' + r.f.join('  ')).join('\n'); if (rerender) dhRender(wrap); ta.dispatchEvent(new Event('input', { bubbles: true })); };
  wrap.addEventListener('input', e => { const t = e.target; if (t === ta) { if (!wrap.querySelector('.dhtoggle').checked) return; dhRender(wrap); return; } if (t.dataset.k != null && t.tagName === 'INPUT') { wrap._rows[+t.dataset.r].f[+t.dataset.k] = t.value; save(false); e.stopPropagation(); } });
  wrap.addEventListener('change', e => { const t = e.target; if (t.classList.contains('dhtoggle')) { ta.hidden = !t.checked; return; } if (t.dataset.k === 't') { wrap._rows[+t.dataset.r].type = t.value; save(true); } e.stopPropagation(); });
  wrap.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const a = b.dataset.a, j = +b.dataset.r, R = wrap._rows;
    if (a === 'addR') R.push({ type: 'R', f: ['0', '0', '1', '0'] }); else if (a === 'addP') R.push({ type: 'P', f: ['0', '1', '0', '0'] });
    else if (a === 'del') R.splice(j, 1); else if (a === 'up' && j > 0) [R[j - 1], R[j]] = [R[j], R[j - 1]]; else if (a === 'down' && j < R.length - 1) [R[j + 1], R[j]] = [R[j], R[j + 1]];
    save(true); });
  dhRender(wrap);
}
function readVals(c, card) { const v = {}; c.inputs.forEach(i => { v[i.id] = $('#' + c.id + '__' + i.id, card).value; }); return v; }
function accessor(vals) {
  return {
    raw: id => vals[id] == null ? '' : String(vals[id]),
    n: (id, d) => { const s = (vals[id] == null ? '' : String(vals[id])).trim(); if (!s) { if (d !== undefined) return d; throw new Error('please fill in "' + id + '"'); } return RB.num(s); }
  };
}
function compute(c, card) {
  const vals = readVals(c, card); store.set('in:' + c.id, vals);
  const o = new UI.Out(); const out = $('.out', card);
  try { c.run(accessor(vals), o); out.innerHTML = o.html(); out.classList.remove('err'); }
  catch (e) { out.innerHTML = '<div class="error">⚠ ' + esc(e.message) + '</div>' + o.html(); out.classList.add('err'); }
  for (const p of o.plots) { const cv = document.getElementById(p.id); if (cv) UI.drawPlot(cv, p.series, p.opts); }
}
function loadPreset(c, card, pid) {
  const p = c.presets.find(x => x.id === pid);
  const vals = {}; c.inputs.forEach(i => vals[i.id] = i.def); if (p) Object.assign(vals, p.vals);
  c.inputs.forEach(i => { const el = $('#' + c.id + '__' + i.id, card); el.value = vals[i.id] == null ? '' : vals[i.id]; });
  card.querySelectorAll('.dhwrap').forEach(dhRender);
  const ex = $('.expect', card);
  if (p && (p.expect || p.note)) { ex.hidden = false; ex.innerHTML = (p.expect ? '<b>Published / expected answer:</b> ' + p.expect : '') + (p.note ? '<div class="pnote"><b>Note:</b> ' + p.note + '</div>' : ''); }
  else { ex.hidden = true; ex.innerHTML = ''; }
  const sel = $('.preset', card); if (sel) sel.value = p ? p.id : '';
  compute(c, card);
}
function wire(card) {
  const c = byId[card.dataset.id]; let timer = null;
  card.querySelectorAll('.dhwrap').forEach(dhWire);
  card.addEventListener('input', e => { if (e.target.classList.contains('preset')) return; clearTimeout(timer); timer = setTimeout(() => compute(c, card), 250); });
  card.addEventListener('change', e => { if (e.target.classList.contains('preset')) { if (e.target.value) { loadPreset(c, card, e.target.value); history.replaceState(null, '', '#c/' + c.id + '/' + e.target.value); } } else compute(c, card); });
  const rb = $('.reset', card); if (rb) rb.addEventListener('click', () => loadPreset(c, card, null));
  compute(c, card);
}

/* ---------- pages ---------- */
function topicPage(tid, focusCalc, preset) {
  const t = TOPICS.find(x => x.id === tid); if (!t) return home();
  const calcs = CALCS.filter(c => c.topic === tid);
  const probs = FINDER.flatMap(g => g.items.filter(it => it[2] && byId[it[2]] && byId[it[2]].topic === tid).map(it => ({ g: g.src, it })));
  main.innerHTML = '<h1><span class="tn big">' + t.n + '</span> ' + t.title + '</h1><p class="lect">' + t.lect + '</p>' +
    (GUIDE[tid] ? '<p class="gbanner">📘 <a href="#g/' + tid + '"><b>' + GUIDE[tid].title + '</b></a>: full theory and every problem with a worked solution.</p>' : '') +
    '<details class="notes" ' + (focusCalc ? '' : 'open') + '><summary>Theory and formulas</summary>' + (NOTES[tid] || '') + '</details>' +
    '<div class="toc">' + calcs.map(c => '<a href="#c/' + c.id + '">' + c.title.split(/[:(]/)[0] + '</a>').join('') + '</div>' +
    calcs.map(cardHTML).join('') +
    (probs.length ? '<h2>Problems in this topic</h2>' + finderTable(probs) : '');
  main.querySelectorAll('section.calc').forEach(wire);
  if (focusCalc) {
    const card = $('#calc-' + focusCalc);
    if (card) { if (preset) loadPreset(byId[focusCalc], card, preset); card.scrollIntoView({ block: 'start' }); card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 1200); }
  } else window.scrollTo(0, 0);
}
function finderTable(rows, noSrc) {
  return '<table class="finder"><tr>' + (noSrc ? '' : '<th>Source</th>') + '<th>Question</th><th>What it asks</th><th>Status</th><th></th></tr>' + rows.map(({ g, it }) => {
    const [q, text, cid, pid, st] = it; const s = STATUS[st];
    const href = cid ? '#c/' + cid + (pid ? '/' + pid : '') : (st === 'concept' ? '#t/' + guessTopic(text) : '');
    return '<tr>' + (noSrc ? '' : '<td>' + esc(g) + '</td>') + '<td><b>' + esc(q) + '</b></td><td>' + esc(text) + '</td><td class="st st-' + st + '" title="' + esc(s[1]) + '">' + s[0] + ' ' + esc(s[1].split(':')[0].split('(')[0]) + '</td><td>' + (href ? '<a class="btn" href="' + href + '">Open →</a>' : '') + '</td></tr>';
  }).join('') + '</table>';
}
function guessTopic(text) { const t = text.toLowerCase(); if (/joint|link|dh|puma/.test(t)) return 'dh'; if (/angular/.test(t)) return 'vel'; if (/rotation|sequence/.test(t)) return 'rot'; return 'rot'; }
function finder(filter) {
  const groups = FINDER.map(g => ({ src: g.src, rows: g.items.map(it => ({ g: g.src, it })) }));
  main.innerHTML = '<h1>Exam &amp; exercise finder</h1><p>Every exercise and exam question found in the course files. <b>Open</b> jumps to the calculator with the numbers of that problem already filled in; change any value to solve your own variant.</p>' +
    '<div class="legend">' + Object.entries(STATUS).map(([k, [sym, txt]]) => '<span class="st st-' + k + '">' + sym + '</span> ' + esc(txt)).join('<br>') + '</div>' +
    '<input id="ffilter" placeholder="Filter, e.g. quintic, 2019, jacobian…" value="' + esc(filter || '') + '">' +
    '<div id="fbody"></div>';
  const draw = () => {
    const q = $('#ffilter').value.toLowerCase().trim();
    $('#fbody').innerHTML = groups.map(g => { const rows = g.rows.filter(r => !q || (g.src + ' ' + r.it.join(' ')).toLowerCase().includes(q)); return rows.length ? '<h2>' + esc(g.src) + '</h2>' + finderTable(rows, true) : ''; }).join('') || '<p>No match.</p>';
  };
  $('#ffilter').addEventListener('input', draw); draw();
}
function home() {
  const n = FINDER.reduce((s, g) => s + g.items.length, 0);
  main.innerHTML = '<h1>34753 Robotics · interactive exam handbook</h1>' +
    '<p class="lead">Every topic of the course with its formulas, and a calculator for each kind of exercise seen in the weekly exercises and past exams. Pick a problem, change the numbers to match yours, and read the worked result.</p>' +
    '<div class="howto"><div><b>1. Find your problem</b><br>Use the search box (top), the <a href="#finder">exam &amp; exercise finder</a> (' + n + ' problems), or a topic on the left.</div><div><b>2. Load or type the values</b><br>Each calculator has a “Load a problem” menu with the numbers of a real exercise. Fields accept expressions: <code>pi/4</code>, <code>sqrt(3)/2</code>, <code>100*9.82</code>, <code>sind(30)</code>.</div><div><b>3. Read the steps</b><br>Results update as you type, with intermediate matrices and the formula used. Angles in calculators are in degrees unless the label says rad.</div></div>' +
    '<div class="cards">' + TOPICS.map(t => '<a class="tcard" href="#t/' + t.id + '"><span class="tn big">' + t.n + '</span><b>' + t.title + '</b><span>' + t.lect + '</span><span class="mute">' + CALCS.filter(c => c.topic === t.id).map(c => c.title.split(/[:(]/)[0]).join(' · ') + '</span></a>').join('') + '</div>' +
    '<p class="mute small">Works offline: everything is in this single HTML file. Inputs are remembered in this browser. Built from the course PDFs (lectures 2, 3, 4, 6, control, sensors; exercises weeks 2–8; exams 2016–2020, Winter 2025, May 2025). Values marked “matches an option” were checked against the MCQ choices because no answer key was in the files.</p>';
}

/* ---------- guide pages ---------- */
const plain = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
function guidePage(gid, item) {
  const g = GUIDE[gid]; if (!g) return home();
  const calcBtn = ([cid, pid, label]) => byId[cid] ? '<a class="btn" href="#c/' + cid + (pid ? '/' + pid : '') + '">' + esc(label) + ' →</a>' : '';
  const secHTML = s => '<section class="gsec gitem" id="g-' + s.id + '" data-text="' + esc(plain(s.title + ' ' + s.kw + ' ' + s.html).toLowerCase()) + '"><h2><a class="anchor" href="#g/' + gid + '/' + s.id + '">#</a> ' + s.title + '</h2>' + s.html + '</section>';
  const probHTML = p => '<section class="gprob gitem" id="g-' + p.id + '" data-text="' + esc(plain([p.src, p.title, p.kw, p.q, p.given, p.steps.join(' '), p.ans, p.trap || ''].join(' ')).toLowerCase()) + '">' +
    '<div class="gsrc">' + esc(p.src) + '</div><h3><a class="anchor" href="#g/' + gid + '/' + p.id + '">#</a> ' + p.title + '</h3>' +
    (FIGS[p.id] ? '<img class="gfig" src="' + FIGS[p.id] + '" alt="figure of the problem">' : '') + '<p><b>Problem.</b> ' + p.q + '</p>' + (p.given ? '<p class="mute"><b>Given.</b> ' + p.given + '</p>' : '') +
    '<details class="gsol" open><summary>Worked solution</summary><ol class="steps">' + p.steps.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
    '<div class="answer"><b>Answer:</b> ' + p.ans + '</div>' + (p.trap ? '<div class="trap">' + p.trap + '</div>' : '') + '</details>' +
    (p.calc.length ? '<div class="gcalc"><span class="mute small">Solve your own numbers:</span> ' + p.calc.map(calcBtn).join(' ') + '</div>' : '') + '</section>';
  main.innerHTML = '<h1>📘 ' + g.title + '</h1><p class="lead">Theory from the sensors lecture and the handwritten vision notes, then every vision problem from the week 8 exercises, the vision exam questions, the notes and past exams, each with a worked solution. Type in the filter to narrow everything on this page; the search box at the top searches the whole handbook.</p>' +
    '<div class="gtools"><input id="gfilter" placeholder="Filter this guide, e.g. stereo, couch, pixel sign, 2017…" autocomplete="off"> <label class="small"><input type="checkbox" id="ghide"> practice mode (hide solutions)</label> <span id="gcount" class="mute small"></span></div>' +
    '<div class="toc gtoc"><b>Theory:</b> ' + g.sections.map(s => '<a href="#g/' + gid + '/' + s.id + '">' + s.title.split(/[:(]/)[0] + '</a>').join('') + '</div>' +
    '<div class="toc gtoc"><b>Solved problems:</b> ' + g.problems.map(p => '<a href="#g/' + gid + '/' + p.id + '">' + p.title.split(/[:(]/)[0] + '</a>').join('') + '</div>' +
    '<h2 class="gpart">Theory</h2>' + g.sections.map(secHTML).join('') + '<h2 class="gpart">Solved problems</h2>' + g.problems.map(probHTML).join('');
  const filt = () => { const words = $('#gfilter').value.toLowerCase().trim().split(/\s+/).filter(w => w); let n = 0; main.querySelectorAll('.gitem').forEach(el => { const ok = words.every(w => el.dataset.text.includes(w)); el.hidden = !ok; if (ok) n++; }); main.querySelectorAll('.gpart').forEach(h => { let el = h.nextElementSibling, any = false; while (el && el.classList.contains('gitem')) { if (!el.hidden) any = true; el = el.nextElementSibling; } h.hidden = !any; }); $('#gcount').textContent = words.length ? n + ' match' + (n === 1 ? '' : 'es') : ''; };
  $('#gfilter').addEventListener('input', filt);
  $('#ghide').addEventListener('change', e => main.querySelectorAll('details.gsol').forEach(d => d.open = !e.target.checked));
  if (item) { const el = $('#g-' + item); if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); return; } }
  window.scrollTo(0, 0);
}

/* ---------- search ---------- */
const INDEX = [];
TOPICS.forEach(t => INDEX.push({ kind: 'Topic', title: t.title, href: '#t/' + t.id, text: (t.title + ' ' + t.kw + ' ' + (NOTES[t.id] || '').replace(/<[^>]+>/g, ' ')).toLowerCase() }));
CALCS.forEach(c => { INDEX.push({ kind: 'Calculator', title: c.title, href: '#c/' + c.id, text: (c.title + ' ' + c.desc.replace(/<[^>]+>/g, ' ') + ' ' + TOPICS.find(t => t.id === c.topic).kw).toLowerCase() }); c.presets.forEach(p => INDEX.push({ kind: 'Problem', title: p.name, href: '#c/' + c.id + '/' + p.id, text: (p.name + ' ' + c.title + ' ' + (p.expect || '')).toLowerCase() })); });
FINDER.forEach(g => g.items.forEach(it => { if (!it[3]) INDEX.push({ kind: 'Problem', title: g.src + ' ' + it[0] + ': ' + it[1], href: it[2] ? '#c/' + it[2] : '#finder', text: (g.src + ' ' + it[0] + ' ' + it[1]).toLowerCase() }); }));
Object.entries(GUIDE).forEach(([gid, g]) => {
  g.sections.forEach(x => INDEX.push({ kind: 'Theory', title: g.title + ': ' + x.title, href: '#g/' + gid + '/' + x.id, text: plain(g.title + ' ' + x.title + ' ' + x.kw + ' ' + x.html).toLowerCase() }));
  g.problems.forEach(p => INDEX.push({ kind: 'Solved', title: p.src + ': ' + p.title, href: '#g/' + gid + '/' + p.id, text: plain([p.src, p.title, p.kw, p.q, p.given, p.steps.join(' '), p.ans, p.trap || ''].join(' ')).toLowerCase() }));
});
function search(q) {
  const box = $('#results'); q = q.toLowerCase().trim();
  if (!q) { box.hidden = true; return; }
  const words = q.split(/\s+/);
  const hits = INDEX.map(e => ({ e, s: words.every(w => e.text.includes(w)) ? words.reduce((s, w) => s + (e.title.toLowerCase().includes(w) ? 3 : 1), 0) + (e.kind === 'Problem' || e.kind === 'Solved' ? 0.5 : 0) : 0 })).filter(h => h.s > 0).sort((a, b) => b.s - a.s).slice(0, 14);
  box.innerHTML = hits.length ? hits.map((h, i) => '<a href="' + h.e.href + '" class="' + (i === 0 ? 'sel' : '') + '"><span class="kind">' + h.e.kind + '</span>' + esc(h.e.title) + '</a>').join('') : '<div class="none">No match. Try “jacobian”, “quintic”, “2019”, “pixel”…</div>';
  box.hidden = false;
}
$('#q').addEventListener('input', e => search(e.target.value));
$('#q').addEventListener('keydown', e => {
  const box = $('#results'); const items = [...box.querySelectorAll('a')]; let i = items.findIndex(a => a.classList.contains('sel'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (items.length) { items[i] && items[i].classList.remove('sel'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[i].classList.add('sel'); } }
  if (e.key === 'Enter' && items[i]) { location.hash = items[i].getAttribute('href'); box.hidden = true; e.target.blur(); }
  if (e.key === 'Escape') { box.hidden = true; e.target.blur(); }
});
document.addEventListener('click', e => { if (!e.target.closest('.search')) $('#results').hidden = true; else if (e.target.closest('#results a')) $('#results').hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); $('#q').focus(); } });
$('#menu').addEventListener('click', () => document.body.classList.toggle('navopen'));

/* ---------- router ---------- */
function route() {
  document.body.classList.remove('navopen');
  const h = location.hash || '#home'; const parts = h.slice(1).split('/');
  if (parts[0] === 't') topicPage(parts[1]);
  else if (parts[0] === 'c' && byId[parts[1]]) topicPage(byId[parts[1]].topic, parts[1], parts[2]);
  else if (parts[0] === 'finder') finder();
  else if (parts[0] === 'g') guidePage(parts[1], parts[2]);
  else home();
  nav();
}
window.addEventListener('hashchange', route);
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => main.querySelectorAll('section.calc').forEach(card => compute(byId[card.dataset.id], card)), 300); });
route();
})();
