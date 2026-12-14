/* Topic E (Energy) content check: generators re-solved from what is shown, plus the study guide.
   Run: node tests/gen-e.js [dump] */
const fs = require('fs'), vm = require('vm'), path = require('path'); const dir = path.resolve(__dirname, '..') + '/';
const src = ['s-core.js','s-data.js','s-mdata.js','s-ddata.js','s-edata.js','s-gen.js','s-mgen.js','s-dgen.js','s-egen.js','s-engine.js','s-learn.js','s-mlearn.js','s-dlearn.js','s-elearn.js','s-games.js','s-mgames.js','s-dgames.js','s-egames.js'].map(f => fs.readFileSync(dir + f, 'utf8')).join('\n') + '\n;this.T={GENS,GUIDE_E,PARTS_E,buildBossE,isRight,answerText,grade,partMax,GAMES_E,CARDS_E,SHORT_E,STEPS_E,READY_E,SK,gmKP,gmForm,gmSwap,FORMS,CONV,KP_K,KP_P,SCENES,FACTS,TFS,FIX,DATASETS,pairTxt,FORM_ORDER};';
const ctx = {console, Math, Object, Array, JSON, Set, Number, String, isFinite, Date, document:{querySelector(){ return null; }, querySelectorAll(){ return []; }}}; vm.createContext(ctx); vm.runInContext(src, ctx);
const T = ctx.T; let bad = 0; const fail = m => { if (bad++ < 40) console.log('FAIL', m); };
const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/−/g, '-').replace(/\s+/g, ' ').trim();
function generic(q, tag){
  const s = JSON.stringify(q); if (/NaN|Infinity|\[object|\bundefined\b|\bnull\b/.test(s)) fail(tag + ' bad text ' + s.slice(0, 120));
  if (!q.why || !q.prompt || !q.skill || !q.title) fail(tag + ' missing fields');
  if (q.type === 'mc'){ if (!(q.answer >= 0 && q.answer < q.choices.length)) fail(tag + ' mc idx'); if (new Set(q.choices.map(plain)).size !== q.choices.length) fail(tag + ' dup choices ' + q.choices.map(plain).join(' | ')); }
  else if (q.type === 'num'){ q.blanks.forEach(b => { if (!isFinite(b.answer)) fail(tag + ' num'); }); }
  else if (q.type === 'multi'){ if (!q.correct.length) fail(tag + ' no correct'); if (new Set(q.choices.map(plain)).size !== q.choices.length) fail(tag + ' multi dup'); if (q.pick && q.correct.length < q.pick) fail(tag + ' fewer correct than pick'); }
  else if (q.type === 'rows'){ q.rows.forEach(r => { if (!(r.a >= 0 && r.a < r.opts.length)) fail(tag + ' rows idx'); if (new Set(r.opts.map(plain)).size !== r.opts.length) fail(tag + ' rows dup ' + r.opts.join('|')); }); }
  else if (q.type === 'order'){ if (new Set(q.items).size !== q.items.length) fail(tag + ' order dup ' + q.items.join('|')); }
}
const dataBars = html => { const m = String(html).match(/data-bars="([^"]*)"/); return m ? m[1].split(',').map(x => { const [n, v] = x.split('='); return {n, v:+v}; }) : null; };
const seen = {}; const TF = {t:'True'};
const KIN = new Set(T.KP_K.map(x => x[0])), POT = new Set(T.KP_P.map(x => x[0]));
for (let id = 101; id <= 105; id++) for (let i = 0; i < 4000; i++){
  const q = T.GENS[id](); generic(q, 'gen' + id); seen[q.title] = (seen[q.title] || 0) + 1; const tag = id + '/' + q.title + ' ' + plain(q.prompt).slice(0, 50);
  /* kinetic or potential: the example's own list decides */
  if (id === 101 && q.title === 'Kinetic or potential?'){ const ex = plain(q.prompt).replace(/\.\s*Is its energy kinetic or potential\?$/, ''); const k = [...KIN].find(t => t === ex), p = [...POT].find(t => t === ex); if (!k && !p) fail(tag + ' example not in lists'); else if ((q.answer === 0) !== !!k) fail(tag + ' answer vs list'); }
  /* bar graphs, re-solved from the data-bars attribute */
  if (q.fig && dataBars(q.fig)){
    const bars = dataBars(q.fig), P = plain(q.prompt);
    if (q.title === 'Count the bars'){ const T0 = +P.match(/at ([\d,]+)/)[1].replace(/,/g, ''); const c = bars.filter(b => b.v > T0).length; if (q.blanks[0].answer !== c) fail(tag + ' count ' + q.blanks[0].answer + ' vs ' + c); }
    if (q.title === 'Compare bars'){ const m = P.match(/does (.+?) have than (.+?)\?/); const a = bars.find(b => b.n === m[1]), b = bars.find(x => x.n === m[2]); if (!a || !b || a.v - b.v !== q.blanks[0].answer || a.v < b.v) fail(tag + ' diff'); }
    if (q.title === 'Agree or disagree?'){ const T0 = +P.match(/above ([\d,]+)/)[1].replace(/,/g, ''); const c = bars.filter(b => b.v > T0).length, agree = c >= 4; const r = plain(q.choices[q.answer]); if (!r.startsWith(agree ? 'Agree' : 'Disagree')) fail(tag + ' verdict'); if (!r.includes(c + ' of the 7')) fail(tag + ' count in choice ' + r); q.choices.forEach((ch, k) => { const t = plain(ch); if (k !== q.answer && t.startsWith(agree ? 'Agree' : 'Disagree') && t.includes(c + ' of the 7')) fail(tag + ' second right answer'); }); }
    if (q.title === 'Cite evidence'){ const T0 = +P.match(/above ([\d,]+)/)[1].replace(/,/g, ''); const c = bars.filter(b => b.v > T0).length, agree = c >= 4; const want = bars.map((b, k) => (b.v > T0) === agree ? k : -1).filter(k => k >= 0); if (JSON.stringify(want) !== JSON.stringify(q.correct)) fail(tag + ' evidence set'); if (P.includes('That claim is true') !== agree) fail(tag + ' claim truth'); }
  }
  /* line graphs: PE = E − k t², KE = k t², E = 16 k */
  const lm = q.fig && String(q.fig).match(/data-pe="([^"]*)"[^>]*data-ke="([^"]*)"/);
  if (lm){ const pe = lm[1].split(',').map(Number), ke = lm[2].split(',').map(Number), E = pe[0]; pe.forEach((v, t) => { if (v + ke[t] !== E) fail(tag + ' PE+KE at ' + t); });
    if (q.title === 'Read the line'){ const t = +plain(q.prompt).match(/At (\d) seconds/)[1], PE = /potential/.test(plain(q.prompt)); if (q.blanks[0].answer !== (PE ? pe[t] : ke[t])) fail(tag + ' read ' + q.blanks[0].answer); }
    if (q.title === 'Total energy' && q.blanks[0].answer !== E) fail(tag + ' total'); }
  /* conversions: the answer text must name the real from → to */
  if (q.title === 'Energy change' || q.title === 'Before and after'){ /* generic checks only */ }
}
console.log('generators exercised:', JSON.stringify(seen));
/* every conversion is internally sound: forms exist, mid differs from ends */
T.CONV.forEach(c => { [c.from, c.mid, c.to].filter(Boolean).forEach(k => { if (!T.FORMS[k]) fail('conv form ' + c.id + ' ' + k); }); if (c.from === c.to) fail('conv same ' + c.id); if (c.mid && (c.mid === c.from || c.mid === c.to)) fail('conv mid ' + c.id); if (!c.why || !c.what) fail('conv text ' + c.id); });
/* facts */
T.FACTS.forEach((f, i) => { const [, right, wrongs] = f; if (wrongs.length < 3 || wrongs.includes(right) || new Set(wrongs).size !== wrongs.length) fail('fact ' + i); });
/* games */
for (let i = 0; i < 3000; i++){
  const a = T.gmKP(); const ex = plain(a.prompt).replace(/^🎢 /, ''); const kin = T.KP_K.some(x => x[0] === ex), pot = T.KP_P.some(x => x[0] === ex); if ((a.answer === 0) !== kin || kin === pot) fail('gmKP ' + ex);
  const b = T.gmForm(); if (new Set(b.choices).size !== b.choices.length) fail('gmForm dup ' + b.choices); const sc = plain(b.prompt).replace(/^💡 /, ''); const form = T.FORM_ORDER.find(k => T.SCENES[k].includes(sc)); if (!form || b.choices[b.answer] !== T.FORMS[form].e + ' ' + T.FORMS[form].n) fail('gmForm ' + sc + ' → ' + b.choices[b.answer]);
  const c = T.gmSwap(); if (new Set(c.choices).size !== c.choices.length || c.choices.length !== 4) fail('gmSwap choices ' + c.choices); const what = plain(c.prompt).replace(/^🔄 /, ''); const cv = T.CONV.find(x => x.what === what); if (!cv || T.pairTxt(cv) !== c.choices[c.answer]) fail('gmSwap ' + what);
}
/* boss shape and guide */
for (let i = 0; i < 300; i++){ const b = T.buildBossE(); if (b.length !== 15) fail('boss len ' + b.length); b.forEach(q => generic(q, 'boss')); }
const G = T.GUIDE_E; if (process.argv[2] === 'dump') G.forEach(q => console.log('#' + q.no + ' [' + q.type + '] ' + plain(q.prompt).slice(0, 110) + ' => ' + plain(T.answerText(q, q.type === 'mc' ? q.answer : q.type === 'multi' ? q.correct : null) || '').slice(0, 90)));
let pts = 0; G.forEach(q => { generic(q, 'guide' + q.no); pts += T.partMax(q); }); console.log('guide items', G.length, 'points', pts);
console.log(bad ? bad + ' FAILURES' : 'ALL CONTENT CHECKS PASSED');
if (process.argv[2] === 'samples'){ const got = {}; for (let n = 0; n < 6000; n++){ const id = 101 + (n % 5), q = T.GENS[id](); if ((got[q.title] = (got[q.title] || 0) + 1) > 2) continue; const ans = q.type === 'mc' ? q.choices[q.answer] : q.type === 'multi' ? q.correct.map(i => q.choices[i]).join(' + ') : q.type === 'num' ? q.blanks.map(b => b.answer + (b.post || '')).join(', ') : q.type === 'rows' ? q.rows.map(r => plain(r.h) + ' → ' + r.opts[r.a]).join(' ; ') : q.items.join(' → '); console.log('\n[' + q.title + '] ' + plain(q.ctx || '') + ' ' + plain(q.prompt) + (q.type === 'mc' ? '\n   choices: ' + q.choices.map(plain).join(' | ') : '') + '\n   ANSWER: ' + plain(ans) + '\n   why: ' + plain(q.why)); } }
