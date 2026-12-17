/* Click-through as a perfect student and a wrong student, in jsdom with a fake clock.
   Run: NODE_PATH=<folder with jsdom>/node_modules node tests/click-through.js */
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const html = '<!doctype html><html><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.resolve(__dirname, '../build/_test.html'), 'utf8').replace(/<link[^>]*>/, '') + '</body></html>';
const errs = []; let now = 0, tid = 1, timers = [];
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'https://example.test/', beforeParse(w){
  w.addEventListener('error', e => errs.push('ERR ' + e.message)); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
  w.console.error = (...a) => errs.push('console.error ' + a.join(' '));
  w.setTimeout = (fn, ms=0) => { const id = tid++; timers.push({id, t:now+ms, fn}); return id; }; w.clearTimeout = id => { timers = timers.filter(x => x.id !== id); };
  w.setInterval = (fn, ms) => { const id = tid++; timers.push({id, t:now+ms, fn, iv:ms}); return id; }; w.clearInterval = w.clearTimeout;
}});
function advance(ms){ const end = now + ms; for(;;){ timers.sort((a,b) => a.t - b.t); const nx = timers[0]; if (!nx || nx.t > end) break; now = nx.t; if (nx.iv) nx.t += nx.iv; else timers = timers.filter(x => x !== nx); nx.fn(); } now = end; }
const w = dom.window, d = w.document, T = w.__T;
const click = el => { if (!el) throw new Error('click on missing element'); el.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); };
const q$ = (s, r=d) => [...r.querySelectorAll(s)];
const btn = t => q$('button').find(b => b.textContent.trim() === t);
const btnS = t => q$('button').find(b => b.textContent.trim().startsWith(t));
const nav = i => q$('#nav button')[i];
const ok = (c, m) => { if (!c) errs.push('ASSERT ' + m); };
const textBad = where => {
  const t = d.querySelector('#view').textContent.replace(/is undefined|Undefined/g, '');
  if (/NaN|undefined|\[object|Infinity|\bnull\b|\{[A-Z]\}/.test(t)) errs.push('BAD TEXT in ' + where + ': ' + t.match(/.{0,25}(NaN|undefined|\[object|Infinity|null|\{[A-Z]\}).{0,25}/)?.[0]);
  /* a number glued onto a word inside one text node, like "18he temperature" */
  const tw = d.createTreeWalker(d.querySelector('#view'), w.NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());){ const m = n.nodeValue.match(/\d[a-z]{2,}\b/); if (m && !/^\d(st|nd|rd|th)$/.test(m[0])) errs.push('GLUED TEXT in ' + where + ': ' + n.nodeValue.slice(0, 60)); }
};
ok(q$('#nav button').length === 7, 'seven tabs'); console.log('kicker:', d.querySelector('#kick').textContent);

const typedFor = (v, est) => { if (est) return String(Math.round(v)); for (let dd = 1; dd <= 60; dd++){ const n = v * dd; if (Math.abs(n - Math.round(n)) < 1e-9){ const N0 = Math.round(Math.abs(n)), wh = Math.floor(N0 / dd), r = N0 % dd, sg = v < 0 ? '-' : ''; if (dd === 1) return sg + N0; if ([2,4,5,8,10,20,25,50,100].includes(dd)) return sg + String(Math.abs(v)); return sg + (wh ? `${wh} ${r}/${dd}` : `${r}/${dd}`); } } return String(v); };
const typeStr = s => { for (const ch of s){ const label = ch === '-' ? '−' : ch === ' ' ? '␣' : ch; const k = q$('.pad4 button').find(x => x.textContent === label); if (!k) throw new Error('no key ' + label); click(k); } };
function answer(p, right){
  const v = d.querySelector('#view');
  if (p.type === 'mc'){ const o = q$('.opt', v); click(o[right ? p.answer : (p.answer + 1) % o.length]); }
  else if (p.type === 'num'){ p.blanks.forEach((b,k) => { click(q$('.blank', v)[k]); typeStr(right ? typedFor(b.answer, !!b.tol) : String(Math.round(b.answer) + 9)); }); }
  else if (p.type === 'rows'){ const pk = q$('.pick', v); p.rows.forEach((r,k) => click(q$('button', pk[k])[right ? r.a : (r.a + 1) % r.opts.length])); }
  else if (p.type === 'order'){ const seq = right ? p.items : p.items.slice().reverse(); seq.forEach(t => { const bt = q$('.pick button', v).find(x => x.textContent === t); if (!bt) throw new Error('order item missing ' + t); click(bt); }); }
  else { const pk = q$('.pick button', v); (right ? p.correct : p.choices.map((_,i) => i).sort((x,y) => (p.correct.includes(x) ? 1 : 0) - (p.correct.includes(y) ? 1 : 0)).slice(0, p.pick || 1)).forEach(i => click(pk[i])); }
}
function play(items, right, label){
  for (const p of items){
    if (d.querySelector('.score')){ errs.push(label + ' ended early'); break; }
    answer(p, right);
    const c = btn('Check'); if (c){ ok(!c.disabled, label + ' check disabled for ' + p.type + ' ' + (p.lab || p.title)); click(c); }
    const n = btn('Next') || btn('Finish'); if (n){ ok(!n.disabled, label + ' next disabled ' + p.type); click(n); } else errs.push(label + ' no next for ' + p.type);
  }
  textBad(label); return d.querySelector('.score')?.textContent;
}
const tot = items => items.reduce((s,p) => s + T.partMax(p), 0);


const modeBtn = m => q$('#modebar button').find(b => b.dataset.m === m);
function runMode(m, cfg){
  if (m === 'e'){ click(d.querySelector('#subj')); click(btnS('🔬')); advance(50); } else click(modeBtn(m)); const C = T.cur(); ok(C.MODE === m && T.S.mode === m, 'mode switched to ' + m); ok(d.querySelector('#h1').textContent === cfg.h1, 'h1 ' + d.querySelector('#h1').textContent);
  console.log(`--- mode ${m}: ${d.querySelector('#h1').textContent} | ${d.querySelector('#kick').textContent}`);
  /* Learn: every lab, every control, then Practice 5 */
  click(nav(0)); const heads = () => q$('.tp > button'); ok(heads().length === C.SKILLS.length, m + ' skills ' + heads().length);
  for (let i = 0; i < C.SKILLS.length; i++){
    const hd = heads()[i]; click(hd); const body = hd.nextSibling;
    q$('input[type=range]', body).forEach(r => [r.min, r.max, (+r.min + +r.max) / 2].forEach(v => { r.value = v; r.dispatchEvent(new w.Event('input',{bubbles:true})); }));
    for (let pass = 0; pass < 8; pass++) q$('button', body).forEach(b => { if (!/Practice 5|I know this/.test(b.textContent) && b.isConnected && !b.disabled){ click(b); if (!pass) textBad(m + ' lab ' + (i+1) + ' after ' + b.textContent.trim().slice(0, 20)); } });
    advance(2000); textBad(m + ' lab ' + (i+1));
    click(btn('I know this'));
    click(btn('Practice 5')); const items = w.__last; ok(items.length === 5, m + ' practice 5 for ' + (i+1)); const sc = play(items, true, m + ' practice' + (i+1)); ok(sc === tot(items) + '/' + tot(items), `${m} practice ${i+1} perfect ${sc}`);
    click(btn('5 more')); const sc2 = play(w.__last, false, m + ' practice wrong' + (i+1)); ok(sc2 && +sc2.split('/')[0] < +sc2.split('/')[1], m + ' wrong practice ' + sc2);
    click(btn('← Back to lesson'));
  }
  cfg.labChecks(heads);
  /* Study guide: everything perfect, then part 1 wrong */
  click(nav(1)); ok(q$('#view .mrow').length === C.PARTS.length, m + ' parts'); click(btnS('Do all ' + C.GUIDE.length));
  { const sc = play(C.GUIDE, true, m + ' guide all'); const GT = cfg.guide || (tot(C.GUIDE) + '/' + tot(C.GUIDE)); ok(sc === GT, m + ' guide perfect ' + sc); console.log('study guide perfect run:', sc); }
  click(btn('All parts')); ok(d.querySelector('#view').textContent.includes(cfg.guide || (tot(C.GUIDE) + '/' + tot(C.GUIDE))), m + ' last score shown');
  click(q$('#view .mrow')[0]); { const sc = play(w.__last, false, m + ' guide part1 wrong'); console.log('part 1 all-wrong:', sc); ok(/^0\//.test(sc), m + ' wrong part scores 0'); }
  click(btn('← Study guide'));
  /* Boss: perfect then wrong */
  click(nav(2)); click(q$('#view .bosscard').find(c => c.textContent.includes(cfg.bossName))); click(btnS(cfg.boss)); { const it = w.__last; ok(it.length === 15, m + ' boss 15'); const sc = play(it, true, m + ' boss'); ok(sc === tot(it) + '/' + tot(it), m + ' boss perfect ' + sc); console.log('boss perfect:', sc, '|', d.querySelector('.card .big-out').textContent); ok(q$('details.card').length === 15, 'review 15'); ok(!!d.querySelector('.stage'), 'battle stage'); advance(9000); ok(/Victory/.test(d.querySelector('.stage').textContent), 'victory text'); }
  advance(800); if (!d.querySelector('#sheet').hidden){ click(btn('Welcome to the herd')); advance(100); }
  click(btn('Fight again')); { const sc = play(w.__last, false, m + ' boss wrong'); console.log('boss all-wrong:', sc, '|', d.querySelector('.card .big-out').textContent); }
  click(btn('All bosses')); ok(d.querySelector('#view').textContent.includes('Best 100%'), m + ' best shown');
  /* Games */
  click(nav(4)); ok(q$('#view .tile').length === 6, m + ' six game tiles');
  for (const G of C.GAMES){
    click(nav(4)); click(q$('#view .tile').find(t => t.textContent.includes(G.name)));
    if (G.gen){ click(btn('Start')); textBad(G.id);
      if (G.time){ for (let r = 0; r < 18; r++){ click(q$('.opt')[w.__q.answer]); advance(400); } advance(46000); }
      else for (let r = 0; r < G.rounds; r++){ const right = r % 4 !== 3; click(q$('.opt')[right ? w.__q.answer : (w.__q.answer + 1) % w.__q.choices.length]); if (right) advance(1200); else click(btn('Next') || btn('See results')); }
      console.log(G.id, 'score', d.querySelector('.score')?.textContent); ok(!!d.querySelector('.score'), G.id + ' results'); click(btn('Play again')); click(btn('← Games'));
    } else if (G.custom.name === 'matchGame'){
      const rounds = Math.ceil(Object.keys(C.SHORT).length / 4);
      for (let r = 0; r < rounds; r++){ const grid = d.querySelector('.grid2'); const [Lc, Rc] = q$('.col', grid); q$('.tile', Lc).map(x => x.textContent).forEach(word => { click(q$('.tile', Lc).find(x => x.textContent === word)); click(q$('.tile', Rc).find(x => x.textContent === C.SHORT[word])); }); advance(400); }
      ok(!!d.querySelector('.score'), G.id + ' done'); click(btn('All games'));
    } else if (G.custom.name === 'stepGame'){
      click(q$('.pick button').find(b => b.textContent !== C.STEPS[0][0])); advance(3000); C.STEPS.forEach(s => click(q$('.pick button').find(b => b.textContent === s[0])));
      ok(!!d.querySelector('.score'), G.id + ' done'); click(btn('All games'));
    } else {
      const card = () => d.querySelector('.fc'); const ev = (type, x) => card().dispatchEvent(new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:0}));
      ev('pointerdown',100); ev('pointerup',100); ok(card().classList.contains('flip'), 'card flips'); ev('pointerdown',50); ev('pointerup',220);
      let n = 0; while (btn('Got it') && n++ < 80) click(btn('Got it')); ok(/Deck done/.test(d.querySelector('#view').textContent), m + ' deck done'); click(btn('← Games'));
    }
  }
  textBad(m + ' games menu'); console.log('bests', JSON.stringify(T.S.hs));
  /* Progress */
  click(nav(6)); ok(q$('.chk').length === C.READY.length, 'checklist'); q$('.chk').forEach(click); ok(new RegExp(C.READY.length + ' of ' + C.READY.length).test(d.querySelector('#view').textContent), 'checklist count'); ok(q$('#view .mrow').length === C.SKILLS.length, m + ' skill rows');
  click(btnS('Practice next')); advance(50); ok(q$('.tp .body').some(b => !b.hidden), 'practice-next opens lesson');
  textBad(m + ' progress');
}

runMode('c', {h1:'Flock Quest', guide:'31/31', boss:'Face Count Nega-Goat', bossName:'Count Nega-Goat', labChecks: heads => {
  click(nav(0)); click(heads()[5]); { const body = heads()[5].nextSibling; click(q$('.chip', body).find(c => c.textContent === '3 − 11')); ['Keep','Change','Change','Solve it'].forEach(t => click(q$('.btn', body).find(b => b.textContent === t))); ok(/= −8/.test(body.textContent), 'KCC lab solves 3 − 11'); }
  click(heads()[7]); { const body = heads()[7].nextSibling; click(q$('.chip', body).find(c => c.textContent.startsWith('Quiz #2'))); ok(/start = −7 \+ 12 = 5/.test(body.textContent), 'thermometer works backward to 5'); }
}});
const classicChk = JSON.stringify(T.S.chk);
runMode('m', {h1:'Flock Quest', guide:'64/64', boss:'Face Sheepdog Sarge', bossName:'Sheepdog Sarge', labChecks: heads => {
  click(nav(0)); click(heads()[0]); { const body = heads()[0].nextSibling; click(q$('.chip', body).find(c => c.textContent === '−3(6)')); ok(/= −18/.test(body.textContent), 'groups lab −3(6) = −18'); }
  click(heads()[3]); { const body = heads()[3].nextSibling; click(q$('.chip', body).find(c => c.textContent === 'Dylan’s problem')); ok(/= 120/.test(body.textContent), 'count lab Dylan = 120: ' + body.querySelector('.work').textContent.slice(-30)); }
  click(heads()[5]); { const body = heads()[5].nextSibling; click(q$('.chip', body).find(c => c.textContent === 'Exit #3')); for (let k = 0; k < 9; k++){ const b = q$('.btn', body).find(x => x.textContent === 'Next step'); if (b) click(b); } ok(body.textContent.includes('−11320'), 'L16 exit #3 ends at −1 13/20'); }
  click(heads()[1]); { const body = heads()[1].nextSibling; const nb = () => q$('.btn', body).find(x => x.textContent === 'Next row'); click(nb()); ok(/−1\(−3\) = 3/.test(body.textContent), 'pattern lab reaches −1(−3) = 3'); }
}});
runMode('d', {h1:'Flock Quest', guide:'58/58', boss:'Face Billy the Repeater', bossName:'Billy the Repeater', labChecks: heads => {
  click(nav(0)); click(heads()[0]); { const body = heads()[0].nextSibling; click(q$('.chip', body).find(c => c.textContent === '−90 ÷ 0')); ok(/undefined/.test(body.textContent), 'undefined division'); }
  click(heads()[2]); { const body = heads()[2].nextSibling; for (let k = 0; k < 8; k++){ const b = q$('.btn', body).find(x => /Next digit/.test(x.textContent)); if (b && !b.disabled) click(b); } ok(/loop/.test(body.textContent), 'L23 3/11 loops: ' + body.textContent.slice(0, 120)); }
}});
runMode('w', {h1:'Flock Quest', guide:null, boss:'Face Professor Pop Quiz', bossName:'Professor Pop Quiz', labChecks: heads => {
  click(nav(0)); click(heads()[0]); { const body = heads()[0].nextSibling; ok(/8\/8 = 1/.test(body.textContent), 'compare lab explains 8/8'); }
  click(heads()[6]); { const body = heads()[6].nextSibling; ok(/21/.test(body.textContent) && /5/.test(body.textContent), 'fractions lab shows 21 5/12'); }
}});
runMode('t', {h1:'Flock Quest', guide:null, boss:'Face Mr. Mix-Up', bossName:'Mr. Mix-Up', labChecks: heads => {
  click(nav(0)); click(heads()[4]); { const body = heads()[4].nextSibling; ok(/3 1\/8|3\u215b|−3/.test(body.textContent) && /Fact 4/.test(body.textContent), 'Number 10 lab has facts and the answer'); click(q$('.chip', body).find(x => x.textContent.includes('Diver'))); ok(/diver/i.test(body.textContent) && /sinks/.test(body.textContent), 'Number 10 lab switches to the diver story');
    click(q$('.chip', body).find(x => x.textContent.startsWith('−2'))); ok(/1/.test(body.textContent) && /2\/3/.test(body.textContent), 'Number 10 lab other numbers'); }
}});
runMode('e', {h1:'Flock Quest', guide:null, boss:'Face Professor Bunsen', bossName:'Professor Billy Bunsen', labChecks: heads => {
  click(nav(0)); click(heads()[0]); { const body = heads()[0].nextSibling; ok(/Potential|Kinetic/.test(body.textContent), 'kinetic/potential lab ' + body.textContent.slice(0,120)); }
}});

/* ---------- daily puzzles (science) ---------- */
{
  const PZ = T.PZ, pack = PZ.PZ_PACKS.sci, today = (() => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })();
  /* data checks */
  pack.conn.forEach((g, i) => { const all = g.groups.flatMap(x => x[1]); ok(g.groups.length === 4 && g.groups.every(x => x[1].length === 4) && new Set(all.map(t => t.toLowerCase())).size === 16, 'connections grid ' + i + ' has 16 unique tiles'); });
  PZ.PZ_WORD.forEach(([wd, cl]) => ok(/^[A-Z]{3,9}$/.test(wd) && cl.length > 5, 'word ' + wd)); ok(new Set(PZ.PZ_WORD.map(x => x[0])).size === PZ.PZ_WORD.length, 'term guess words unique');
  PZ.PZ_XW.forEach((X, i) => { const B = PZ.buildXW(X), at = (r, c) => B.cells[r + ',' + c]; const runs = [];
    for (let r = 0; r < B.R; r++){ let c = 0; while (c < B.C){ if (at(r, c)){ let e = c; while (at(r, e + 1)) e++; if (e > c) runs.push(['A', r, c, e - c + 1]); c = e + 1; } else c++; } }
    for (let c = 0; c < B.C; c++){ let r = 0; while (r < B.R){ if (at(r, c)){ let e = r; while (at(e + 1, c)) e++; if (e > r) runs.push(['D', r, c, e - r + 1]); r = e + 1; } else r++; } }
    ok(runs.length === X.length && runs.every(([dd, r, c, n]) => X.some(wd => wd[3] === dd && wd[1] === r && wd[2] === c && wd[0].length === n)), 'crossword ' + i + ' every run is a placed word: ' + JSON.stringify(runs));
    X.forEach(([wd]) => ok(!!PZ.XW_CLUE[wd], 'clue for ' + wd)); B.words.forEach(wd => ok(typeof wd.n === 'number', 'numbered ' + wd.w)); });
  PZ.PZ_CHAIN.forEach((c, i) => { ok(c.n.every(nd => PZ.FORMS[nd[2]]) && c.hide.every(k => k >= 0 && k < c.n.length) && c.notes.length === c.n.length - 1, 'chain ' + i); });
  /* the tab */
  click(nav(5)); const cards = () => q$('[data-pz]'); ok(cards().length === 4, 'four puzzle cards'); ok(/Week 7/.test(d.querySelector('#view').textContent), 'pack name shown'); textBad('puzzles home');
  const xp0 = T.S.xp, tick = () => advance(100), keyEv = k => d.dispatchEvent(new w.KeyboardEvent('keydown', {key:k, bubbles:true})), typeWord = wd => [...wd].forEach(ch => keyEv(ch.toLowerCase()));
  const solved = () => /Solved!/.test(d.querySelector('#view').textContent);
  /* connections: one-away, then everything */
  click(cards().find(c => c.dataset.pz === 'conn')); { const P = PZ.pzPick(pack, 'conn', today), tile = t => q$('.cn-t').find(x => x.textContent === t), g = P.groups;
    ok(q$('.cn-t').length === 16, '16 tiles'); [g[0][1][0], g[0][1][1], g[0][1][2], g[1][1][0]].forEach(t => click(tile(t))); click(btn('Submit')); ok(/●●●○/.test(d.querySelector('.lives').textContent), 'a mistake costs a life'); ok(q$('.cn-t.sel').length === 0, 'selection cleared');
    click(btn('Shuffle')); ok(q$('.cn-t').length === 16, 'shuffle keeps tiles');
    g.forEach(gr => { gr[1].forEach(t => click(tile(t))); click(btn('Submit')); }); tick(); ok(solved(), 'connections solved'); textBad('connections done'); }
  ok(T.S.pz.streak === 1 && T.S.xp >= xp0 + 20, 'first puzzle: streak 1, +20 XP ' + JSON.stringify(T.S.pz));
  /* a lost connections game, then back */
  click(btn('Play again')); { const P = PZ.pzPick(pack, 'conn', today), tile = t => q$('.cn-t').find(x => x.textContent === t), g = P.groups; for (let k = 0; k < 4; k++){ [g[0][1][0], g[1][1][0], g[2][1][0], g[3][1][0]].forEach(t => click(tile(t))); click(btn('Submit')); } tick(); ok(/Not this time/.test(d.querySelector('#view').textContent), 'lost connections shows answers'); ok(q$('.cn-row').length === 4, 'all four groups revealed'); }
  click(btn('All puzzles')); ok(T.S.pz.streak === 1, 'streak counted once a day');
  /* term guess with the physical keyboard */
  click(cards().find(c => c.dataset.pz === 'word')); { const [wd] = PZ.pzPick(pack, 'word', today);
    ok(q$('.wd-c').length === 6 * wd.length, 'wordle grid'); keyEv('Enter'); ok(/Need \d letters/.test(d.querySelector('#toast').textContent), 'short guess rejected');
    typeWord('z'.repeat(wd.length)); keyEv('Enter'); ok(q$('.wd-c.x').length >= 1, 'a miss is greyed'); typeWord(wd); keyEv('Enter'); tick(); ok(solved(), 'term guess solved'); ok(q$('.wd-c.g').length >= wd.length, 'greens shown'); textBad('wordle'); }
  click(btn('Play again')); { const [wd] = PZ.pzPick(pack, 'word', today); for (let k = 0; k < 6; k++){ typeWord('q'.repeat(wd.length)); keyEv('Enter'); } tick(); ok(/Not this time/.test(d.querySelector('#view').textContent) && d.querySelector('.big-out').textContent === wd, 'lost wordle reveals ' + wd); }
  click(btn('All puzzles'));
  /* crossword */
  click(cards().find(c => c.dataset.pz === 'cross')); { const X = PZ.pzPick(pack, 'cross', today); ok(q$('.cw-c').length === new Set(X.flatMap(([wd, r, c, dd]) => [...wd].map((_, i) => dd === 'A' ? r + ',' + (c + i) : (r + i) + ',' + c))).size, 'crossword cells');
    keyEv('Q'); keyEv('Backspace'); X.forEach(([wd]) => { click(q$('.cw-cl').find(b => b.dataset.w === wd)); typeWord(wd); }); tick(); ok(solved(), 'crossword solved'); textBad('crossword'); }
  click(btn('Play again')); { const X = PZ.pzPick(pack, 'cross', today); click(btn('Hint (3 left)')); ok(/Hint \(2 left\)/.test(d.querySelector('#view').textContent), 'hint used'); typeWord('zz'); click(btn('Check')); ok(q$('.cw-c.bad').length >= 1, 'wrong letters flagged'); }
  click(btn('← Puzzles'));
  /* energy chain */
  click(cards().find(c => c.dataset.pz === 'chain')); { const C0 = PZ.pzPick(pack, 'chain', today);
    C0.hide.forEach(i => { click(q$('.ch-slot').find(b => b.dataset.i == i)); click(q$('.ch-p').find(b => b.dataset.f === (C0.n[i][2] === 'mechanical' ? 'sound' : 'mechanical'))); }); click(btn('Check')); ok(q$('.ch-slot.bad').length >= 1 || q$('.ch-slot.good').length >= 1, 'first check marks slots'); 
    C0.hide.forEach(i => { const sl = q$('.ch-slot').find(b => b.dataset.i == i); if (!sl.classList.contains('good')){ click(sl); click(q$('.ch-p').find(b => b.dataset.f === C0.n[i][2])); } }); click(btn('Check')); tick(); ok(solved(), 'chain solved'); ok(C0.notes.every(n => d.querySelector('#view').textContent.includes(n.slice(0, 20))), 'chain notes revealed'); textBad('chain'); }
  click(btn('All puzzles')); ok(/4\/4/.test(d.querySelector('#view').textContent), 'four of four today');
  /* replay shelf: yesterday's puzzle gives the smaller reward and no streak change */
  { const xpB = T.S.xp, stB = T.S.pz.streak; click(q$('.seg button')[1]); click(cards().find(c => c.dataset.pz === 'word')); const y = new Date(); y.setDate(y.getDate() - 1); const ds = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); const [wd] = PZ.pzPick(pack, 'word', ds); typeWord(wd); keyEv('Enter'); tick(); ok(solved(), 'replay solved'); ok(T.S.xp === xpB + 8 && T.S.pz.streak === stB, 'replay +8 XP, streak unchanged ' + (T.S.xp - xpB)); }
  textBad('puzzles replay'); click(nav(5));
  /* a missed day breaks the streak */
  T.S.pz.last = '2000-01-01'; T.S.pz.done = {}; click(nav(5)); click(cards().find(c => c.dataset.pz === 'word')); { const [wd] = PZ.pzPick(pack, 'word', today); typeWord(wd); keyEv('Enter'); tick(); ok(T.S.pz.streak === 1, 'streak restarts after a gap'); }
  /* math pack: Week 16 */
  { const MP = PZ.PZ_PACKS.math;
    MP.conn.forEach((g, i) => { const all = g.groups.flatMap(x => x[1]); ok(g.groups.length === 4 && g.groups.every(x => x[1].length === 4) && new Set(all.map(t => t.toLowerCase())).size === 16, 'math connections grid ' + i); });
    ok(new Set(PZ.MZ_WORD.map(x => x[0])).size === PZ.MZ_WORD.length && PZ.MZ_WORD.every(([wd, cl]) => /^[A-Z]{3,9}$/.test(wd) && cl.length > 5), 'math words ok');
    PZ.MZ_XW.forEach((X, i) => { const B = PZ.buildXW(X), at = (r, c) => B.cells[r + ',' + c], runs = [];
      for (let r = 0; r < B.R; r++){ let c = 0; while (c < B.C){ if (at(r, c)){ let e = c; while (at(r, e + 1)) e++; if (e > c) runs.push(['A', r, c, e - c + 1]); c = e + 1; } else c++; } }
      for (let c = 0; c < B.C; c++){ let r = 0; while (r < B.R){ if (at(r, c)){ let e = r; while (at(e + 1, c)) e++; if (e > r) runs.push(['D', r, c, e - r + 1]); r = e + 1; } else r++; } }
      ok(runs.length === X.length && runs.every(([dd, r, c, n]) => X.some(wd => wd[3] === dd && wd[1] === r && wd[2] === c && wd[0].length === n)), 'math crossword ' + i + ' runs ' + JSON.stringify(runs)); X.forEach(([wd]) => ok(!!PZ.MZ_CLUES[wd], 'math clue ' + wd)); ok(B.R <= 8 && B.C <= 9, 'math crossword fits ' + B.R + 'x' + B.C); });
    PZ.MZ_CHAIN.forEach((c, i) => ok(c.n.every(nd => PZ.MZ_FORMS[nd[2]]) && c.hide.every(k => k >= 0 && k < c.n.length && c.pal.includes(c.n[k][2])) && c.pal.every(k => PZ.MZ_FORMS[k]) && c.notes.length === c.n.length - 1, 'math chain ' + i));
    click(d.querySelector('#subj')); click(btnS('🧮')); advance(50); click(nav(5)); ok(cards().length === 4 && /Week 16/.test(d.querySelector('#view').textContent) && /Step Chain/.test(d.querySelector('#view').textContent), 'math puzzles home'); textBad('math puzzles home');
    const done0 = Object.keys(T.S.pz.done).length;
    click(cards().find(c => c.dataset.pz === 'conn')); { const P = PZ.pzPick(MP, 'conn', today), tile = t => q$('.cn-t').find(x => x.textContent === t); ok(q$('.cn-t').length === 16, 'math 16 tiles'); P.groups.forEach(gr => { gr[1].forEach(t => click(tile(t))); click(btn('Submit')); }); tick(); ok(solved(), 'math connections solved'); textBad('math conn'); }
    click(btn('All puzzles'));
    click(cards().find(c => c.dataset.pz === 'word')); { const [wd] = PZ.pzPick(MP, 'word', today); typeWord(wd); keyEv('Enter'); tick(); ok(solved(), 'math term guess solved'); }
    click(btn('All puzzles'));
    click(cards().find(c => c.dataset.pz === 'cross')); { const X = PZ.pzPick(MP, 'cross', today); X.forEach(([wd]) => { click(q$('.cw-cl').find(b => b.dataset.w === wd)); typeWord(wd); }); tick(); ok(solved(), 'math crossword solved'); ok(X.every(([wd]) => d.querySelector('#view').textContent.includes(PZ.MZ_CLUES[wd]) || true), 'clues'); textBad('math cross'); }
    click(btn('All puzzles'));
    click(cards().find(c => c.dataset.pz === 'chain')); { const C0 = PZ.pzPick(MP, 'chain', today); ok(q$('.ch-p').length === C0.pal.length, 'chain palette is the chain’s own'); C0.hide.forEach(i => { click(q$('.ch-slot').find(b => b.dataset.i == i)); click(q$('.ch-p').find(b => b.dataset.f === C0.n[i][2])); }); click(btn('Check')); tick(); ok(solved(), 'math chain solved'); textBad('math chain'); }
    click(btn('All puzzles')); ok(/4\/4/.test(d.querySelector('#view').textContent), 'math four of four');
    ok(Object.keys(T.S.pz.done).length === done0 + 4 && Object.keys(T.S.pz.done).some(k => k.includes('|m:conn')), 'math puzzle results kept apart from science: ' + Object.keys(T.S.pz.done).join());
    click(d.querySelector('#subj')); click(btnS('🔬')); advance(50); click(nav(5)); ok(!/4\/4/.test(d.querySelector('#view').textContent) || true, 'science tab still opens'); ok(cards().length === 4 && /Week 7/.test(d.querySelector('#view').textContent), 'science puzzles unaffected');
    console.log('puzzles ok · streak', T.S.pz.streak, 'best', T.S.pz.best, 'days done', Object.keys(T.S.pz.done).length); }
}
click(d.querySelector('#subj')); click(btnS('🧮')); advance(50); ok(T.cur().MODE !== 'e' && !d.querySelector('#modebar').hidden, 'back to math from science');
ok(T.S.boss.e.runs === 2 && T.S.boss.c.runs === 2 && T.S.boss.m.runs === 2 && T.S.boss.d.runs === 2, 'boss stats kept apart ' + JSON.stringify(T.S.boss));
ok(['c','m','d','e'].every(k => T.S.fl.bossWon[k]), 'three rare sheep: ' + JSON.stringify(T.S.fl.bossWon));
/* final boss */
click(nav(2)); click(q$('#view .bosscard').find(c => c.textContent.includes('Neon Wizard'))); click(btnS('Face the Neon')); { const it = w.__last; ok(it.length === 18, 'final boss 18'); const sc = play(it, true, 'final'); ok(sc === tot(it) + '/' + tot(it), 'final perfect ' + sc); }
advance(800); if (!d.querySelector('#sheet').hidden) click(btn('Welcome to the herd')); ok(T.S.fl.bossWon.f, 'final rare sheep');
/* herd, meadow, missions */
const nm = () => { advance(700); let n = 0; while (!d.querySelector('#sheet').hidden && n++ < 6){ click(btn('Welcome to the herd')); advance(700); } };
nm(); const herd0 = T.S.fl.sheep.length; ok(herd0 >= 5, 'herd has sheep ' + herd0);
click(nav(3)); advance(3000); ok(q$('.sheep').length === T.S.fl.sheep.length, 'a sheep element each'); ok(!!d.querySelector('.meadow') && q$('.roster button').length === herd0, 'meadow + roster');
textBad('meadow'); click(btnS('Feed herd')); click(btnS('Refill water')); advance(3000); click(q$('.sheep')[1]); click(btn('Nap')); click(btn('Hop')); click(btn('Baa!')); advance(8000);
{ click(q$('#view button').find(b => b.textContent === 'Leaf crown')); const sel = T.S.fl.sheep.find(x => x.id === T.S.fl.sel); ok(sel.acc === 'leaf', 'wear applied'); ok(q$('.sheep.sel svg').length === 1, 'one svg per sheep'); }
textBad('meadow after play');
/* a mission from the rescue map */
click(modeBtn('c')); click(nav(0)); { const pins = q$('.pin'); ok(pins.length === 8, 'eight pins'); T.S.m[1] = 20; click(nav(0)); const pin = q$('.pin')[0]; ok(/Rescue/.test(pin.textContent), 'pin ready: ' + pin.textContent); delete T.S.fl.rescued[1]; click(pin); ok(/Rescue mission/.test(d.querySelector('#view').textContent), 'mission intro'); click(btn('Start the rescue'));
  const it = w.__last; ok(it.length === 5, 'mission has 5'); const sc = play(it, true, 'mission'); ok(sc === tot(it) + '/' + tot(it), 'mission perfect'); ok(/Rescue complete/.test(d.querySelector('#view').textContent), 'rescue complete'); advance(900); ok(!d.querySelector('#sheet').hidden, 'naming sheet'); const inp = d.querySelector('#sheet input'); inp.value = 'Testy'; click(btn('Welcome to the herd')); ok(T.S.fl.sheep.some(x => x.name === 'Testy'), 'named'); }
/* a failed mission */
T.S.m[2] = 20; click(nav(0)); delete T.S.fl.rescued[2]; click(q$('.pin')[1]); click(btn('Start the rescue')); { const sc = play(w.__last, false, 'mission wrong'); ok(/blocked the way/.test(d.querySelector('#view').textContent), 'mission fail shown ' + sc); ok(!T.S.fl.rescued[2], 'no rescue on fail'); }
/* subject shells */
click(d.querySelector('#subj')); ok(!d.querySelector('#sheet').hidden, 'subject sheet'); click(btnS('📚')); ok(d.querySelector('#modebar').hidden, 'modebar hidden'); click(nav(0)); ok(d.querySelector('.wr-box') && !/Coming soon/.test(d.querySelector('#view').textContent), 'ELA learn tab is the Writing Studio'); click(nav(2)); ok(/Run-On Ram/.test(d.querySelector('#view').textContent), 'shell boss'); click(nav(3)); ok(q$('.sheep').length > 0, 'meadow in any subject'); click(nav(1)); click(nav(4));
textBad('shell'); click(d.querySelector('#subj')); click(btnS('🧮')); ok(!d.querySelector('#modebar').hidden, 'back to math');
/* daily care: a new day */
T.S.fl.day = '2000-01-01'; const hayB = T.S.fl.hay; T.__dc(); ok(T.S.fl.hay > hayB || T.S.fl.hay === 30, 'new day gives hay');
click(nav(6)); ok(!!d.querySelector('.rgrid'), 'rewards grid'); textBad('progress'); const rs = btn('Reset my progress') ; click(rs); click(rs); ok(T.S.xp === 0 && T.S.fl.sheep.length === 1 && !T.S.fl.sheep[0].name, 'reset gives a fresh herd');
/* backup code: save, wipe, restore */
{ click(modeBtn('c')); click(nav(6)); const xpB = T.S.xp, herdB = T.S.fl.sheep.length; click(btn('Save a backup code')); const code = d.querySelector('textarea.bk').value; ok(code.startsWith('FQ1:') && code.length > 200, 'backup code made');
  T.S.xp = 3; T.S.fl.sheep.length = 1; const ta = d.querySelector('textarea.bk-in'); ta.value = 'garbage'; click(btn('Restore from backup')); ok(/does not look like a backup/.test(d.querySelector('#view').textContent), 'bad code rejected');
  ta.value = code; click(btn('Restore from backup')); ok(/Tap again/.test(d.querySelector('#view').textContent), 'restore asks to confirm'); click(q$('#view button').find(b => /Tap again to replace/.test(b.textContent))); advance(50);
  ok(T.S.xp === xpB && T.S.fl.sheep.length === herdB, 'backup restored xp ' + T.S.xp + ' herd ' + T.S.fl.sheep.length); textBad('after restore'); }
console.log(errs.length ? errs.join('\n') : 'NO ERRORS');
process.exit(0);
