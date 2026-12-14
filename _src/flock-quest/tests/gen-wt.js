/* Week 16 + Module 2 practice test content check. Run: node tests/gen-wt.js */
const fs = require('fs'), vm = require('vm'), path = require('path'); const dir = path.resolve(__dirname, '..') + '/';
const files = ['s-core.js','s-data.js','s-mdata.js','s-ddata.js','s-edata.js','s-gen.js','s-mgen.js','s-dgen.js','s-egen.js','s-engine.js','s-learn.js','s-mlearn.js','s-dlearn.js','s-elearn.js','s-games.js','s-mgames.js','s-dgames.js','s-egames.js','s-wk.js','s-t2.js'];
const src = files.map(f => fs.readFileSync(dir + f, 'utf8')).join('\n') + '\n;this.T={GENS,GUIDE_W,GUIDE_T,PARTS_W,PARTS_T,buildBossW,buildBossT,isRight,grade,partMax,GAMES_W,GAMES_T,CARDS_W,CARDS_T,SHORT_W,SHORT_T,STEPS_W,STEPS_T,READY_W,READY_T,RATES,FRS,SK};';
const ctx = {console, Math, Object, Array, JSON, Set, Number, String, isFinite, Date, document:{querySelector(){ return null; }, querySelectorAll(){ return []; }}}; vm.createContext(ctx); vm.runInContext(src, ctx);
const T = ctx.T; let bad = 0; const fail = m => { if (bad++ < 40) console.log('FAIL', m); };
const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/−/g, '-').replace(/\s+/g, ' ').trim();
function generic(q, tag){
  const s = JSON.stringify(q); if (/NaN|Infinity|\[object|\bundefined\b|\bnull\b/.test(s)) fail(tag + ' bad text ' + s.slice(0, 160));
  if (!q.why || !q.prompt || !q.skill || !q.title) fail(tag + ' missing fields');
  if (q.type === 'mc'){ if (!(q.answer >= 0 && q.answer < q.choices.length)) fail(tag + ' mc idx'); if (new Set(q.choices.map(c => q.title === 'Repeating decimal' ? c : plain(c))).size !== q.choices.length) fail(tag + ' dup choices ' + q.choices.map(plain).join(' | ')); if (q.choices.length < 2) fail(tag + ' few choices'); }
  else if (q.type === 'num'){ q.blanks.forEach(b => { if (!isFinite(b.answer)) fail(tag + ' num'); }); }
  else if (q.type === 'multi'){ if (!q.correct.length || q.correct.length === q.choices.length) fail(tag + ' multi correct set'); if (new Set(q.choices.map(plain)).size !== q.choices.length) fail(tag + ' multi dup ' + q.choices.map(plain).join('|')); }
  else if (q.type === 'rows'){ q.rows.forEach(r => { if (!(r.a >= 0 && r.a < r.opts.length)) fail(tag + ' rows idx'); if (new Set(r.opts.map(plain)).size !== r.opts.length) fail(tag + ' rows dup ' + r.opts.join('|')); }); }
  else if (q.type === 'order'){ if (new Set(q.items).size !== q.items.length) fail(tag + ' order dup'); const nums = q.items.map(parseFloat); if (nums.some((x, i) => i && nums[i - 1] >= x)) fail(tag + ' order not ascending ' + q.items.join(',')); }
}
const ev = s => { s = plain(s).replace(/÷/g, '/').replace(/×/g, '*').replace(/(\d)\s*\(/g, '$1*(').replace(/\)\s*\(/g, ')*(').replace(/\)\s*(\d)/g, ')*$1'); return Function('return (' + s + ')')(); };
const seen = {};
for (let id = 24; id <= 35; id++) for (let i = 0; i < 3000; i++){
  const q = T.GENS[id](); generic(q, id + '/' + q.title); seen[id + '/' + q.title] = 1; const tag = id + '/' + q.title + ' ' + plain(q.prompt).slice(0, 60);
  if (id === 31 && q.title === 'Match the value') q.rows.forEach(r => { if (Math.abs(ev(r.h) - parseFloat(plain(r.opts[r.a]))) > 1e-9) fail(tag + ' ' + r.h + ' != ' + r.opts[r.a]); });
  if (id === 31 && q.title === 'Positive, zero or negative?') q.rows.forEach(r => { const v = ev(r.h), a = Math.abs(v) < 1e-9 ? 1 : v > 0 ? 0 : 2; if (a !== r.a) fail(tag + ' ' + r.h + ' = ' + v + ' marked ' + r.a); });
  if (id === 34 && q.title === 'Order of operations'){ const ex = plain(q.prompt).split('Remember: parentheses, exponents, then × ÷, then + -.')[1].trim().replace(/²/, '**2').replace(/³/, '**3'); const e2 = ex.replace(/\(-(\d)\)\*\*/g, '(-$1)**'); const v = Function('return (' + e2.replace(/÷/g, '/').replace(/\)\*\*/g, ')**') + ')')(); }
}
console.log('variants seen:', Object.keys(seen).length);
/* the typed-answer checks for a few generators: re-solve from the prompt text */
for (let i = 0; i < 4000; i++){
  let q = T.GENS[34]();
  if (q.title === 'Order of operations'){ const m = plain(q.prompt).match(/(\d+) \/ \(-(\d+)\/(\d+)\) \+ \(-(\d+)\)\*?\*?([²³])?/); }
}
/* order of operations: parse "A ÷ (−c/d) + (−s)^e" */
for (let i = 0; i < 4000; i++){
  const q = T.GENS[34]();
  if (q.title === 'Order of operations'){ const p = plain(q.prompt), m = p.match(/(\d+) ÷ \(-(\d+)\/(\d+)\) \+ \(-(\d+)\)([²³])/); if (!m) { fail('ord parse ' + p); continue; } const v = +m[1] / (-m[2] / m[3]) + Math.pow(-m[4], m[5] === '²' ? 2 : 3); if (Math.abs(v - q.blanks[0].answer) > 1e-9) fail('ord ' + p + ' ' + v + ' vs ' + q.blanks[0].answer); }
  if (q.title === 'Mixed numbers'){ const p = plain(q.prompt), m = p.match(/(\d+) (\d+)\/(\d+) \+ \(-(\d+)\) - (\d+)\/(\d+)/); if (!m) { fail('mix parse ' + p); continue; } const v = +m[1] + m[2] / m[3] - m[4] - m[5] / m[6]; if (Math.abs(v - q.blanks[0].answer) > 1e-9) fail('mix ' + p + ' ' + v + ' vs ' + q.blanks[0].answer); }
}
for (let i = 0; i < 4000; i++){
  const q = T.GENS[32]();
  if (q.title === 'River level'){ const m = plain(q.prompt).match(/Total change\? (.*)$/), v = ev(m[1].replace(/-/g, '-')); if (Math.abs(v - q.blanks[0].answer) > 1e-9) fail('river ' + m[1] + ' ' + v + ' vs ' + q.blanks[0].answer); }
  if (q.title === 'Write the expression'){ const m = plain(q.prompt).match(/changes -(\d+) cm, then \+(\d+) cm, then drops ([\d.]+) cm each day for (\d+) days/); const right = q.choices[q.answer]; const v = ev(right), exp = -m[1] + +m[2] - m[4] * m[3]; if (Math.abs(v - exp) > 1e-9) fail('river expr ' + right + ' = ' + v + ' vs ' + exp); }
  if (q.title === 'Read the number line'){ const m = plain(q.prompt).match(/show (-[\d.]+) \+ \(?(-?[\d.]+)\)?\. What/); if (!m) { fail('line parse ' + plain(q.prompt)); continue; } const v = Math.round((+m[1] + +m[2]) * 10) / 10; if (Math.abs(parseFloat(plain(q.choices[q.answer])) - v) > 1e-9) fail('line ' + plain(q.prompt) + ' ans ' + q.choices[q.answer] + ' vs ' + v); }
}
for (let i = 0; i < 4000; i++){
  const q = T.GENS[35]();
  if (q.title === 'Tell the story, then solve'){ const p = plain(q.prompt), r = T.RATES.find(x => p.includes(' ' + x[0] + ' ')), f = T.FRS.find(x => p.includes(' ' + x[0] + ' of ')); if (!r || !f) { fail('story parse ' + p); continue; } const v = -(r[1] + r[2] / r[3]) * (f[1] / f[2]); if (Math.abs(v - q.blanks[0].answer) > 1e-9) fail('story ' + p + ' ' + v + ' vs ' + q.blanks[0].answer); }
}
for (let i = 0; i < 4000; i++){ const q = T.GENS[33](); if (q.title === 'Equivalent?' && q.correct.length !== 3) fail('equiv correct count ' + q.correct.length); }
/* guide: perfect grading and sizes */
const full = p => p.type === 'mc' ? p.answer : p.type === 'rows' ? p.rows.map(r => r.a) : p.type === 'num' ? p.blanks.map(b => String(b.answer)) : p.type === 'order' ? p.items.map((_, i) => i) : p.correct.slice();
for (const [name, G, parts] of [['W', T.GUIDE_W, T.PARTS_W], ['T', T.GUIDE_T, T.PARTS_T]]){
  G.forEach((p, i) => { generic(Object.assign({}, p), name + ' guide #' + (i + 1)); if (p.no !== i + 1) fail(name + ' guide numbering ' + p.no + ' at ' + (i + 1)); const gr = T.grade(p, full(p)); if (gr.got !== gr.max) fail(name + ' guide #' + (i + 1) + ' perfect grade ' + gr.got + '/' + gr.max); });
  let covered = 0; parts.forEach(pt => { covered += pt[3] - pt[2] + 1; }); if (covered !== G.length) fail(name + ' parts cover ' + covered + ' of ' + G.length);
  console.log(name, 'guide items', G.length, 'points', G.reduce((s, p) => s + T.partMax(p), 0));
}
for (const [name, B] of [['W', T.buildBossW], ['T', T.buildBossT]]) for (let i = 0; i < 300; i++){ const b = B(); if (b.length !== 15) fail(name + ' boss len ' + b.length); b.forEach(q => generic(q, name + ' boss')); }
for (const [n, G, S, C, ST, R] of [['W', T.GAMES_W, T.SHORT_W, T.CARDS_W, T.STEPS_W, T.READY_W], ['T', T.GAMES_T, T.SHORT_T, T.CARDS_T, T.STEPS_T, T.READY_T]]){
  if (G.length !== 6) fail(n + ' games ' + G.length); if (Object.keys(S).length % 4) fail(n + ' short count'); C.forEach(c => { if (!T.SK[c[0]]) fail(n + ' card skill ' + c[0]); });
  G.forEach(gm => { if (!gm.gen) return; for (let i = 0; i < 1500; i++){ const q = gm.gen(); if (!(q.answer >= 0 && q.answer < q.choices.length) || new Set(q.choices.map(plain)).size !== q.choices.length || /NaN|undefined/.test(JSON.stringify(q))) { fail(n + ' game ' + gm.id + ' ' + JSON.stringify(q).slice(0, 200)); break; } } });
  console.log(n, 'games ok', G.map(x => x.id).join(','), 'cards', C.length, 'steps', ST.length, 'ready', R.length);
}
console.log(bad ? bad + ' FAILURES' : 'ALL CONTENT CHECKS PASSED');
