/* ---------- WEEK 16 · SPIRAL REVIEW (homework sheets 2.6A and 2.6B) ---------- */
const UNITS_W = {w:'Numbers & Patterns', x:'Graphs & Shapes', d:'Operations'};
const SKILLS_W = [
  [24,'w','Greater, Less or Equal','⚖️'], [25,'w','Spot It on the Line','📍'], [26,'w','Patterns & Properties','🔁'],
  [27,'x','Graphs & Predictions','📈'], [28,'x','Area, Moves & Scale','📐'],
  [29,'d','Facts & Decimal Math','🧮'], [30,'d','Fractions & Trips','🎀']
].map(([id,u,n,e]) => ({id,u,n,e}));
addSkills(SKILLS_W);

const half = (n, d) => ({t:fr(n, d), v:n / d});
const dec = v => ({t:String(v), v});
const wnum = () => { const k = rnd(0, 2); if (k === 0){ const d = pick([2, 3, 4, 5, 8, 10]); return half(rnd(1, d * 2 - 1), d); } return dec(k === 1 ? rnd(5, 199) / 100 : rnd(1, 19) / 10); };
const same = (a, b) => Math.abs(a - b) < 1e-9;

/* 24 · compare: greater than 1, order decimals, closest to 0 · ½ · 1, and <, =, > */
function gCmp(){
  const t = rnd(0, 3);
  if (t === 0){
    const seen = new Set(), list = []; const add = (n, d) => { const k = n + '/' + d; if (!seen.has(k) && !same(n / d, list.find(x => same(x.v, n / d))?.v ?? -1)){ seen.add(k); list.push({n, d, v:n / d}); return true; } return false; };
    const ds = [2, 3, 4, 5, 8, 10], bigN = rnd(2, 3);
    let g = 0; while (g < 60 && list.filter(x => x.v > 1).length < bigN){ const d = pick(ds); add(rnd(d + 1, d * 2 + 2), d); g++; }
    if (Math.random() < .6){ const d = pick([4, 5, 8, 10]); add(d, d); }
    g = 0; while (g < 80 && list.length < 6){ const d = pick(ds); add(rnd(1, d - 1), d); g++; }
    const L = shuffle(list);
    return {type:'multi', all:true, skill:24, title:'Greater than 1?', prompt:'Which fractions are <b>greater than 1</b>? Choose <b>all</b> that apply.', choices:L.map(x => fr(x.n, x.d)), correct:L.map((x, i) => x.v > 1 ? i : -1).filter(i => i >= 0), pick:1,
      why:'A fraction is greater than 1 when the top is bigger than the bottom. When the top equals the bottom (like 8/8) it equals exactly 1, which is <b>not</b> greater than 1.'};
  }
  if (t === 1){
    const pool = ['1.1', '1.11', '1.011', '1.101', '1.45', '1.54', '1.4', '1.04', '1.404', '1.5'], items = sample(pool, 5).sort((a, b) => parseFloat(a) - parseFloat(b));
    return {type:'order', skill:24, title:'Order the decimals', prompt:'Put the numbers in order from <b>least to greatest</b>.', items, why:'Line up the decimal points and fill in zeros: ' + items.map(s => s.padEnd(5, '0')).join(' < ') + '. Then compare place by place from the left.'};
  }
  if (t === 2){
    let a, b, v; do { a = rnd(12, 39) / 10; b = rnd(1, 29) / 10; v = Math.round((a - b) * 100) / 100; } while (v < 0 || v > 1.4 || Math.abs(v - .25) < .06 || Math.abs(v - .75) < .06);
    const ans = v < .25 ? 0 : v < .75 ? 1 : 2;
    return MC({skill:24, title:'Closest to…', prompt:`Is ${a} − ${b} closest to <b>0</b>, <b>½</b> or <b>1</b>?`, choices:['0', '1/2', '1'], answer:ans, layout:'big', why:`${a} − ${b} = ${N(v)}. That is closest to <b>${['0', '½', '1'][ans]}</b>.`});
  }
  let A = wnum(), B = wnum(); if (Math.random() < .2){ const d = pick([2, 4, 5, 10]), n = rnd(1, d - 1); A = half(n, d); B = dec(n / d); }
  const s = same(A.v, B.v) ? 1 : A.v < B.v ? 0 : 2;
  return MC({skill:24, title:'Compare', prompt:`<span class="exs">${A.t} <b>?</b> ${B.t}</span>`, choices:['<', '=', '>'], answer:s, layout:'big', why:`Turn both into decimals: ${N(Math.round(A.v * 1000) / 1000)} and ${N(Math.round(B.v * 1000) / 1000)}. So the sign is <b>${['<', '=', '>'][s]}</b>.`});
}
/* 25 · spot a number on a 0 to 1 line */
const LOCP = [half(1, 10), dec(.45), half(2, 3), dec(.85), half(1, 4), half(3, 5), dec(.7), half(1, 2), half(4, 5), dec(.3), half(1, 3), dec(.05)];
const lineFig = pts => nline({min:0, max:1, tick:.1, lab:.1, fs:9.5, pts});
function gLoc(){
  if (Math.random() < .5){
    const t = pick(LOCP), others = sample(LOCP.filter(x => Math.abs(x.v - t.v) > .09), 3), all = shuffle([t, ...others]);
    return {type:'mc', skill:25, title:'What is the point?', fig:lineFig([{x:t.v, t:'●', c:'var(--x)'}]), prompt:'Which number is marked on the line?', choices:all.map(x => x.t), answer:all.indexOf(t), layout:'g2', why:`Each tick is 0.1. Turn fractions into decimals to match: the point sits at <b>${N(Math.round(t.v * 100) / 100)}</b> (${t.t.includes('<') ? 'the fraction ' : ''}${t.t}).`};
  }
  let pool = [], g = 0; while (pool.length < 4 && g < 80){ const c = pick(LOCP); if (pool.every(x => Math.abs(x.v - c.v) > .09)) pool.push(c); g++; }
  const L = 'ABCD', t = rnd(0, 3);
  return {type:'mc', skill:25, title:'Which letter?', fig:lineFig(pool.map((x, i) => ({x:x.v, t:L[i], c:'var(--x)'}))), prompt:`Which letter is at <b>${pool[t].t}</b>?`, choices:L.split(''), answer:t, layout:'g2', why:`${pool[t].t} = ${N(Math.round(pool[t].v * 100) / 100)}. Find that spot between the ticks (each tick is 0.1).`};
}
/* 26 · patterns, tables, properties, squares */
const PROPS = [['Associative', 'Regrouping with parentheses does not change the answer.'], ['Commutative', 'Changing the order does not change the answer.'], ['Distributive', 'Multiply the outside number by each number inside the parentheses.'], ['Identity', 'Adding 0 or multiplying by 1 changes nothing.']];
function gPat(){
  const t = rnd(0, 3);
  if (t === 0){
    const mul = Math.random() < .6, a = mul ? rnd(2, 5) : rnd(3, 12), r = mul ? rnd(2, 3) : rnd(3, 9), seq = [a]; for (let i = 1; i < 4; i++) seq.push(mul ? seq[i - 1] * r : seq[i - 1] + r);
    const nxt = mul ? seq[3] * r : seq[3] + r, rule = mul ? '× ' + r : '+ ' + r;
    if (Math.random() < .5) return NUM({skill:26, title:'Next in the pattern', prompt:`${seq.join(', ')}, …<br>What number comes next?`, why:`The rule is <b>${rule}</b>. ${seq[3]} ${rule} = <b>${nxt}</b>.`}, mk(Q(nxt), 'i'));
    const right = mul ? `Multiply by ${r}` : `Add ${r}`, cand = mul ? [`Add ${seq[1] - seq[0]}`, `Multiply by ${r + 1}`, `Add ${r}`, `Add ${r + 1}`] : [`Multiply by ${r}`, `Add ${r + 1}`, `Multiply by ${r + 1}`, `Add ${r - 1}`];
    return shufMC({skill:26, title:'Find the rule', prompt:`${seq.join(', ')}, …<br>What is the rule?`, layout:'g2', why:`Compare neighbors: ${seq[0]} to ${seq[1]} is <b>${rule}</b>, and the next jump matches.`}, right, [...new Set(cand)].filter(x => x !== right).slice(0, 3));
  }
  if (t === 1){
    const k = rnd(3, 12), pool = [2, 4, 6, 8, 12, 14], n = pick([3, 5, 7, 9, 10, 11, 15]);
    return NUM({skill:26, ctx:`<div class="exs">${pool.slice(0, 4).map(x => `${x} lawns → $${x * k}`).join('<br>')}</div>`, title:'Rate table', prompt:`Each lawn pays the same. How many dollars for <b>${n} lawns</b>?`, why:`Find the rate: $${2 * k} ÷ 2 lawns = $${k} per lawn. Then ${n} × ${k} = <b>$${n * k}</b>.`}, mk(Q(n * k), 'i'), {pre:'$'});
  }
  if (t === 2){
    const a = rnd(3, 19), b = rnd(3, 19), c = rnd(2, 9), i = rnd(0, 3), mulop = Math.random() < .5, op = mulop ? '×' : '+';
    const ex = [`(${a} ${op} ${b}) ${op} ${c} = ${a} ${op} (${b} ${op} ${c})`, `${a} ${op} ${b} = ${b} ${op} ${a}`, `${c} × (${a} + ${b}) = ${c} × ${a} + ${c} × ${b}`, mulop ? `${a} × 1 = ${a}` : `${a} + 0 = ${a}`][i];
    return shufMC({skill:26, title:'Name the property', prompt:`Which property is shown?<br><span class="exs">${ex}</span>`, layout:'g2', why:`<b>${PROPS[i][0]}</b>: ${PROPS[i][1]}`}, PROPS[i][0], PROPS.filter((_, j) => j !== i).map(p => p[0]));
  }
  const k = pick([2, 3, 5]), sq = [4, 9, 16, 25, 36, 49].filter(x => x % k === 0), bad = [...[12, 18, 27, 30, 24, 10, 15, 20, 33].filter(x => x % k === 0), ...[1, 4, 9, 16, 25, 36, 49].filter(x => x % k !== 0)];
  const L = shuffle([...sq, ...sample(bad, 6 - sq.length)]);
  return {type:'multi', all:true, skill:26, title:'Squares that fit', prompt:`Which are <b>perfect squares</b> that are also <b>divisible by ${k}</b>? Choose <b>all</b> that apply.`, choices:L.map(String), correct:L.map((x, i) => sq.includes(x) ? i : -1).filter(i => i >= 0), pick:1, why:`Squares under 50: 1, 4, 9, 16, 25, 36, 49. The ones you can divide by ${k}: <b>${sq.join(' and ')}</b>.`};
}
/* 27 · graphs: read, compare, predict */
const lgSvg = (vals, labs) => {
  const W = 320, H = 150, l = 38, r = 12, t = 14, b = 26, max = Math.ceil(Math.max(...vals) / 50) * 50 || 50, X = i => l + i * (W - l - r) / (labs.length - 1), Y = v => t + (H - t - b) * (1 - v / max);
  let s = `<rect width="${W}" height="${H}" rx="10" fill="var(--surf)"/>`;
  [0, .5, 1].forEach(k => { const y = Y(max * k).toFixed(1); s += `<line x1="${l}" x2="${W - r}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${l - 5}" y="${(+y + 4).toFixed(1)}" font-size="10" text-anchor="end" fill="var(--mut)">$${max * k}</text>`; });
  s += `<polyline points="${vals.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" stroke="var(--w)" stroke-width="3" stroke-linejoin="round"/>`;
  vals.forEach((v, i) => { s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4.5" fill="var(--w)" stroke="var(--surf)" stroke-width="1.5"/><text x="${X(i).toFixed(1)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="var(--ink)">${labs[i]}</text>`; });
  return `<svg class="fx" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line graph of heating bills: ${labs.map((m, i) => m + ' $' + vals[i]).join(', ')}">${s}</svg>`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const billData = () => { const v = [rnd(120, 160), rnd(110, 150), rnd(130, 158), rnd(88, 125), rnd(40, 70), rnd(15, 30)]; return v.map(x => x + (Math.random() < .5 ? .5 : 0)); };
function gGraph(){
  const v = billData(), fig = lgSvg(v, MONTHS), t = rnd(0, 2), $$ = x => '$' + N(x);
  if (t === 0){ const mx = v.indexOf(Math.max(...v)); return shufMC({skill:27, fig, title:'Read the graph', prompt:'Which month had the <b>highest</b> heating bill?', layout:'g2', why:`The highest point is <b>${MONTHS[mx]}</b> at ${$$(v[mx])}.`}, MONTHS[mx], sample(MONTHS.filter((_, i) => i !== mx), 3)); }
  if (t === 1){ let best = 0, bi = 0; for (let i = 1; i < 6; i++) if (v[i - 1] - v[i] > best){ best = v[i - 1] - v[i]; bi = i; } const lab = i => `${MONTHS[i - 1]} → ${MONTHS[i]}`, others = [1, 2, 3, 4, 5].filter(i => i !== bi);
    return shufMC({skill:27, fig, title:'Biggest drop', prompt:'Between which two months did the bill <b>drop the most</b>?', layout:'g2', why:`${lab(bi)}: ${$$(v[bi - 1])} down to ${$$(v[bi])}, a drop of ${$$(Math.round(best * 100) / 100)}.`}, lab(bi), sample(others, 3).map(lab)); }
  const last = v[5], ch = shuffle([$$(last), $$(last * 2), $$(v[0]), '$0']);
  return {type:'mc', skill:27, fig, title:'Predict', prompt:'Summer is here and nobody needs the heater. What will the bill for <b>July</b> most likely be?', choices:ch, answer:ch.indexOf($$(last)), layout:'g2', why:`The line fell and then leveled off at the bottom, so July stays near June: about <b>${$$(last)}</b>.`};
}
/* 28 · area, perimeter, moves, similar triangles */
const MOVES = [['Slide', 'Every point moves the same distance in the same direction.'], ['Flip', 'The figure becomes a mirror image across a line.'], ['Turn', 'The figure spins around a point.']];
function gShape(){
  const t = rnd(0, 3);
  if (t === 0){ const l = rnd(6, 16), w = rnd(5, 15); return NUM({skill:28, title:'Carpet', prompt:`A room is ${l} ft by ${w} ft. How many <b>square feet</b> of carpet cover the floor?`, why:`Area = length × width = ${l} × ${w} = <b>${l * w} ft²</b>.`}, mk(Q(l * w), 'i'), {post:'ft²'}); }
  if (t === 1){ const b = 2 * rnd(2, 7), hh = rnd(2, 8), s1 = rnd(3, 9), s2 = rnd(4, 18) + .5, peri = Math.round((s1 + s2 + b) * 10) / 10, ar = b * hh / 2, wantArea = Math.random() < .5;
    return NUM({skill:28, ctx:`<div class="exs">sides ${s1}, ${N(s2)} and ${b} mm<br>height to the ${b} mm side: ${hh} mm</div>`, title:'Triangle', prompt:wantArea ? 'Find the <b>area</b> in square millimeters.' : 'Find the <b>perimeter</b> in millimeters.', why:wantArea ? `Area = ½ × base × height = ½ × ${b} × ${hh} = <b>${ar} mm²</b>.` : `Add all three sides: ${s1} + ${N(s2)} + ${b} = <b>${N(peri)} mm</b>.`}, mk(Q(Math.round((wantArea ? ar : peri) * 10), 10), wantArea ? 'i' : 'd'), {post:wantArea ? 'mm²' : 'mm'}); }
  if (t === 2){ const i = rnd(0, 2); return shufMC({skill:28, title:'Slide, flip or turn?', prompt:`Which single move is this?<br><b>${MOVES[i][1]}</b>`, layout:'g2', why:`<b>${MOVES[i][0]}</b>: ${MOVES[i][1]}`}, MOVES[i][0], MOVES.filter((_, j) => j !== i).map(m => m[0])); }
  const a = rnd(2, 6), b = a + rnd(1, 3), k = rnd(2, 5);
  return NUM({skill:28, title:'Similar triangles', ctx:`<div class="exs">small triangle: sides ${a} km and ${b} km<br>big triangle: the side matching ${b} is ${k * b} km</div>`, prompt:`Similar triangles have the same shape. How long is the big triangle’s side that matches ${a} km?`, why:`${k * b} ÷ ${b} = ${k}, so everything is <b>${k} times</b> bigger. ${a} × ${k} = <b>${a * k} km</b>.`}, mk(Q(a * k), 'i'), {post:'km'});
}
/* 29 · facts and decimal math */
function gFacts(){
  const t = rnd(0, 5);
  if (t === 0){ const L = Array.from({length:4}, () => { const b = rnd(3, 9), a = rnd(b + 3, 20); return {a, b}; }); return {type:'num', skill:29, title:'Subtraction facts', prompt:'Subtract.', blanks:L.map(x => ({label:`${x.a} − ${x.b} =`, answer:x.a - x.b, show:String(x.a - x.b)})), why:'Think of the missing addend: ' + L.map(x => `${x.b} + ${x.a - x.b} = ${x.a}`).join(', ') + '.'}; }
  if (t === 1){ const L = Array.from({length:4}, () => { const b = rnd(2, 10), q = rnd(2, 9); return {a:b * q, b, q}; }); return {type:'num', skill:29, title:'Division facts', prompt:'Divide.', blanks:L.map(x => ({label:`${x.a} ÷ ${x.b} =`, answer:x.q, show:String(x.q)})), why:'Think of the multiplication fact: ' + L.map(x => `${x.b} × ${x.q} = ${x.a}`).join(', ') + '.'}; }
  if (t === 2){ const add = Math.random() < .5, a = rnd(2000, 9999) / 100, b = rnd(1000, Math.round(a * 100 - 100)) / 100, v = Math.round((add ? a + b : a - b) * 100); return NUM({skill:29, title:'Decimals', prompt:`${N(a)} ${add ? '+' : '−'} ${N(b)} = ?`, why:`Line up the decimal points, then ${add ? 'add' : 'subtract'} column by column: <b>${N(v / 100)}</b>.`}, mk(Q(v, 100), 'd')); }
  if (t === 3){ const a = rnd(12, 98), b = rnd(12, 98); return NUM({skill:29, title:'Multiply', prompt:`${a} × ${b} = ?`, why:`${a} × ${b % 10} = ${a * (b % 10)}, and ${a} × ${b - b % 10} = ${a * (b - b % 10)}. Add: <b>${a * b}</b>.`}, mk(Q(a * b), 'i')); }
  if (t === 4){ const b = rnd(3, 9), q = rnd(20, 140); return NUM({skill:29, title:'Divide', prompt:`${b * q} ÷ ${b} = ?`, why:`${b} × ${q} = ${b * q}, so the answer is <b>${q}</b>.`}, mk(Q(q), 'i')); }
  let a, b; do { a = rnd(100, 499) / 10; b = rnd(100, 499) / 10; } while (Math.abs(a % 1 - .5) < .06 || Math.abs(b % 1 - .5) < .06);
  return NUM({skill:29, title:'Estimate', prompt:`Round each number to a whole number, then add to <b>estimate</b>.<br><span class="exs">${N(a)} + ${N(b)}</span>`, why:`${N(a)} ≈ ${Math.round(a)} and ${N(b)} ≈ ${Math.round(b)}. ${Math.round(a)} + ${Math.round(b)} = <b>${Math.round(a) + Math.round(b)}</b>.`}, mk(Q(Math.round(a) + Math.round(b)), 'i'));
}
/* 30 · fractions and round trips */
function gFrac(){
  const t = rnd(0, 2);
  if (t === 0){ const d = pick([8, 10, 12]), a = rnd(Math.ceil(d / 2) + 1, d - 1), b = rnd(d - a + 1, d - 1), s = Q(a + b, d); return NUM({skill:30, title:'Add fractions', prompt:`${fr(a, d)} + ${fr(b, d)} = ?`, why:`Same bottom, so add the tops: ${fr(a + b, d)}. Simplify: <b>${mixed(s)}</b>.`}, mk(s, 'f')); }
  if (t === 1){ const [d1, d2] = pick([[4, 3], [2, 3], [4, 6], [3, 4], [2, 5]]), w1 = rnd(5, 14), w2 = rnd(4, 11), n1 = rnd(1, d1 - 1), n2 = rnd(1, d2 - 1), L = lcm(d1, d2), tot = Q(((w1 + w2) * L + n1 * L / d1 + n2 * L / d2), L);
    return NUM({skill:30, title:'Ribbon', prompt:`Mia has ${w1}${fr(n1, d1)} yards of red ribbon and ${w2}${fr(n2, d2)} yards of blue ribbon. How many yards in all?`, why:`Common bottom ${L}: ${fr(n1 * L / d1, L)} + ${fr(n2 * L / d2, L)}. Add the whole numbers, add the fractions, and regroup if needed: <b>${mixed(tot)}</b> yards.`}, mk(tot, 'f'), {post:'yd'}); }
  const one = rnd(150, 900) / 10;
  return NUM({skill:30, title:'Round trip', prompt:`A trip is ${N(one)} miles one way. How many miles is the <b>round trip</b>?`, why:`A round trip goes there <b>and</b> back: 2 × ${N(one)} = <b>${N(one * 2)} miles</b>.`}, mk(Q(Math.round(one * 20), 10), 'd'), {post:'mi'});
}
Object.assign(GENS, {24:gCmp, 25:gLoc, 26:gPat, 27:gGraph, 28:gShape, 29:gFacts, 30:gFrac});
const buildBossW = () => { const ids = [24, 25, 26, 27, 28, 29, 30]; return shuffle([...ids, ...ids, pick(ids)]).map(id => GENS[id]()); };

/* ---------- study guide: homework sheets 2.6A and 2.6B in order ---------- */
const wn = (no, lab, skill, title, prompt, x, why, extra) => g(no, lab, NUM({skill, title, prompt, why}, x, extra || null));
const WFIG = nline({min:0, max:1, tick:.1, lab:.1, fs:9.5, pts:[{x:2 / 3, t:'A', c:'var(--x)'}, {x:.1, t:'B', c:'var(--x)'}, {x:.85, t:'C', c:'var(--x)'}, {x:.45, t:'D', c:'var(--x)'}]});
const BILLS = [149, 132.5, 156, 125, 60, 25];
const GUIDE_W = [
  g(1, 'Sheet A #1', {type:'multi', all:true, skill:24, title:'Greater than 1?', prompt:'Which fractions are <b>greater than 1</b>? Choose <b>all</b> that apply.', choices:[fr(9, 10), fr(10, 8), fr(9, 4), fr(2, 3), fr(8, 8), fr(1, 5)], correct:[1, 2], pick:1, why:'10/8 and 9/4 have a top bigger than the bottom. 8/8 equals exactly 1, so it is not greater than 1.'}),
  g(2, 'Sheet A #2', {type:'rows', skill:25, title:'Locate the numbers', fig:WFIG, prompt:'Four numbers are marked on the number line. Which number is each letter?', rows:['A', 'B', 'C', 'D'].map((l, i) => ({h:'Point ' + l, opts:['1/10', '0.45', '2/3', '0.85'], a:[2, 0, 3, 1][i]})), why:'Each tick is 0.1. 1/10 = 0.1 (B), 0.45 is halfway between 0.4 and 0.5 (D), 2/3 ≈ 0.67 (A), and 0.85 is between 0.8 and 0.9 (C).'}),
  g(3, 'Sheet A #3', {type:'multi', all:true, skill:26, title:'Squares and 3', prompt:'Which numbers are <b>perfect squares under 50</b> that are <b>divisible by 3</b>? Choose <b>all</b>.', choices:['9', '12', '18', '25', '36', '49'], correct:[0, 4], pick:1, why:'Squares under 50: 1, 4, 9, 16, 25, 36, 49. Only 9 and 36 divide by 3.'}),
  g(4, 'Sheet A #4', {type:'order', skill:24, title:'Order the decimals', prompt:'Put these in order from <b>least to greatest</b>.', items:['1.011', '1.1', '1.11', '1.45', '1.54'], why:'Add zeros: 1.011 < 1.100 < 1.110 < 1.450 < 1.540.'}),
  g(5, 'Sheet A #5', MC({skill:24, title:'Closest to…', prompt:'Is 1.9 − 0.82 closest to <b>0</b>, <b>½</b> or <b>1</b>?', choices:['0', '1/2', '1'], answer:2, layout:'big', why:'1.9 − 0.82 = 1.08. That is closest to <b>1</b>.'})),
  g(6, 'Sheet A #6', {type:'num', skill:26, title:'Pattern', prompt:'<span class="exs">4, 8, 16, 32, …</span><br>Write the next three numbers.', blanks:[{label:'1st', answer:64, show:'64'}, {label:'2nd', answer:128, show:'128'}, {label:'3rd', answer:256, show:'256'}], why:'The rule is <b>× 2</b>: 32 → 64 → 128 → 256.'}),
  g(7, 'Sheet A #7', {type:'num', skill:26, title:'Lawn table', prompt:'Each lawn pays the same. Fill in the dollars for <b>2, 4, 6, 8, 12 and 14</b> lawns.', blanks:[2, 4, 6, 8, 12, 14].map(n => ({label:n + ' lawns $', answer:n * 8, show:String(n * 8)})), why:'$8 per lawn: 16, 32, 48, 64, 96, 112.'}),
  g(8, 'Sheet A #8', shufMC({skill:26, title:'Name the property', prompt:'Which property is shown?<br><span class="exs">(12 + 4) + 8 = 12 + (4 + 8)</span>', layout:'g2', why:'Regrouping with parentheses is the <b>Associative</b> property.'}, 'Associative', ['Commutative', 'Distributive', 'Identity'])),
  g(9, 'Sheet B #1', {type:'rows', skill:27, title:'Heating bill graph', ctx:`<div class="exs">${MONTHS.map((m, i) => `${m} $${N(BILLS[i])}`).join(' · ')}</div>`, prompt:'Plot the bills on a graph. Which way does the line go from one month to the next?', rows:MONTHS.slice(1).map((m, i) => ({h:`${MONTHS[i]} → ${m}`, opts:['Goes up', 'Goes down'], a:BILLS[i + 1] > BILLS[i] ? 0 : 1})), why:'Feb is lower than Jan, Mar is higher than Feb, and then it goes down every month.'}),
  g(10, 'Sheet B #2', {type:'num', skill:27, fig:lgSvg(BILLS, MONTHS), title:'Predict', prompt:'Summer comes. Predict the heating bills for <b>July</b> and <b>August</b>.', blanks:[{label:'July $', answer:25, show:'25'}, {label:'Aug $', answer:25, show:'25'}], why:'The line fell and leveled off at $25. Nobody heats a house in summer, so it stays about <b>$25</b>.'}),
  wn(11, 'Sheet B #3', 28, 'Carpet', 'A room is 12 ft by 14 ft. How many <b>square feet</b> of carpet cover the floor?', mk(Q(168), 'i'), 'Area = 12 × 14 = <b>168 ft²</b>.', {post:'ft²'}),
  g(12, 'Sheet B #4', shufMC({skill:28, title:'Slide, flip or turn?', prompt:'Figure 1 is an L-shape. In figure 2 it has <b>spun around a point</b>. Which single move is it?', layout:'g2', why:'Spinning around a point is a <b>turn</b>.'}, 'Turn', ['Slide', 'Flip', 'None of these'])),
  wn(13, 'Sheet B #5', 28, 'Clarence Lake', 'Two triangles are similar. The small one has sides 5 km and 6 km. In the big one, the side matching 6 km is 24 km. How far is the big triangle’s side that matches 5 km (across the lake)?', mk(Q(20), 'i'), '24 ÷ 6 = 4, so the big triangle is 4 times bigger. 5 × 4 = <b>20 km</b>.', {post:'km'}),
  g(14, 'Sheet B #6', {type:'num', skill:28, ctx:'<div class="exs">sides 5, 16.5 and 10 mm<br>height to the 10 mm side: 4 mm</div>', title:'Triangle', prompt:'Find the perimeter and the area.', blanks:[{label:'Perimeter', answer:31.5, show:'31.5', post:'mm'}, {label:'Area', answer:20, show:'20', post:'mm²'}], why:'Perimeter: 5 + 16.5 + 10 = 31.5 mm. Area = ½ × 10 × 4 = 20 mm².'}),
  g(15, 'Sheet B #7a', {type:'num', skill:29, title:'Subtraction facts', prompt:'Subtract.', blanks:[[12, 9], [15, 5], [19, 4], [16, 9], [20, 9], [14, 6]].map(([a, b]) => ({label:`${a} − ${b} =`, answer:a - b, show:String(a - b)})), why:'Use the missing-addend trick: 9 + 3 = 12, 5 + 10 = 15, 4 + 15 = 19, 9 + 7 = 16, 9 + 11 = 20, 6 + 8 = 14.'}),
  g(16, 'Sheet B #7b', {type:'num', skill:29, title:'Subtraction facts', prompt:'Subtract.', blanks:[[13, 6], [24, 12], [10, 4], [15, 8], [17, 6], [20, 10]].map(([a, b]) => ({label:`${a} − ${b} =`, answer:a - b, show:String(a - b)})), why:'13−6=7, 24−12=12, 10−4=6, 15−8=7, 17−6=11, 20−10=10.'}),
  g(17, 'Sheet B #8a', {type:'num', skill:29, title:'Division facts', prompt:'Divide.', blanks:[[6, 3], [35, 5], [32, 4], [21, 3], [48, 8], [8, 4]].map(([a, b]) => ({label:`${a} ÷ ${b} =`, answer:a / b, show:String(a / b)})), why:'3×2=6, 5×7=35, 4×8=32, 3×7=21, 8×6=48, 4×2=8.'}),
  g(18, 'Sheet B #8b', {type:'num', skill:29, title:'Division facts', prompt:'Divide.', blanks:[[12, 6], [42, 7], [60, 10], [45, 5], [27, 3], [35, 7]].map(([a, b]) => ({label:`${a} ÷ ${b} =`, answer:a / b, show:String(a / b)})), why:'6×2=12, 7×6=42, 10×6=60, 5×9=45, 3×9=27, 7×5=35.'}),
  wn(19, 'Sheet B #9', 29, 'Decimals', '57.89 + 65.03 = ?', mk(Q(12292, 100), 'd'), 'Line up the decimal points: <b>122.92</b>.'),
  wn(20, 'Sheet B #10', 29, 'Decimals', '50.5 − 29.7 = ?', mk(Q(208, 10), 'd'), '50.5 − 29.7 = <b>20.8</b>.'),
  wn(21, 'Sheet B #11', 29, 'Multiply', '84 × 63 = ?', mk(Q(5292), 'i'), '84 × 3 = 252 and 84 × 60 = 5,040. Add: <b>5,292</b>.'),
  wn(22, 'Sheet B #12', 29, 'Divide', '294 ÷ 7 = ?', mk(Q(42), 'i'), '7 × 42 = 294, so the answer is <b>42</b>.'),
  wn(23, 'Sheet B #13', 30, 'Add fractions', `${fr(3, 10)} + ${fr(9, 10)} = ?`, mk(Q(6, 5), 'f'), `Add the tops: ${fr(12, 10)} = <b>1 ${fr(1, 5)}</b>.`),
  wn(24, 'Sheet B #14', 30, 'Ribbon', `Mia has 12${fr(3, 4)} yards of red ribbon and 8${fr(2, 3)} yards of blue ribbon. How many yards in all?`, mk(Q(257, 12), 'f'), `Common bottom 12: 12 ${fr(9, 12)} + 8 ${fr(8, 12)} = 20 ${fr(17, 12)} = <b>21 ${fr(5, 12)}</b> yards.`, {post:'yd'}),
  wn(25, 'Sheet B #15', 30, 'Round trip', 'A trip is 66.4 miles one way. How many miles is the <b>round trip</b>?', mk(Q(1328, 10), 'd'), '2 × 66.4 = <b>132.8 miles</b>.', {post:'mi'}),
  wn(26, 'Sheet B #16', 29, 'Estimate', 'Round each number to a whole number, then add to <b>estimate</b>.<br><span class="exs">18.89 + 40.5</span>', mk(Q(60), 'i'), '18.89 ≈ 19 and 40.5 ≈ 41. 19 + 41 = <b>60</b>.')
];
const PARTS_W = [['A', 'Sheet 2.6A · Numbers & Patterns', 1, 8, 'Homework questions 1 to 8'], ['B', 'Sheet 2.6B · Graphs & Shapes', 9, 14, 'Questions 9 to 14'], ['C', 'Sheet 2.6B · Facts & Operations', 15, 26, 'Questions 15 to 24']];

const LAB_W = {
  h1:'Flock Quest', kick:'<b>Grade 7</b> · Week 16 review',
  learn:{title:'7 skills from the Week 16 sheets', sub:'Open one, play with it, then practice 5.', emoji:'📓'},
  guide:{title:'Week 16 homework', sub:'Every question from sheets 2.6A and 2.6B, graded against the answer key.', emoji:'📋'},
  boss:{name:'Professor Pop Quiz', art:null, blurb:'15 new problems from all 7 skills. Answers come at the end.', btn:'Face Professor Pop Quiz', foot:'90% or better wins. New problems every try.', win:'Pop quiz passed! 🎉', hurt:'Close! Fix the misses.', lose:'Review a few skills and try again.'},
  matchSkill:26, stepSkill:24,
  keypad:'Negative: − · Fraction: 3/4 · Mixed: 3 ␣ 1/4 · Decimal: .'
};
const READY_W = ['I can tell which fractions are greater than 1 (and that 8/8 equals 1).', 'I can order decimals by adding zeros.', 'I can spot fractions and decimals on a 0 to 1 number line.', 'I can find a pattern rule and the next terms.', 'I can read a table to find a rate, and name the Associative property.', 'I can read a line graph and predict the next point.', 'I can find area and perimeter, and name slides, flips and turns.', 'I can find a missing side of similar triangles using a scale factor.', 'I can add fractions and mixed numbers.', 'I can estimate by rounding, then check with the exact answer.'];
const SHORT_W = {
  'Associative property':'Regrouping with parentheses does not change the answer', 'Commutative property':'Changing the order does not change the answer', 'Scale factor':'The number each side is multiplied by',
  'Similar figures':'Same shape, sides in the same ratio', 'Perimeter':'The distance around a shape', 'Area':'The square units inside a shape', 'Slide':'Every point moves the same distance and direction', 'Turn':'A figure spins around a point'
};
const STEPS_W = [['Line up the decimal points', 'Stack the numbers.'], ['Add zeros so they all have the same length', '1.1 becomes 1.100.'], ['Compare from the left', 'Whole number first, then tenths…'], ['Write them least to greatest', 'Smallest on the left.']];
const CARDS_W = [
  [24, '8/8 compared to 1', '<b>Equal to 1.</b> A fraction is greater than 1 only when the top is bigger than the bottom.'], [24, 'Order 1.1, 1.011, 1.11', 'Add zeros: 1.011 < 1.100 < 1.110'], [24, '1.9 − 0.82 is closest to…', '1.08, so closest to <b>1</b>'],
  [25, 'Where is 2/3 on a 0 to 1 line?', 'About 0.67, between 0.6 and 0.7.'], [25, 'Where is 0.45?', 'Halfway between 0.4 and 0.5.'],
  [26, '4, 8, 16, 32 → ?', 'Rule ×2: <b>64, 128, 256</b>'], [26, '(12 + 4) + 8 = 12 + (4 + 8)', '<b>Associative</b> property'], [26, 'Squares under 50 that divide by 3', '<b>9 and 36</b>'],
  [27, 'A line falls then levels off. What next?', 'It stays near the bottom value.'], [28, 'Area of a rectangle', 'length × width, in square units'], [28, 'Area of a triangle', '½ × base × height'], [28, 'Slide, flip, turn', 'Slide = same direction · Flip = mirror · Turn = spin around a point'],
  [29, '84 × 63', '<b>5,292</b>'], [29, '294 ÷ 7', '<b>42</b>'], [30, '3/10 + 9/10', '12/10 = <b>1 1/5</b>'], [30, 'Round trip of 66.4 miles', 'There and back: <b>132.8 miles</b>']
];

/* games */
function gmCmp(){ const t = gCmp; let q; do q = t(); while (q.type !== 'mc' || q.choices.length !== 3 || q.choices[1] !== '='); return {prompt:'⚖️ ' + q.prompt, choices:q.choices, answer:q.answer, cols:3, big:true, why:q.why, val:q.answer}; }
function gmPat(){
  const mul = Math.random() < .5, a = mul ? rnd(2, 5) : rnd(3, 12), r = mul ? rnd(2, 3) : rnd(2, 9), seq = [a]; for (let i = 1; i < 4; i++) seq.push(mul ? seq[i - 1] * r : seq[i - 1] + r);
  const nxt = mul ? seq[3] * r : seq[3] + r, pool = [nxt, nxt + r, nxt - 1, mul ? seq[3] + r : seq[3] * r].filter((x, i, A) => A.indexOf(x) === i); while (pool.length < 4) pool.push(nxt + pool.length + 1);
  const all = shuffle(pool.slice(0, 4).map(String));
  return {prompt:`🔁 <span class="exs">${seq.join(', ')}, ?</span>`, choices:all, answer:all.indexOf(String(nxt)), cols:2, why:`The rule is ${mul ? '× ' : '+ '}${r}. Next: <b>${nxt}</b>.`, val:nxt};
}
function gmArea(){
  const t = rnd(0, 1); if (t === 0){ const l = rnd(3, 12), w = rnd(3, 12), v = l * w, pl = [v, 2 * (l + w), v + l, v - w, v + 2, v + 3].filter((x, i, A) => A.indexOf(x) === i && x > 0), all = shuffle([v, ...pl.filter(x => x !== v).slice(0, 3)].map(String)); return {prompt:`📐 Area of a ${l} by ${w} rectangle?`, choices:all, answer:all.indexOf(String(v)), cols:2, why:`Area = ${l} × ${w} = <b>${v}</b>. (Perimeter would be ${2 * (l + w)}.)`, val:v}; }
  const b = 2 * rnd(2, 8), hh = rnd(2, 9), v = b * hh / 2, all = shuffle([v, b * hh, v + hh, v - 1].map(String)); return {prompt:`📐 Area of a triangle: base ${b}, height ${hh}?`, choices:all, answer:all.indexOf(String(v)), cols:2, why:`½ × ${b} × ${hh} = <b>${v}</b>.`, val:v};
}
const GAMES_W = [
  {id:'wcmp', e:'⚖️', name:'Lightning Compare', d:'<, = or >? 45 seconds', u:'w', skill:24, time:45, par:14, gen:gmCmp, how:'Tap the sign that makes it true. Turn fractions into decimals in your head. Go fast!'},
  {id:'wmatch', e:'🧩', name:'Word Match', d:'Match the math words', u:'x', custom:matchGame},
  {id:'wsteps', e:'🪜', name:'Step Sorter', d:'Order decimals', u:'w', custom:stepGame},
  {id:'wpat', e:'🔁', name:'Next Number', d:'Find the pattern', u:'w', skill:26, rounds:8, par:8, gen:gmPat, how:'Find the rule and pick the next number. 8 rounds.'},
  {id:'warea', e:'📐', name:'Area Race', d:'Rectangles and triangles', u:'x', skill:28, rounds:8, par:8, gen:gmArea, how:'Area, not perimeter! Triangles use ½ × base × height. 8 rounds.'},
  {id:'wcards', e:'🃏', name:'Flash Cards', d:'Flip. Swipe. Learn.', u:'d', custom:cardsGame}
];
