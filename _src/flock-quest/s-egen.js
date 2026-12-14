/* ---------- TOPIC E · QUESTION GENERATORS AND STUDY GUIDE (Energy) ---------- */
const sample = (arr, n) => shuffle(arr).slice(0, n);
const comma = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
/* forms that a careful student could also call right for the same example are never shown together */
const CONFLICT = {mechanical:['sound','gravitational','elastic'], sound:['mechanical'], gravitational:['mechanical','elastic'], elastic:['mechanical','gravitational'], thermal:['radiant','chemical','nuclear'], radiant:['thermal','nuclear'], chemical:['thermal','nuclear'], nuclear:['chemical','thermal','radiant'], electrical:[]};
function formOpts(right, n){
  const bad = CONFLICT[right] || [], pool = FORM_ORDER.filter(k => k !== right && !bad.includes(k) && !(CONFLICT[k] || []).includes(right));
  return shuffle([right, ...sample(pool, (n || 4) - 1)]);
}
const KPO = ['⚡ Kinetic', '🔋 Potential'];

/* ----- figures ----- */
const niceStep = m => [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => m / s <= 5);
function barSVG(items, o){
  o = o || {}; const W = 340, H = 214, L = 40, R = 6, T0 = 16, B = 44, n = items.length, mx = Math.max(...items.map(i => i.v)), st = niceStep(mx), top = Math.ceil(mx / st) * st;
  const slot = (W - L - R) / n, bw = Math.min(30, slot * .68), Y = v => T0 + (H - T0 - B) * (1 - v / top);
  let s = `<rect width="${W}" height="${H}" rx="10" fill="var(--surf)"/>`;
  for (let v = 0; v <= top; v += st) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 5}" y="${(Y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="var(--mut)">${comma(v)}</text>`;
  items.forEach((it, i) => {
    const x = L + slot * i + (slot - bw) / 2, y = Y(it.v), sel = o.sel && o.sel.has(i), above = o.T != null && it.v > o.T;
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(Y(0) - y).toFixed(1)}" rx="3" fill="${above ? 'var(--w)' : 'var(--x)'}" opacity="${o.T != null && !above ? .55 : 1}"${sel ? ' stroke="var(--ink)" stroke-width="3"' : ''}/>`;
    s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" font-size="10" font-weight="700" text-anchor="middle" fill="var(--ink)">${comma(it.v)}</text>`;
    const words = it.n.split(' '); words.forEach((wd, k) => { s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(Y(0) + 13 + k * 11).toFixed(1)}" font-size="9.5" text-anchor="middle" fill="var(--ink)">${wd}</text>`; });
  });
  if (o.T != null) s += `<line x1="${L}" x2="${W - R}" y1="${Y(o.T).toFixed(1)}" y2="${Y(o.T).toFixed(1)}" stroke="var(--no)" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - R - 2}" y="${(Y(o.T) - 4).toFixed(1)}" font-size="10" font-weight="700" text-anchor="end" fill="var(--no)">${comma(o.T)}</text>`;
  if (o.unit) s += `<text x="${L}" y="11" font-size="10" fill="var(--mut)">${o.unit}</text>`;
  return `<svg class="fx" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar graph: ${items.map(i => i.n + ' ' + i.v).join(', ')}" data-bars="${items.map(i => i.n + '=' + i.v).join(',')}">${s}</svg>`;
}
/* energy of a falling object: PE(t) = E − k·t², KE = E − PE, for t = 0 to 4 seconds */
const peAt = (E, k, t) => E - k * t * t, keAt = (E, k, t) => k * t * t;
function lineSVG(E, k){
  const W = 340, H = 224, L = 44, R = 12, T0 = 22, B = 36, X = t => L + (W - L - R) * t / 4, Y = v => T0 + (H - T0 - B) * (1 - v / E);
  let s = `<rect width="${W}" height="${H}" rx="10" fill="var(--surf)"/>`;
  for (let i = 0; i <= 4; i++){ const v = E * i / 4; s += `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L - 6}" y="${(Y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="var(--mut)">${v}</text>`; }
  for (let t = 0; t <= 4; t++) s += `<line x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${T0}" y2="${H - B}" stroke="var(--line)" stroke-dasharray="2 4"/><text x="${X(t).toFixed(1)}" y="${H - B + 14}" font-size="10" text-anchor="middle" fill="var(--mut)">${t}</text>`;
  const pts = f => [0, 1, 2, 3, 4].map(t => `${X(t).toFixed(1)},${Y(f(t)).toFixed(1)}`).join(' ');
  s += `<polyline points="${pts(t => peAt(E, k, t))}" fill="none" stroke="var(--x)" stroke-width="3.2" stroke-linejoin="round"/><polyline points="${pts(t => keAt(E, k, t))}" fill="none" stroke="var(--d)" stroke-width="3.2" stroke-dasharray="7 5" stroke-linejoin="round"/>`;
  for (let t = 0; t <= 4; t++) s += `<circle cx="${X(t).toFixed(1)}" cy="${Y(peAt(E, k, t)).toFixed(1)}" r="4" fill="var(--x)"/><circle cx="${X(t).toFixed(1)}" cy="${Y(keAt(E, k, t)).toFixed(1)}" r="4" fill="var(--d)"/>`;
  s += `<text x="${L}" y="12" font-size="10" fill="var(--mut)">Energy (J)</text><text x="${(W + L) / 2}" y="${H - 4}" font-size="10" text-anchor="middle" fill="var(--mut)">Time falling (seconds)</text>`;
  s += `<line x1="${W - 138}" x2="${W - 112}" y1="10" y2="10" stroke="var(--x)" stroke-width="3.2"/><text x="${W - 108}" y="13.5" font-size="10.5" font-weight="700" fill="var(--ink)">PE</text><line x1="${W - 78}" x2="${W - 52}" y1="10" y2="10" stroke="var(--d)" stroke-width="3.2" stroke-dasharray="7 5"/><text x="${W - 48}" y="13.5" font-size="10.5" font-weight="700" fill="var(--ink)">KE</text>`;
  return `<svg class="fx" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line graph of potential and kinetic energy while an object falls. Total energy ${E} joules." data-pe="${[0,1,2,3,4].map(t => peAt(E, k, t))}" data-ke="${[0,1,2,3,4].map(t => keAt(E, k, t))}">${s}</svg>`;
}
/* a roller coaster track with four labeled points; hs are heights 1 to 9 */
function trackSVG(hs){
  const W = 340, H = 176, xs = [44, 126, 214, 298], base = 158, sc = 15, ys = hs.map(v => base - v * sc), lab = ['A', 'B', 'C', 'D'];
  let d = `M10 ${ys[0]}L${xs[0]} ${ys[0]}`;
  for (let i = 1; i < 4; i++){ const mx = (xs[i - 1] + xs[i]) / 2; d += `C${mx} ${ys[i - 1]} ${mx} ${ys[i]} ${xs[i]} ${ys[i]}`; }
  d += `L${W - 10} ${ys[3]}`;
  let s = `<rect width="${W}" height="${H}" rx="10" fill="var(--surf)"/><line x1="10" x2="${W - 10}" y1="${base + 6}" y2="${base + 6}" stroke="var(--mut)" stroke-width="2"/><text x="14" y="${base + 20}" font-size="10" fill="var(--mut)">ground</text>`;
  s += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="4.5" stroke-linecap="round"/>`;
  xs.forEach((x, i) => { s += `<circle cx="${x}" cy="${ys[i]}" r="11" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"/><text x="${x}" y="${ys[i] + 4.5}" font-size="13" font-weight="800" text-anchor="middle" fill="var(--hlk)">${lab[i]}</text>`; });
  return `<svg class="fx" viewBox="0 0 ${W} ${H}" role="img" aria-label="Roller coaster track with points A to D at heights ${hs.join(', ')}" data-hs="${hs.join(',')}">${s}</svg>`;
}

/* 101 · kinetic or potential */
function gKP(){
  const t = pick([0, 0, 1, 1, 2, 3, 4, 4, 5]);
  if (t === 0){
    const kin = Math.random() < .5, [txt, why] = pick(kin ? KP_K : KP_P);
    return MC({skill:101, title:'Kinetic or potential?', prompt:`<b>${txt}.</b><br>Is its energy kinetic or potential?`, choices:KPO.slice(), answer:kin ? 0 : 1, layout:'g2', why:`${why} ${kin ? 'Moving = kinetic.' : 'Stored = potential.'}`});
  }
  if (t === 1){
    const picks = shuffle([...sample(KP_K, 2).map(x => [x, 0]), ...sample(KP_P, 2).map(x => [x, 1])]);
    return {type:'rows', skill:101, title:'Sort them', prompt:'Is each one kinetic (moving) or potential (stored)?', rows:picks.map(([x, a]) => ({h:x[0], opts:KPO.slice(), a})), why:'Kinetic = moving. Potential = stored energy that is not moving yet.'};
  }
  if (t === 2){
    const pairs = [['a book on a high shelf', 'the same book on a low shelf'], ['a ball held at the top of a slide', 'the same ball held halfway down the slide'], ['a diver on the 10-meter platform', 'the same diver on the 3-meter board'], ['a rock on top of a tall cliff', 'the same rock on a small hill'], ['a skier at the top of a mountain', 'the same skier near the bottom']];
    const [hi, lo] = pick(pairs), opts = shuffle([hi, lo]);
    return MC({skill:101, title:'More potential energy', prompt:'Which one has MORE potential energy?', choices:opts.map(x => x[0].toUpperCase() + x.slice(1)), answer:opts.indexOf(hi), layout:'big', why:`The higher one stores more energy. ${hi[0].toUpperCase() + hi.slice(1)} is higher.`});
  }
  if (t === 3){
    const pairs = [['a bike going 20 mph', 'the same bike going 5 mph'], ['a car speeding on the highway', 'the same car crawling in traffic'], ['a ball thrown fast', 'the same ball thrown slowly'], ['a runner sprinting', 'the same runner jogging'], ['a river rushing in a flood', 'the same river barely flowing']];
    const [fast, slow] = pick(pairs), opts = shuffle([fast, slow]);
    return MC({skill:101, title:'More kinetic energy', prompt:'Which one has MORE kinetic energy?', choices:opts.map(x => x[0].toUpperCase() + x.slice(1)), answer:opts.indexOf(fast), layout:'big', why:`Kinetic energy grows as motion increases. ${fast[0].toUpperCase() + fast.slice(1)} is moving faster.`});
  }
  if (t === 4){
    const hs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), L = 'ABCD', hi = hs.indexOf(Math.max(...hs)), lo = hs.indexOf(Math.min(...hs)), mostPE = Math.random() < .5;
    return MC({skill:101, title:'Roller coaster', fig:trackSVG(hs), prompt:mostPE ? 'Which point has the MOST potential energy?' : 'A cart is released from rest at the highest point and rolls with no friction. At which point is it moving fastest (the MOST kinetic energy)?', choices:L.split(''), answer:mostPE ? hi : lo, layout:'g2',
      why:mostPE ? `Point ${L[hi]} is the highest, so it stores the most potential energy.` : `Point ${L[lo]} is the lowest. The cart has traded the most potential energy for kinetic energy there, so it is fastest.`});
  }
  const down = Math.random() < .5;
  return shufMC({skill:101, title:'Trading energy', prompt:down ? 'A roller coaster cart rolls DOWN a hill. What happens to its energy?' : 'A cart is rolling UP a hill and slowing down. What happens to its energy?', layout:'big',
    why:down ? 'Going down, height (potential energy) drops and speed (kinetic energy) rises. Potential turns into kinetic.' : 'Going up, it slows down (less kinetic) and gains height (more potential). Kinetic turns into potential.'},
    down ? 'Potential energy goes down and kinetic energy goes up' : 'Kinetic energy goes down and potential energy goes up',
    down ? ['Potential energy goes up and kinetic energy goes up','Kinetic energy goes down and potential energy goes up','Both stay exactly the same'] : ['Kinetic energy goes up and potential energy goes down','Both go down to zero','Both stay exactly the same']);
}

/* 102 · name that form */
const DEFQ = {mechanical:'Energy of large-scale motion', sound:'Vibrations that travel as waves and cannot cross a vacuum', thermal:'Energy of moving particles. Faster particles mean hotter.', electrical:'Charge flowing around a circuit', radiant:'Light carried by electromagnetic waves', nuclear:'Stored in the nucleus of an atom', chemical:'Stored in particles of matter and released when they break apart', elastic:'Stored when an object is stretched or squeezed', gravitational:'Stored because of height above Earth, set by mass and distance'};
function sceneQ(k, scene){
  const opts = formOpts(k, 4);
  return MC({skill:102, title:'Name that form', prompt:`<b>${scene}.</b><br>Which form of energy is shown?`, choices:opts.map(fN), answer:opts.indexOf(k), layout:'g2', why:`${scene}: <b>${fN(k)}</b> energy. ${FORMS[k].def}`});
}
function gForm(){
  const t = pick([0, 0, 0, 1, 2, 3]);
  if (t === 0){ const k = pick(FORM_ORDER); return sceneQ(k, pick(SCENES[k])); }
  if (t === 1){
    const ks = sample(FORM_ORDER, 3);
    return {type:'rows', skill:102, title:'Name the forms', prompt:'Pick the form of energy shown in each example.', rows:ks.map(k => { const o = formOpts(k, 4); return {h:pick(SCENES[k]), opts:o.map(fN), a:o.indexOf(k)}; }), why:ks.map(k => `${fN(k)}: ${FORMS[k].def}`).join(' ')};
  }
  if (t === 2){
    const kin = Math.random() < .5, pool = FORM_ORDER.filter(k => FORMS[k].k === (kin ? 'K' : 'P')), other = FORM_ORDER.filter(k => FORMS[k].k === (kin ? 'P' : 'K')), right = pick(pool), opts = shuffle([right, ...sample(other, 3)]);
    return MC({skill:102, title:'Kinetic or potential form', prompt:`Which of these forms of energy is <b>${kin ? 'kinetic (moving)' : 'potential (stored)'}</b>?`, choices:opts.map(fN), answer:opts.indexOf(right), layout:'g2', why:`${fN(right)} energy is ${kin ? 'kinetic' : 'potential'}. ${FORMS[right].def}`});
  }
  const k = pick(FORM_ORDER), o = formOpts(k, 4);
  return MC({skill:102, title:'Which form?', prompt:`<b>“${DEFQ[k]}.”</b><br>Which form of energy is that?`, choices:o.map(fN), answer:o.indexOf(k), layout:'g2', why:`That describes <b>${fN(k)}</b> energy. ${FORMS[k].def}`});
}

/* 103 · energy facts */
const STORERS = {chemical:['A battery','Sugar','A slice of bread','Gasoline','A candy bar'], elastic:['A stretched rubber band','A compressed spring','A drawn bow','A bent diving board'], gravitational:['A book on a high shelf','A boulder on a cliff','A skier at the top of a hill','A diver on a platform']};
function gFact(){
  const t = pick([0, 0, 0, 1, 1, 2, 3]);
  if (t === 0){ const [p, r, w, why] = pick(FACTS); return shufMC({skill:103, title:'Energy fact', prompt:p, layout:'big', why}, r, w); }
  if (t === 1){
    const set = sample(TFS, 4);
    return {type:'rows', skill:103, title:'True or false', prompt:'Is each statement true or false?', rows:set.map(([x, v]) => ({h:x, opts:['✓ True', '✗ False'], a:v ? 0 : 1})), why:set.map(([, , w]) => w).join(' ')};
  }
  if (t === 2){
    const pool = ['nuclear', 'chemical', 'sound', 'thermal', 'elastic', 'radiant', 'electrical', 'mechanical'], ks = sample(pool, 3);
    return {type:'rows', skill:103, title:'Match it', prompt:'Match each description to its form of energy.', rows:ks.map(k => { const o = shuffle([k, ...sample(pool.filter(x => x !== k), 3)]); return {h:DEFQ[k], opts:o.map(fN), a:o.indexOf(k)}; }), why:ks.map(k => `${fN(k)}: ${DEFQ[k].toLowerCase()}.`).join(' ')};
  }
  const k = pick(Object.keys(STORERS)), right = sample(STORERS[k], 3), others = Object.keys(STORERS).filter(x => x !== k), wrong = [...sample(STORERS[others[0]], 2), ...sample(['Sunlight', 'A rolling ball', 'A ringing bell'], 1)];
  const all = shuffle([...right.map(x => [x, true]), ...wrong.map(x => [x, false])]);
  return {type:'multi', all:true, skill:103, title:'Choose all', prompt:`Which of these store <b>${k}</b> energy? Choose <b>all</b> that apply.`, choices:all.map(c => c[0]), correct:all.map((c, i) => c[1] ? i : -1).filter(i => i >= 0), pick:1,
    why:`${fN(k)} energy: ${FORMS[k].def} Examples: ${STORERS[k].slice(0, 3).join(', ').toLowerCase()}.`};
}

/* 104 · energy changes */
function convRows(c, extra){
  const ks = new Set([c.from, c.to]), pool = FORM_ORDER.filter(k => !ks.has(k)), mk5 = () => shuffle([c.from, c.to, ...sample(pool, 3)]);
  const a = mk5(), b = mk5();
  return {type:'rows', skill:104, title:'Before and after', prompt:`<b>${c.pic}</b> ${c.what}.<br>Which form of energy does it start with, and which does it finish with?${c.mid ? '<div class="hint">It may pass through another form on the way. Give the first and the last.</div>' : ''}`, rows:[{h:'Before', opts:a.map(fN), a:a.indexOf(c.from)}, {h:'After', opts:b.map(fN), a:b.indexOf(c.to)}], why:c.why + (extra || '')};
}
function gConv(){
  const t = pick([0, 0, 0, 1, 1, 2, 3]);
  if (t === 0) return convRows(pick(CONV));
  if (t === 1){
    const target = pick(CONV), others = shuffle(CONV.filter(c => c.from !== target.from || c.to !== target.to)), set = []; others.forEach(c => { if (set.length < 3 && !set.some(x => x.to === c.to || x.what === c.what) && !(c.from === target.from && c.to === target.to)) set.push(c); });
    const all = shuffle([target, ...set]);
    return MC({skill:104, title:'Which device?', prompt:`Which one changes <b>${fN(target.from).toLowerCase()}</b> energy into <b>${fN(target.to).toLowerCase()}</b> energy?`, choices:all.map(c => `${c.pic} ${c.what}`), answer:all.indexOf(target), layout:'big', why:target.why});
  }
  if (t === 2){
    const c = pick(CONV), right = pairTxt(c), wrongs = new Set();
    while (wrongs.size < 3){ const f = pick(FORM_ORDER), g2 = pick(FORM_ORDER), p = `${fN(f)} → ${fN(g2)}`; if (f !== g2 && p !== right && !(f === c.from && g2 === c.to) && !(c.mid && ((f === c.from && g2 === c.mid) || (f === c.mid && g2 === c.to)))) wrongs.add(p); }
    return shufMC({skill:104, title:'The change', prompt:`<b>${c.pic}</b> ${c.what}.<br>What is the main energy change?${c.mid ? '<div class="hint">First form to last form.</div>' : ''}`, layout:'g2', why:c.why}, right, [...wrongs]);
  }
  const c = pick(CONV.filter(x => x.mid)), items = [fN(c.from), fN(c.mid), fN(c.to)];
  return {type:'order', skill:104, title:'Put the changes in order', prompt:`<b>${c.pic}</b> ${c.what}.<br>Put the forms of energy in the order they happen.`, items, why:c.why};
}

/* 105 · read the graph */
const DATASETS = [
  {title:'Chemical energy in snacks', unit:'Calories', lab:'Calories', items:[['Carrot', 25], ['Egg', 70], ['Apple', 95], ['Banana', 105], ['Cookie', 150], ['Granola bar', 190], ['Pizza slice', 285], ['Burger', 300], ['Fries', 365]]},
  {title:'Electricity used by home devices', unit:'watts', lab:'watts', items:[['LED bulb', 10], ['Laptop', 50], ['TV', 100], ['Fridge', 150], ['Washer', 500], ['Toaster', 1000], ['Heater', 1500], ['Hair dryer', 1800]]}
];
function pickData(ds){ const d = ds || pick(DATASETS), items = sample(d.items, 7).map(([n, v]) => ({n, v})).sort((a, b) => a.v - b.v); return {d, items}; }
/* a threshold that sits clearly between two sorted values */
function pickT(items, j){
  const lo = items[j - 1].v, hi = items[j].v, mid = (lo + hi) / 2; let T = mid;
  for (const step of [100, 50, 25, 10, 5]){ const c = Math.round(mid / step) * step; if (c > lo && c < hi){ T = c; break; } }
  return Math.round(T);
}
const cntAbove = (items, T) => items.filter(i => i.v > T).length;
function barClaimQ(D, T){
  const items = D.items, u = D.d.unit, c = cntAbove(items, T), agree = c >= 4, v = agree ? 'Agree' : 'Disagree', v2 = agree ? 'Disagree' : 'Agree';
  const c2 = agree ? (c < 7 ? c + 1 : c - 1) : (c > 0 ? c - 1 : c + 1), pt = v2 === 'Agree' ? items[items.length - 1] : items[0];
  const right = `${v}. ${c} of the 7 are above ${comma(T)} ${u}.`, ws = [`${v2}. ${c} of the 7 are above ${comma(T)} ${u}.`, `${v}. ${c2} of the 7 are above ${comma(T)} ${u}.`, `${v2}. The ${pt.n} bar is ${comma(pt.v)}, which is ${pt.v > T ? 'above' : 'below'} ${comma(T)}.`];
  return shufMC({skill:105, title:'Agree or disagree?', fig:barSVG(items, {unit:u, T}), prompt:`<b>${D.d.title}</b><br>A student claims: “Most of these are above ${comma(T)} ${u}.” Do you agree? Check the whole graph, not just one bar.`, layout:'big',
    why:`Count the bars taller than the dashed ${comma(T)} line: ${c} of 7. “Most” means more than half (4 or more), so ${agree ? 'the claim is true' : 'the claim is false'}. One bar alone is not enough evidence.`}, right, ws);
}
function barEvidenceQ(D, T){
  const items = D.items, u = D.d.unit, c = cntAbove(items, T), agree = c >= 4, ok = items.map((i, k) => (i.v > T) === agree ? k : -1).filter(k => k >= 0);
  return {type:'multi', skill:105, title:'Cite evidence', fig:barSVG(items, {unit:u}), prompt:`<b>${D.d.title}</b><br>Claim: “Most of these are above ${comma(T)} ${u}.” ${agree ? 'That claim is true.' : 'That claim is false.'}<br>Tap <b>TWO</b> bars that ${agree ? 'back it up' : 'show it is wrong'}.`, choices:items.map(i => `${i.n} · ${comma(i.v)}`), correct:ok, pick:2,
    why:`${agree ? 'Bars above' : 'Bars below'} ${comma(T)} ${u} ${agree ? 'support' : 'disprove'} the claim: ${ok.map(k => `${items[k].n} (${comma(items[k].v)})`).join(', ')}. Cite two data points.`};
}
function barCountQ(D, T){
  const items = D.items, u = D.d.unit, c = cntAbove(items, T);
  return {type:'num', skill:105, title:'Count the bars', fig:barSVG(items, {unit:u, T}), prompt:`<b>${D.d.title}</b><br>How many bars are taller than the dashed line at ${comma(T)} ${u}?`, blanks:[{answer:c, show:String(c), post:'bars'}], why:`Count each bar that reaches above ${comma(T)}: <b>${c}</b>.`};
}
function barDiffQ(D, a, b){
  const items = D.items, u = D.d.unit, A = items[a], B = items[b], hiI = A.v > B.v ? A : B, loI = A.v > B.v ? B : A;
  return {type:'num', skill:105, title:'Compare bars', fig:barSVG(items, {unit:u}), prompt:`<b>${D.d.title}</b><br>How many more ${u} does <b>${hiI.n}</b> have than <b>${loI.n}</b>?`, blanks:[{answer:hiI.v - loI.v, show:String(hiI.v - loI.v), post:u}], why:`${comma(hiI.v)} − ${comma(loI.v)} = <b>${comma(hiI.v - loI.v)}</b> ${u}.`};
}
function lineReadQ(E, k, t, which){
  const v = which === 'PE' ? peAt(E, k, t) : keAt(E, k, t);
  return {type:'num', skill:105, title:'Read the line', fig:lineSVG(E, k), prompt:`An object falls and its energy is graphed. At <b>${t} seconds</b>, how much <b>${which === 'PE' ? 'potential' : 'kinetic'} energy (${which})</b> does it have?<div class="hint">${which === 'PE' ? 'Solid line' : 'Dashed line'}. Read straight up from ${t} on the bottom.</div>`, blanks:[{answer:v, show:String(v), post:'J'}], why:`At ${t} s, the ${which === 'PE' ? 'solid' : 'dashed'} line is at <b>${v} J</b>.`};
}
function lineTotalQ(E, k){
  return {type:'num', skill:105, title:'Total energy', fig:lineSVG(E, k), prompt:'Add the PE and KE at <b>any</b> time on the graph. What is the total energy?', blanks:[{answer:E, show:String(E), post:'J'}], why:`At 0 s: ${E} + 0. At 4 s: 0 + ${E}. The total is always <b>${E} J</b>. Energy changes form, but it is not lost.`};
}
function linePatternQ(E, k){
  const right = `PE goes down and KE goes up. The total stays ${E} J.`, wrongs = ['PE and KE both go up.', 'PE goes up and KE goes down.', `PE and KE both stay the same at ${E / 2} J.`];
  return shufMC({skill:105, title:'Pattern', fig:lineSVG(E, k), prompt:'Which statement matches the graph of the falling object?', layout:'big', why:'As the object falls, its height (PE) drops and its speed (KE) rises. Potential energy is changing into kinetic energy, and the total does not change.'}, right, wrongs);
}
function gGraph(){
  const t = pick([0, 1, 1, 2, 3, 4, 5, 6]), E = pick([32, 48, 64, 80, 96]), k = E / 16;
  if (t >= 4){
    if (t === 4) return lineReadQ(E, k, rnd(1, 3), pick(['PE', 'KE']));
    if (t === 5) return pick([() => lineTotalQ(E, k), () => linePatternQ(E, k)])();
    return linePatternQ(E, k);
  }
  const D = pickData(), j = rnd(1, 6), T = pickT(D.items, j);
  if (t === 0) return barClaimQ(D, T);
  if (t === 1) return barEvidenceQ(D, T);
  if (t === 2) return barCountQ(D, T);
  const a = rnd(0, 6); let b = rnd(0, 6); while (b === a) b = rnd(0, 6);
  return barDiffQ(D, a, b);
}
Object.assign(GENS, {101:gKP, 102:gForm, 103:gFact, 104:gConv, 105:gGraph});
const buildBossE = () => [gKP(), gKP(), gKP(), gForm(), gForm(), gForm(), gFact(), gFact(), gFact(), gConv(), gConv(), gConv(), gGraph(), gGraph(), gGraph()];

/* ----- study guide: Tue, Wed, Thu starters and the Types of Energy notes ----- */
const formQ = (no, lab, k, scene, why) => g(no, lab, Object.assign(sceneQ(k, scene), {why}));
const FIX = {items:[['Carrot', 25], ['Egg', 70], ['Apple', 95], ['Banana', 105], ['Granola bar', 190], ['Pizza slice', 285], ['Burger', 300]].map(([n, v]) => ({n, v})), d:DATASETS[0]};
const kpRows = (rows, why) => ({type:'rows', skill:101, title:'Kinetic or potential', prompt:'Is each energy kinetic (moving) or potential (stored)?', rows:rows.map(([h, a]) => ({h, opts:KPO.slice(), a})), why});
const GUIDE_E = [
  /* Tuesday: forms of energy */
  formQ(1, 'Tuesday A', 'mechanical', 'A soccer ball rolling across the field', 'The ball is moving, so this is <b>mechanical</b> energy, a kind of kinetic energy.'),
  formQ(2, 'Tuesday B', 'elastic', 'A stretched rubber band held still', 'It is not moving, but it is stretched. That is stored <b>elastic</b> energy, a kind of potential energy.'),
  formQ(3, 'Tuesday C', 'radiant', 'Light traveling from the Sun to Earth', 'Light is carried by electromagnetic waves. That is <b>radiant</b> (solar) energy.'),
  g(4, 'Tuesday bonus', MC({skill:101, title:'Explain how you know', prompt:'<b>Bonus: explain how you know.</b><br>Why does a stretched rubber band held still have <b>potential</b> energy?', choices:['It is not moving, but it stores energy that can be released', 'It is moving very fast', 'It is giving off light', 'It has no energy at all while it is still'], answer:0, layout:'big', why:'Potential energy is stored energy. The stretched band is still, but it can snap back and move. Energy waiting to be released is potential.'})),
  g(5, 'Tuesday A–C', kpRows([['A. A soccer ball rolling across the field', 0], ['B. A stretched rubber band held still', 1], ['C. Light traveling from the Sun to Earth', 0]], 'The rolling ball and the light are kinetic (moving). The held rubber band is potential (stored).')),
  /* Wednesday: graph analysis, with energy graphs */
  g(6, 'Wednesday #1', barClaimQ(FIX, 150)),
  g(7, 'Wednesday #2', barEvidenceQ(FIX, 150)),
  g(8, 'Wednesday #3', barCountQ(FIX, 150)),
  g(9, 'Wednesday #4', lineReadQ(64, 4, 2, 'KE')),
  /* Thursday: energy conversions, six pairs */
  g(10, 'Thursday pair 1', convRows(convById('apple'))), g(11, 'Thursday pair 2', convRows(convById('flash'))), g(12, 'Thursday pair 3', convRows(convById('lamp'))),
  g(13, 'Thursday pair 4', convRows(convById('car'))), g(14, 'Thursday pair 5', convRows(convById('plant'))), g(15, 'Thursday pair 6', convRows(convById('toaster'))),
  /* Types of Energy notes */
  g(16, 'Notes #1', MC({skill:103, title:'What is energy?', prompt:'Energy is…', choices:['the ability to do work or cause change', 'anything that is heavy', 'only the heat from the Sun', 'something that is used up forever'], answer:0, layout:'big', why:'Energy is the ability to do work or cause change. If something is moving or can move, it has energy.'})),
  g(17, 'Notes #2', MC({skill:103, title:'Units', prompt:'Energy is measured in…', choices:['Joules (J)', 'Newtons (N)', 'Meters (m)', 'Degrees (°)'], answer:0, layout:'g2', why:'The unit of energy is the Joule (J).'})),
  g(18, 'Notes #3', kpRows([['Sound', 0], ['Thermal (heat)', 0], ['Nuclear', 1], ['Chemical', 1], ['Elastic', 1], ['Wind', 0]], 'Kinetic forms from the slides: sound, thermal, electrical, solar (radiant) and wind. Potential forms: nuclear, chemical, elastic and gravitational.')),
  g(19, 'Notes #4', MC({skill:103, title:'Sound', prompt:'Which statement about sound energy is true?', choices:['It cannot travel through a vacuum', 'It travels fastest through empty space', 'It is a form of potential energy', 'It is stored in the nucleus'], answer:0, layout:'big', why:'Sound energy is kinetic. It needs matter to vibrate, so it cannot travel through a vacuum.'})),
  g(20, 'Notes #5', MC({skill:103, title:'Thermal', prompt:'When the temperature goes up, the particles in a substance…', choices:['move faster', 'move slower', 'stop moving', 'turn into light'], answer:0, layout:'g2', why:'Thermal energy is the motion of particles. They move faster as the temperature goes up.'})),
  g(21, 'Notes #6', {type:'multi', all:true, skill:103, title:'Choose all', prompt:'Which store <b>chemical</b> energy? Choose <b>all</b> that apply.', choices:['A battery', 'Sugar', 'A stretched rubber band', 'Food', 'Sunlight', 'A boulder on a cliff'], correct:[0, 1, 3], pick:1, why:'Chemical energy is stored in particles of matter: batteries, sugar and food. The rubber band is elastic, the boulder is gravitational, and sunlight is radiant.'}),
  g(22, 'Notes #7', MC({skill:103, title:'Nuclear', prompt:'Nuclear energy is stored…', choices:['in the nucleus of an atom', 'in a stretched spring', 'in moving air', 'in flowing charge'], answer:0, layout:'g2', why:'Nuclear energy is stored in the nucleus, between the protons and neutrons. It is released when atoms are broken apart or combined.'})),
  g(23, 'Notes #8', MC({skill:103, title:'Elastic', prompt:'If you stretch a rubber band farther, its elastic energy…', choices:['increases', 'decreases', 'stays the same', 'turns into sound'], answer:0, layout:'g2', why:'More stretch or compression means more stored elastic energy.'})),
  g(24, 'Notes #9', MC({skill:103, title:'Gravitational', prompt:'Gravitational energy depends on an object’s…', choices:['mass and distance from Earth', 'color and shape', 'temperature only', 'sound'], answer:0, layout:'g2', why:'Gravitational energy is set by mass and height (distance from Earth).'})),
  g(25, 'Notes #10', MC({skill:103, title:'Sources', prompt:'Most of the energy we use on Earth originally came from…', choices:['the Sun', 'the Moon', 'the wind', 'batteries'], answer:0, layout:'g2', why:'Most energy we use was once solar energy. Plants store it as chemical energy in sugars.'})),
  g(26, 'Notes #11', {type:'rows', skill:102, title:'Match it', prompt:'Match each description to its form of energy.', rows:[['Energy in motion, like a kicked soccer ball', 'mechanical', ['mechanical', 'chemical', 'nuclear', 'sound']], ['Energy of flowing charge in a circuit', 'electrical', ['thermal', 'electrical', 'radiant', 'elastic']], ['Light carried by electromagnetic waves', 'radiant', ['nuclear', 'radiant', 'gravitational', 'electrical']]].map(([h, a, o]) => ({h, opts:o.map(fN), a:o.indexOf(a)})), why:'Mechanical: motion. Electrical: charge flowing in a circuit. Radiant (solar): light carried by electromagnetic waves.'})
];
const PARTS_E = [['Tue', 'Tuesday · Forms of Energy', 1, 5, 'Science starter A, B and C'], ['Wed', 'Wednesday · Graph Analysis', 6, 9, 'Starter, with energy graphs'], ['Thu', 'Thursday · Energy Transformations', 10, 15, 'Starter, six before and after pairs'], ['Notes', 'Types of Energy notes', 16, 26, 'From the class slides']];
