/* ---------- MODULE 2 · PRACTICE TEST (Test 2) ---------- */
const UNITS_T = {w:'Signs & Sums', x:'Equal Expressions', d:'Operations & Stories'};
const SKILLS_T = [
  [31,'w','Sign Sense','➕'], [32,'w','Add Up the Change','🌊'],
  [33,'x','Opposites & Equivalents','🪞'],
  [34,'d','Order of Operations','🧩'], [35,'d','Tell the Story','📖']
].map(([id,u,n,e]) => ({id,u,n,e}));
addSkills(SKILLS_T);

const ex = s => `<span class="exs">${s}</span>`;
const sg = v => (v < 0 ? '−' : '') + N(Math.abs(v));

/* 31 · sign sense */
const SIGNT = [
  () => { const x = rnd(1000, 4000) / 100, y = Math.round((x - rnd(50, 400) / 100) * 100) / 100; return {h:`${N(x)} + (−${N(y)})`, a:0, w:`${N(x)} has the larger size, so the sum is positive.`}; },
  () => { const x = rnd(1000, 4000) / 100, y = Math.round((x - rnd(50, 400) / 100) * 100) / 100; return {h:`−${N(x)} + ${N(y)}`, a:2, w:`−${N(x)} has the larger size, so the sum is negative.`}; },
  () => { const a = rnd(3, 9) + rnd(1, 9) / 10, b = rnd(2, 8) + rnd(1, 9) / 10; return {h:`(−${N(a)} − ${N(b)}) + (${N(b)} + ${N(a)})`, a:1, w:`The two parts are opposites, so they add to 0.`}; },
  () => { const a = rnd(3, 9) + rnd(1, 9) / 10, c = rnd(11, 190); return {h:`0(${N(a)} − 8) ÷ ${c}`, a:1, w:`Zero times anything is 0, and 0 divided by a number is 0.`}; },
  () => { const A = rnd(100, 300) / 10, B = rnd(5, 40) / 10, p = rnd(1, 5), q = p + rnd(2, 8); return {h:`(${N(A)} − ${N(B)})(${p} + (−${q}))`, a:2, w:`The first factor is positive and the second is negative: one negative, so the product is negative.`}; },
  () => { const a = rnd(2, 9), b = rnd(2, 9); return {h:`(−${a})(−${b})`, a:0, w:`Two negatives (an even number) make a positive.`}; }
];
function gSign(){
  const t = rnd(0, 2);
  if (t === 0){
    let L, vals; do {
      const a = rnd(3, 9), b = rnd(2, a - 1), c = rnd(2, 6), e = c + rnd(1, 6), f = rnd(2, 4), g2 = rnd(2, 3), m = rnd(2, 5), q = rnd(2, 6);
      L = [{h:`${a} + (−${b})`, v:a - b}, {h:`${c} − ${e}`, v:c - e}, {h:`−${f}(−${g2})`, v:f * g2}, {h:`−${m * q} ÷ ${q}`, v:-m}]; vals = L.map(x => x.v);
    } while (new Set(vals).size < 4);
    const decoys = []; vals.forEach(v => { if (!vals.includes(-v) && !decoys.includes(-v)) decoys.push(-v); }); let k = 1; while (decoys.length < 2){ if (!vals.includes(k) && !decoys.includes(k)) decoys.push(k); k++; }
    const opts = shuffle([...vals, ...decoys.slice(0, 2)].map(sg));
    return {type:'rows', skill:31, title:'Match the value', prompt:'Match each expression to its value.', rows:L.map(x => ({h:x.h.replace(/-/g, '−'), opts, a:opts.indexOf(sg(x.v))})), why:L.map(x => `${x.h.replace(/-/g, '−')} = ${sg(x.v)}`).join('. ') + '. A sum takes the sign of the bigger size. An even number of negatives in a product is positive; odd is negative.'};
  }
  if (t === 1){ const L = sample(SIGNT, 3).map(f => f()); return {type:'rows', skill:31, title:'Positive, zero or negative?', prompt:'Without finding the exact value, is each expression positive, zero or negative?', rows:L.map(x => ({h:x.h, opts:['Positive', 'Zero', 'Negative'], a:x.a})), why:L.map(x => x.w).join(' ')}; }
  const n = rnd(2, 5), negs = rnd(1, n), pos = n - negs, fac = shuffle([...Array(negs).fill(-1), ...Array(pos).fill(1)]).map(s => s * rnd(2, 5)), isPos = negs % 2 === 0;
  return shufMC({skill:31, title:'Count the negatives', prompt:`Is the product positive or negative?<br>${ex(fac.map(x => x < 0 ? `(−${-x})` : `(${x})`).join(''))}`, layout:'g2', why:`${negs} negative ${negs === 1 ? 'factor' : 'factors'}: ${negs % 2 ? 'an odd number, so the product is <b>negative</b>' : 'an even number, so the product is <b>positive</b>'}.`}, isPos ? 'Positive' : 'Negative', [isPos ? 'Negative' : 'Positive', 'Zero', 'Cannot tell']);
}
/* 32 · add up the change: number line hops and the river problem */
function gChange(){
  if (Math.random() < .5){
    const x = rnd(11, 59) / 10, y = rnd(11, 59) / 10, mixedSign = Math.random() < .3, s2 = mixedSign ? 1 : -1, v = Math.round((-x + s2 * y) * 10) / 10, e2 = -x + s2 * y;
    const lo = Math.floor(Math.min(0, -x, e2)) - 1, hi = Math.ceil(Math.max(0, -x, e2)) + 1, fig = nline({min:lo, max:hi, tick:1, lab:1, arr:[{a:0, b:-x, c:'var(--w)', t:'−' + N(x)}, {a:-x, b:e2, c:'var(--x)', t:(s2 < 0 ? '−' : '+') + N(y)}]});
    const ch = shuffle([sg(v), sg(-v), sg(Math.round((x + y) * 10) / 10), sg(Math.round((x - y) * 10) / 10)].filter((q, i, A) => A.indexOf(q) === i)); const pool = ch.slice(); let k = 1; while (pool.length < 4){ const c = sg(v + k * .1); if (!pool.includes(c)) pool.push(c); k++; }
    return {type:'mc', skill:32, fig, title:'Read the number line', prompt:`The arrows show ${x ? `−${N(x)} + ${s2 < 0 ? '(−' + N(y) + ')' : N(y)}` : ''}. What is the sum?`, choices:pool, answer:pool.indexOf(sg(v)), layout:'g2', why:`Start at 0, go ${x ? 'left ' + N(x) : ''}, then ${s2 < 0 ? 'left' : 'right'} ${N(y)}. You land on <b>${sg(v)}</b>.`};
  }
  const a = rnd(5, 20), b = rnd(8, 25), k = rnd(3, 9), x = rnd(11, 39) / 10, tot = Math.round((-a + b - k * x) * 10) / 10, expr = `−${a} + ${b} + ${k}(−${N(x)})`;
  if (Math.random() < .5) return NUM({skill:32, title:'River level', prompt:`A river’s level changes −${a} cm, then +${b} cm, then drops ${N(x)} cm each day for ${k} days.<br>Total change? ${ex(expr)}`, why:`${k}(−${N(x)}) = −${N(Math.round(k * x * 10) / 10)}. Then −${a} + ${b} = ${b - a}. ${b - a} − ${N(Math.round(k * x * 10) / 10)} = <b>${sg(tot)}</b>. A negative total means below normal.`}, mk(Q(Math.round(tot * 10), 10), 'd'), {post:'cm'});
  const right = expr, wr = [`−${a} + ${b} + ${k} + (−${N(x)})`, `${a} + ${b} + ${k}(${N(x)})`, `−${a} − ${b} + ${k}(−${N(x)})`];
  return shufMC({skill:32, title:'Write the expression', prompt:`A river’s level changes −${a} cm, then +${b} cm, then drops ${N(x)} cm each day for ${k} days. Which expression gives the total change?`, layout:'big', why:`Day changes: −${a} and +${b}. Then <b>${k} groups of −${N(x)}</b> is ${k}(−${N(x)}). Add them all.`}, right, wr);
}
/* 33 · opposites, rewriting subtraction, equivalent forms */
function gEq(){
  let a, b, q; do { a = -rnd(7, 25); b = (Math.random() < .5 ? -1 : 1) * pick([3, 6, 7, 9, 11]); q = Q(a, b); } while (q.d === 1 || stops(q.d) || Math.abs(q.n) / q.d < 1);
  const v = a / b, rights = [fr(N(a), N(b)), (q.n < 0 ? '−' : '') + mixed(qabs(q)), `${N(a)}(${b < 0 ? '−' : ''}${fr(1, Math.abs(b))})`, `−(${fr(N(-a), N(b))})`], wr = [fr(N(-a), N(b)), N(Math.round(v * 100) / 100), fr(N(b), N(a))];
  const L = shuffle([...sample(rights, 3).map(t => ({t, ok:true})), ...wr.map(t => ({t, ok:false}))]);
  return {type:'multi', all:true, skill:33, title:'Equivalent?', prompt:`Which are equivalent to ${ex(N(a) + ' ÷ ' + P(b))}? Choose <b>all</b> that apply.`, choices:L.map(x => x.t), correct:L.map((x, i) => x.ok ? i : -1).filter(i => i >= 0), pick:1, why:`${N(a)} ÷ ${P(b)} = ${(q.n < 0 ? '−' : '') + mixed(qabs(q))}. One negative sign in any place, a division as a fraction, or multiplying by ${fr(1, P(b))} all say the same thing. The decimal ${N(Math.round(v * 100) / 100)} is only close, and the opposite or flipped fractions are different numbers.`};
}
function gOpp(){
  const t = rnd(0, 2);
  if (t === 0){ const n = rnd(11, 99) / 10, m = n + rnd(1, 4) / 10, right = `${N(n)} and −${N(n)}`, wr = [`${N(n)} and ${N(n)}`, `${N(m)} and −${N(n)}`, `−${N(n)} and −${N(n)}`]; return shufMC({skill:33, title:'Opposites', prompt:'Which pair of numbers adds up to <b>zero</b>?', layout:'g2', why:`Opposites (additive inverses) are the same distance from 0 on different sides: ${N(n)} + (−${N(n)}) = <b>0</b>.`}, right, wr); }
  if (t === 1){ const n = rnd(11, 99) / 10, neg = Math.random() < .5; return NUM({skill:33, title:'Make zero', prompt:`${ex(`${neg ? '−' : ''}${N(n)} + □ = 0`)}What number goes in the box?`, why:`Add the opposite: ${neg ? '−' : ''}${N(n)} + ${neg ? '' : '(−'}${N(n)}${neg ? '' : ')'} = 0. The box is <b>${neg ? '' : '−'}${N(n)}</b>.`}, mk(Q(Math.round((neg ? n : -n) * 10), 10), 'd')); }
  const a = -rnd(2, 9), b = rnd(2, 9) * (Math.random() < .5 ? 1 : -1), right = `${N(a)} + ${P(-b)}`, wr = [`${N(a)} + ${P(b)}`, `${N(-a)} + ${P(-b)}`, `${N(-a)} + ${P(b)}`];
  return shufMC({skill:33, title:'Add the opposite', prompt:`Write ${ex(`${N(a)} − ${P(b)}`)} as an equivalent <b>addition</b> expression.`, layout:'g2', why:`Subtracting is the same as adding the opposite: ${N(a)} − ${P(b)} = <b>${right}</b>.`}, right, wr);
}
function gChg(){ return Math.random() < .5 ? gOpp() : gEq(); }
/* 34 · order of operations and fraction ↔ decimal */
const supr = e => e === 2 ? '²' : '³';
function gOrd(){
  if (Math.random() < .5){
    let A, c, d, e, s2; do { A = rnd(2, 9); c = rnd(1, 5); d = pick([2, 3, 4, 5]); e = pick([2, 3]); s2 = pick([2, 3]); } while (gcd(c, d) !== 1);
    const t1 = Q(-A * d, c), pw = Math.pow(-s2, e), tot = qadd(t1, Q(pw));
    return NUM({skill:34, title:'Order of operations', prompt:`Evaluate. Remember: parentheses, exponents, then × ÷, then + −.<br>${ex(`${A} ÷ (−${c}/${d}) + (−${s2})${supr(e)}`)}`, why:`Exponent first: (−${s2})${supr(e)} = ${pw}. Dividing by −${c}/${d} flips it: ${A} × (−${d}/${c}) = ${fmt(mk(t1, 'f'))}. Add: <b>${fmt(mk(tot, 'f'))}</b>.`}, mk(tot, 'f'));
  }
  const dn = pick([2, 4, 8]), w = rnd(2, 7), n1 = rnd(1, dn - 1), m = rnd(w + 1, w + 5), dy = pick([2, 4, 8]), x = rnd(1, dy * 2 - 1), v1 = Q(w * dn + n1, dn), tot = qsub(qadd(v1, Q(-m)), Q(x, dy));
  return NUM({skill:34, title:'Mixed numbers', prompt:`Evaluate: ${ex(`${w} ${n1}/${dn} + (−${m}) − ${x}/${dy}`)}`, why:`Go left to right. ${w} ${n1}/${dn} + (−${m}) = ${fmt(mk(qadd(v1, Q(-m)), 'f'))}. Subtract ${x}/${dy}: <b>${fmt(mk(tot, 'f'))}</b>.`}, mk(tot, 'f'));
}
function gConv(){
  if (Math.random() < .5){ const q = pick([2, 4, 5, 8, 10, 16, 20, 25]), p = rnd(1, q * 2 - 1), neg = Math.random() < .6; if (p % q === 0) return gConv(); const v = Q(neg ? -p : p, q);
    return NUM({skill:34, title:'Fraction to decimal', prompt:`Write ${sfr(p, q, neg)} as a decimal.`, why:`${p} ÷ ${q} = ${N(p / q)}${neg ? ', and it is negative' : ''}: <b>${(neg ? '−' : '') + N(p / q)}</b>.`}, mk(v, 'd')); }
  const [p, q] = frac(false), neg = Math.random() < .4, c = barChoices(p, q, neg);
  return MC({skill:34, title:'Repeating decimal', prompt:`Write ${sfr(p, q, neg)} as a decimal. Use <b>bar notation</b>.`, choices:c.choices, answer:c.answer, layout:'g2', why:`Divide ${p} ÷ ${q}. The block of digits that repeats gets the bar: <b>${c.choices[c.answer]}</b>.`});
}
function gMix(){ return Math.random() < .5 ? gOrd() : gConv(); }
Object.assign(GENS, {31:gSign, 32:gChange, 33:gChg, 34:gMix});

/* 35 · tell the story: scenarios for products, sums and opposites */
const STC = [
  {e:'🌡️', n:'Temperature', who:'The temperature', act:'drops', opp:'rises', u:'degrees', per:'hour', art:'an', verb:'falls'},
  {e:'🤿', n:'Diver', who:'A diver', act:'sinks', opp:'rises', u:'feet', per:'minute', art:'a', verb:'dives'},
  {e:'💰', n:'Money', who:'A bank account', act:'loses', opp:'gains', u:'dollars', per:'day', art:'a', verb:'loses'},
  {e:'🧊', n:'Ice', who:'An ice sculpture', act:'melts', opp:'grows', u:'ounces', per:'hour', art:'an', verb:'melts'},
  {e:'⛰️', n:'Hiker', who:'A hiker', act:'climbs down', opp:'climbs up', u:'feet', per:'minute', art:'a', verb:'descends'},
  {e:'🎈', n:'Balloon', who:'A balloon', act:'sinks', opp:'rises', u:'meters', per:'second', art:'a', verb:'drops'}
];
const RATES = [['3¾', 3, 3, 4], ['2½', 2, 1, 2], ['4⅓', 4, 1, 3], ['1¼', 1, 1, 4], ['5⅔', 5, 2, 3]];
const FRS = [['5/6', 5, 6], ['2/3', 2, 3], ['3/4', 3, 4], ['1/2', 1, 2], ['4/5', 4, 5]];
const rq = r => Q(r[1] * r[3] + r[2], r[3]), fq = f => Q(f[1], f[2]);
const prodQ = (r, f) => { const a = rq(r), b = fq(f); return Q(-a.n * b.n, a.d * b.d); };
const exprP = (r, f) => `−${r[1]}${fr(r[2], r[3])}(${fr(f[1], f[2])})`;
function storyProduct(c, r, f){
  return {right:`${c.who} ${c.act} ${r[0]} ${c.u} every ${c.per}. What is the total change after ${f[0]} of ${c.art} ${c.per}?`,
    wrongs:[`${c.who} ${c.opp} ${r[0]} ${c.u} every ${c.per}. What is the total change after ${f[0]} of ${c.art} ${c.per}?`, `${c.who} ${c.act} ${r[0]} ${c.u}, then ${c.act} ${f[0]} ${c.u} more. What is the total change?`, `${c.who} ${c.act} ${r[0]} ${c.u}, then ${c.opp} ${f[0]} ${c.u}. What is the total change?`]};
}
function gStory(){
  const t = Math.random(), c = pick(STC);
  if (t < .45){ const r = pick(RATES), f = pick(FRS), s = storyProduct(c, r, f);
    return shufMC({skill:35, title:'Which story fits?', prompt:`Which real-world story can be shown by ${ex(exprP(r, f))}`, layout:'big', why:`Read it as <b>a negative rate × a fraction of the time</b>. ${c.who} ${c.act} ${r[0]} ${c.u} <b>per ${c.per}</b> (that is the −${r[0]}), for ${f[0]} of ${c.art} ${c.per} (that is the ${f[0]}). The stories that add, or that ${c.opp}, do not match.`}, s.right, s.wrongs); }
  if (t < .65){ const r = pick(RATES), f = pick(FRS), tot = prodQ(r, f);
    return NUM({skill:35, title:'Tell the story, then solve', prompt:`${c.who} ${c.act} ${r[0]} ${c.u} every ${c.per}. What is the change after ${f[0]} of ${c.art} ${c.per}? Write it as a negative number.<br>${ex(exprP(r, f))}`, why:`${r[0]} × ${f[0]} = ${fmt(mk(qabs(tot), 'f'))}. It is a drop, so the change is <b>${fmt(mk(tot, 'f'))}</b>.`}, mk(tot, 'f')); }
  if (t < .85){ const a = rnd(11, 59) / 10, b = rnd(11, 59) / 10;
    return shufMC({skill:35, title:'Which story fits?', prompt:`Which story can be shown by ${ex(`−${N(a)} + (−${N(b)})`)}`, layout:'big', why:`Two negatives added together: the first drop <b>and then another drop</b>. A story that rises, or that compares the two, is a different expression.`}, `${c.who} ${c.act} ${N(a)} ${c.u}, then ${c.act} ${N(b)} ${c.u} more.`, [`${c.who} ${c.act} ${N(a)} ${c.u}, then ${c.opp} ${N(b)} ${c.u}.`, `${c.who} ${c.opp} ${N(a)} ${c.u}, then ${c.opp} ${N(b)} ${c.u} more.`, `How much bigger is a drop of ${N(a)} ${c.u} than a drop of ${N(b)} ${c.u}?`]); }
  const n = rnd(2, 20), o = pick([['deposit', 'withdraw', 'dollars'], ['walk forward', 'walk back', 'steps'], ['gain', 'lose', 'points'], ['climb up', 'climb down', 'floors']]), m = n + rnd(1, 4);
  return shufMC({skill:35, title:'Opposites make zero', prompt:'Which story shows two numbers that are <b>opposites</b> and add to <b>zero</b>?', layout:'big', why:`Opposites are the same size with different signs, like +${n} and −${n}. You end up right where you started.`}, `You ${o[0]} ${n} ${o[2]}, then ${o[1]} ${n} ${o[2]}.`, [`You ${o[0]} ${n} ${o[2]}, then ${o[1]} ${m} ${o[2]}.`, `You ${o[0]} ${n} ${o[2]}, then ${o[0]} ${n} ${o[2]} more.`, `You ${o[1]} ${n} ${o[2]}, then ${o[1]} ${n} ${o[2]} more.`]);
}
GENS[35] = gStory;
const buildBossT = () => { const ids = [31, 32, 33, 34, 35]; return shuffle([...ids, ...ids, ...ids]).map(id => GENS[id]()); };

/* ---------- study guide: the Module 2 practice test in order ---------- */
const BCH = barChoices(12, 11, false);
const GUIDE_T = [
  g(1, 'Practice test #1', {type:'rows', skill:31, title:'Match the value', prompt:'Match each expression to its value.', rows:[['4 + (−2)', 1], ['2 − 6', 2], ['−2(−2)', 3], ['−12 ÷ 6', 0]].map(([hh, a]) => ({h:hh, opts:['−2', '2', '−4', '4', '−6', '6'], a})), why:'4 + (−2) = 2 (the bigger size is positive). 2 − 6 = −4. −2(−2) = 4 (two negatives make a positive). −12 ÷ 6 = −2.'}),
  g(2, 'Practice test #2A', {type:'mc', skill:32, fig:nline({min:-6, max:1, tick:1, lab:1, arr:[{a:0, b:-3.2, c:'var(--w)', t:'−3.2'}, {a:-3.2, b:-5.4, c:'var(--x)', t:'−2.2'}]}), title:'Read the number line', prompt:'The arrows show −3.2 + (−2.2). What is the sum?', choices:['−5.4', '−1', '5.4', '−0.6'], answer:0, layout:'g2', why:'Start at 0, go left 3.2, then left 2.2 more. You land on <b>−5.4</b>.'}),
  g(3, 'Practice test #2B', shufMC({skill:35, title:'Create a scenario', prompt:'Which real-world story can be shown by <span class="exs">−3.2 + (−2.2)</span>?', layout:'big', why:'Two drops in a row: a hot cup of water loses 3.2 degrees, then 2.2 degrees more. Both are negative, so they add up to −5.4.'}, 'A cup of hot water loses 3.2 degrees, then loses 2.2 degrees more.', ['A cup of hot water loses 3.2 degrees, then gains 2.2 degrees.', 'A cup of cold water gains 3.2 degrees, then gains 2.2 degrees more.', 'How much more did the cup lose the first time than the second?'])),
  g(4, 'Practice test #3A', {type:'rows', skill:31, title:'Positive, zero or negative?', prompt:'Without finding the exact value, is each expression positive, zero or negative?', rows:[['30.1875 + (−27.263)', 0], ['(−4.2 − 1.846) + (1.846 + 4.2)', 1], ['(197.2 − 7/5)(2/3 + (−9))', 2], ['0(3.72 − 8) ÷ 187', 1]].map(([hh, a]) => ({h:hh, opts:['Positive', 'Zero', 'Negative'], a})), why:'The first has a positive number with the bigger size, so it is positive. The second is two opposites, so it is zero. The third is positive × negative, so it is negative. The fourth has a factor of 0, so it is zero.'}),
  g(5, 'Practice test #3B', shufMC({skill:31, title:'Explain', prompt:'Two of those expressions equal zero. What do they have in common?', layout:'big', why:'Opposites (additive inverses) add up to 0, and 0 times or divided by any number is 0.'}, 'One is a pair of opposites that add to 0, and the other has a factor of 0.', ['Both have a negative number in them.', 'Both are subtractions.', 'Both use decimals, so they must be 0.'])),
  g(6, 'Practice test #4a', NUM({skill:34, title:'Fraction to decimal', prompt:`Write ${sfr(7, 8, true)} as a decimal.`, why:'7 ÷ 8 = 0.875, and it is negative: <b>−0.875</b>.'}, mk(Q(-875, 1000), 'd'))),
  g(7, 'Practice test #4b', MC({skill:34, title:'Repeating decimal', prompt:`Write ${sfr(12, 11, false)} as a decimal. Use <b>bar notation</b>.`, choices:BCH.choices, answer:BCH.answer, layout:'g2', why:`12 ÷ 11 = 1.090909… The block 09 repeats: <b>${BCH.choices[BCH.answer]}</b>.`})),
  g(8, 'Practice test #5A', shufMC({skill:32, title:'Write the expression', prompt:'A river’s level changes −12 cm, then +18 cm, then drops 2.6 cm each day for 8 days. Which expression gives the total change?', layout:'big', why:'Two changes, then <b>8 groups of −2.6</b>: −12 + 18 + 8(−2.6).'}, '−12 + 18 + 8(−2.6)', ['−12 + 18 + 8 + (−2.6)', '12 + 18 + 8(2.6)', '−12 − 18 + 8(−2.6)'])),
  g(9, 'Practice test #5B', NUM({skill:32, title:'Find the total', prompt:'Evaluate −12 + 18 + 8(−2.6).', why:'8(−2.6) = −20.8. −12 + 18 = 6. 6 − 20.8 = <b>−14.8</b>.'}, mk(Q(-148, 10), 'd'))),
  g(10, 'Practice test #5C', shufMC({skill:32, title:'What does it mean?', prompt:'The total change is −14.8. What does that mean for the river?', layout:'big', why:'A negative change is a drop. The water ended <b>14.8 cm below its normal level</b>.'}, 'The water is 14.8 cm below its normal level.', ['The water is 14.8 cm above its normal level.', 'The water rose 1.48 cm.', 'The water did not change.'])),
  g(11, 'Practice test #6a', NUM({skill:34, title:'Order of operations', prompt:`Evaluate: ${ex('7 ÷ (−3/4) + (−2)³')}`, why:'Exponent: (−2)³ = −8. 7 ÷ (−3/4) = 7 × (−4/3) = −28/3. Add: −28/3 − 8 = −28/3 − 24/3 = −52/3 = <b>−17 1/3</b>.'}, mk(Q(-52, 3), 'f'))),
  g(12, 'Practice test #6b', NUM({skill:34, title:'Mixed numbers', prompt:`Evaluate: ${ex('5 1/8 + (−6) − 5/4')}`, why:'5 1/8 = 41/8. −6 = −48/8. 5/4 = 10/8. 41/8 − 48/8 − 10/8 = −17/8 = <b>−2 1/8</b>.'}, mk(Q(-17, 8), 'f'))),
  g(13, 'Practice test #7', shufMC({skill:35, title:'Opposites make zero', prompt:'Which real-world story shows two numbers that are <b>opposites</b> and add to <b>zero</b>?', layout:'big', why:'A $5 deposit and a $5 withdrawal: +5 + (−5) = 0. You end up with the same amount.'}, 'You deposit $5, then withdraw $5.', ['You deposit $5, then withdraw $3.', 'You deposit $5, then deposit $5 more.', 'You withdraw $5, then withdraw $5 more.'])),
  g(14, 'Practice test #8', shufMC({skill:33, title:'Add the opposite', prompt:'Write <span class="exs">−4 − 3</span> as an equivalent <b>addition</b> expression.', layout:'g2', why:'Subtracting 3 is the same as adding the opposite: −4 − 3 = <b>−4 + (−3)</b>.'}, '−4 + (−3)', ['−4 + 3', '4 + (−3)', '4 + 3'])),
  g(15, 'Practice test #9', {type:'multi', all:true, skill:33, title:'Equivalent?', prompt:`Which are equivalent to ${ex('−14 ÷ (−6)')}? Choose <b>all</b> that apply.`, choices:[fr('−14', 6), fr('−14', '−6'), '2 ' + fr(1, 3), `−14(${'−' + fr(1, 6)})`, '2.2', `−(${fr('−14', 6)})`], correct:[1, 2, 3, 5], pick:1, why:'−14 ÷ (−6) = 14/6 = 2 1/3. Choices B, C and D match. Choice F, −(−14/6), is also 14/6 (two negatives cancel). Heads up: your teacher’s key circled B, C and D only, so ask about F in class. A is −14/6 (negative) and E is 2.2, not 2.33.'}),
  g(16, 'Practice test #10', shufMC({skill:35, title:'Which story fits?', prompt:`Which real-world story can be shown by ${ex(exprP(RATES[0], FRS[0]))}`, layout:'big', why:'−3¾ is the rate: the temperature <b>drops 3¾ degrees every hour</b>. (5/6) is how long: for <b>5/6 of an hour</b>. The total change is −3 1/8 degrees. A story that adds, or that rises, is a different expression.'}, 'The temperature drops 3¾ degrees every hour. What is the total change after 5/6 of an hour?', ['The temperature rises 3¾ degrees every hour. What is the total change after 5/6 of an hour?', 'The temperature drops 3¾ degrees, then drops 5/6 of a degree more. What is the total change?', 'The temperature drops 3¾ degrees, then rises 5/6 of a degree. What is the total change?']))
];
const PARTS_T = [['A', 'Questions 1–5', 1, 10, 'Signs, number lines, rivers'], ['B', 'Questions 6–10', 11, 16, 'Order of ops, opposites, stories']];

const LAB_T = {
  h1:'Flock Quest', kick:'<b>Grade 7</b> · Module 2 · Practice test',
  learn:{title:'5 skills for the practice test', sub:'Open one, play with it, then practice 5. Number 10 has its own story lab.', emoji:'🧪'},
  guide:{title:'Module 2 practice test', sub:'All 10 questions in order, graded against the answer key.', emoji:'📋'},
  boss:{name:'Mr. Mix-Up', art:null, blurb:'15 new problems from all 5 test skills. Answers come at the end.', btn:'Face Mr. Mix-Up', foot:'90% or better wins. New problems every try.', win:'Mix-Up is sorted out! 🎉', hurt:'Close! Fix the misses.', lose:'Review the story lab and try again.'},
  matchSkill:33, stepSkill:35,
  keypad:'Negative: − · Fraction: 3/4 · Mixed: 3 ␣ 1/4 · Decimal: .'
};
const READY_T = ['I can tell if a sum or product is positive, zero or negative without solving it.', 'I know opposites (additive inverses) add up to 0.', 'I can read a number line with decimals.', 'I can write −4 − 3 as −4 + (−3).', 'I can find all the expressions equivalent to a division.', 'I can follow the order of operations with fractions, mixed numbers and exponents.', 'I can write a fraction as a decimal, with a bar for repeats.', 'I can write a real-world story for a negative × a fraction, like −3¾(5/6).', 'I can say what a negative answer means in a story.'];
const SHORT_T = {
  'Additive inverse':'A number that adds with it to make 0', 'Opposites':'Same distance from 0, on different sides', 'Absolute value':'A number’s distance from 0', 'Equivalent':'Different expressions with the same value',
  'Repeating decimal':'A decimal whose digits loop forever', 'Order of operations':'Parentheses, exponents, × ÷, then + −', 'Rate':'An amount per 1 unit, like 3¾ degrees per hour', 'Scenario':'A real-world story that matches an expression'
};
const STEPS_T = [['Read the expression out loud', '“Negative 3¾ times 5/6.”'], ['Pick who or what changes', 'A temperature, a diver, money…'], ['Say the rate', 'It drops 3¾ every hour.'], ['Say for how long', 'For 5/6 of an hour.'], ['Check the sign', 'A drop or loss is negative.']];
const CARDS_T = [
  [31, 'Sum with a bigger negative', 'The sum is <b>negative</b>. The number with the larger size wins the sign.'], [31, 'Product of 3 negatives', '<b>Negative</b>. An odd number of negatives is negative, an even number is positive.'], [31, '0(7 − 12) ÷ 5', '<b>Zero.</b> 0 times anything is 0.'],
  [32, '−3.2 + (−2.2)', '<b>−5.4</b>. Left 3.2, then left 2.2.'], [32, '−12 + 18 + 8(−2.6)', '<b>−14.8</b>, which is 14.8 cm below normal.'],
  [33, '−4 − 3', 'Add the opposite: <b>−4 + (−3)</b>'], [33, 'Opposites', 'Like 5 and −5. They add to <b>0</b>.'], [33, 'Equivalent to −14 ÷ (−6)', '14/6, 7/3, 2 1/3, −14(−1/6), −(−14/6)…'],
  [34, '7 ÷ (−3/4) + (−2)³', '−28/3 − 8 = <b>−52/3</b> = −17 1/3'], [34, '5 1/8 + (−6) − 5/4', '<b>−17/8</b> = −2 1/8'], [34, '12/11 as a decimal', '<b>1.090909…</b> with the bar over 09'],
  [35, '−3¾(5/6)', 'A rate (−3¾ per hour) × a fraction of time (5/6 of an hour) = <b>−3 1/8</b>'], [35, 'A story for opposites', 'Deposit $5, then withdraw $5. The total is 0.'], [35, 'A negative total means…', 'A drop, a loss, or <b>below</b> where you started.']
];
function gmSign(){ const q = pick(SIGNT)(); return {prompt:`🎯 <span class="exs">${q.h}</span>`, choices:['Positive', 'Zero', 'Negative'], answer:q.a, cols:3, big:true, why:q.w, val:q.a}; }
function gmZero(){ const n = rnd(11, 99) / 10, neg = Math.random() < .5, all = shuffle([neg ? n : -n, neg ? -n : n, 0, Math.round((n + 1) * 10) / 10].map(sg)); return {prompt:`🪞 <span class="exs">${neg ? '−' : ''}${N(n)} + □ = 0</span>`, choices:all, answer:all.indexOf(sg(neg ? n : -n)), cols:2, why:`The opposite of ${neg ? '−' : ''}${N(n)} is ${neg ? '' : '−'}${N(n)}.`, val:n}; }
function gmStory(){ let q; do q = gStory(); while (q.type !== 'mc'); return {prompt:'📖 ' + q.prompt, choices:q.choices, answer:q.answer, cols:1, why:q.why, val:q.answer}; }
const GAMES_T = [
  {id:'tsign', e:'🎯', name:'Sign Sense', d:'+, 0 or −? 45 seconds', u:'w', skill:31, time:45, par:12, gen:gmSign, how:'Tap positive, zero or negative. No need to find the exact value. Go fast!'},
  {id:'tmatch', e:'🧩', name:'Word Match', d:'Match the math words', u:'x', custom:matchGame},
  {id:'tsteps', e:'🪜', name:'Story Steps', d:'Build a story in order', u:'d', custom:stepGame},
  {id:'tstory', e:'📖', name:'Pick the Story', d:'Which story fits?', u:'d', skill:35, rounds:6, par:6, gen:gmStory, how:'Read the expression, then pick the story that matches. 6 rounds.'},
  {id:'tzero', e:'🪞', name:'Make Zero', d:'Find the opposite', u:'x', skill:33, rounds:8, par:8, gen:gmZero, how:'Opposites add to 0. Pick the number that makes zero. 8 rounds.'},
  {id:'tcards', e:'🃏', name:'Flash Cards', d:'Flip. Swipe. Learn.', u:'w', custom:cardsGame}
];
