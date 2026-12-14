/* ---------- MODULE 2 PRACTICE TEST · LEARN LABS ---------- */

/* 31 · sign sense */
L[31] = box => {
  let a = -4, b = 7;
  const out = workBox(), fig = h('div',{class:'stage',style:'padding:4px'});
  const paint = () => {
    const sum = a + b, prod = a * b, big = Math.abs(a) > Math.abs(b) ? a : Math.abs(b) > Math.abs(a) ? b : 0;
    fig.innerHTML = nline({min:-18, max:18, tick:2, lab:6, fs:10, pts:[{x:a, t:'a', c:'var(--w)'}, {x:b, t:'b', c:'var(--d)'}]});
    out.replaceChildren(h('div',{html:`<b>${N(a)} + ${pn(b)} = ${N(sum)}</b> · ${sum === 0 ? 'opposites add to zero' : `the number with the bigger size (${N(big)}) sets the sign`}`}), h('div',{html:`<b>${N(a)} × ${pn(b)} = ${N(prod)}</b> · ${prod === 0 ? 'zero times anything is zero' : (a < 0) === (b < 0) ? 'same signs, even number of negatives: positive' : 'different signs, odd number of negatives: negative'}`}));
  };
  box.append(rule('<b>Sums</b>: the bigger size wins the sign. <b>Products</b>: an even number of negatives is positive, odd is negative.'), fig, ...slider('a', -9, 9, 1, a, v => { a = v; paint(); }).el, ...slider('b', -9, 9, 1, b, v => { b = v; paint(); }).el, out);
  paint();
};
/* 32 · hops with decimals */
L[32] = box => {
  let x = -3.2, y = -2.2;
  const fig = h('div',{class:'stage',style:'padding:4px'}), out = cardBox();
  const paint = () => {
    const e = Math.round((x + y) * 10) / 10, lo = Math.floor(Math.min(0, x, e)) - 1, hi = Math.ceil(Math.max(0, x, e)) + 1;
    fig.innerHTML = nline({min:lo, max:hi, tick:1, lab:1, arr:[{a:0, b:x, c:'var(--w)', t:N(x)}, {a:x, b:e, c:'var(--x)', t:(y < 0 ? '' : '+') + N(y)}]});
    out.innerHTML = `<div class="big-out" style="font-size:24px">${N(x)} + ${pn(y)} = <span class="hl">${N(e)}</span></div><div class="hint">${e < 0 ? 'A negative total means below zero.' : e > 0 ? 'A positive total means above zero.' : 'They cancel. That is zero.'}</div>`;
  };
  box.append(rule('Start at 0. A negative number hops <b>left</b>, a positive number hops <b>right</b>. Then add up where you land.'), fig, ...slider('First change', -6, 6, .1, x, v => { x = v; paint(); }).el, ...slider('Second change', -6, 6, .1, y, v => { y = v; paint(); }).el, out,
    h('div',{class:'lbl'},'The river problem'), h('div',{class:'work card pad'}, h('div',{html:'−12 + 18 + 8(−2.6)'}), h('div',{html:'8 days of −2.6 is 8(−2.6) = <b>−20.8</b>'}), h('div',{html:'−12 + 18 = 6, and 6 − 20.8 = <b>−14.8</b>'}), h('div',{html:'<b>14.8 cm below normal</b>: negative means below.'})));
  paint();
};
/* 33 · opposites, add the opposite and equivalent divisions */
L[33] = box => {
  let n = 5, a = -4, b = 3;
  const o1 = cardBox(), o2 = workBox(), fig = h('div',{class:'stage',style:'padding:4px'});
  const paint = () => {
    fig.innerHTML = nline({min:-10, max:10, tick:1, lab:2, fs:10, pts:[{x:n, t:N(n), c:'var(--w)'}, {x:-n, t:N(-n), c:'var(--d)'}]});
    o1.innerHTML = `<div class="big-out" style="font-size:24px">${N(n)} + ${pn(-n)} = <span class="hl">0</span></div><div class="hint">Opposites sit the same distance from 0 on different sides.</div>`;
    o2.replaceChildren(h('div',{html:`${N(a)} − ${pn(b)} = <b>${N(a)} + ${pn(-b)}</b>`}), h('div',{html:`Value: <b>${N(a - b)}</b>. Subtracting is adding the opposite.`}));
  };
  box.append(rule('<b>Opposites</b> add to 0. <b>Subtracting</b> a number is the same as <b>adding its opposite</b>.'), fig, ...slider('A number', -9, 9, 1, n, v => { n = v; paint(); }).el, o1, h('div',{class:'lbl'},'Rewrite a subtraction'), ...slider('First number', -9, 9, 1, a, v => { a = v; paint(); }).el, ...slider('Number you subtract', -9, 9, 1, b, v => { b = v; paint(); }).el, o2,
    h('div',{class:'lbl'},'Equivalent forms of −14 ÷ (−6)'), h('div',{class:'work card pad'}, h('div',{html:`${fr('−14', '−6')} · ${fr(14, 6)} · 2${fr(1, 3)} · −14(−${fr(1, 6)}) · −(${fr('−14', 6)})`}), h('div',{html:'All equal 14/6 = 2⅓. Not equal: −14/6 (wrong sign), 2.2 (too small).'})));
  paint();
};
/* 34 · order of operations, then fractions as decimals */
L[34] = box => {
  const EXS = [
    ['7 ÷ (−3/4) + (−2)³', ['Exponent: (−2)³ = −8', 'Divide: 7 ÷ (−3/4) = 7 × (−4/3) = −28/3', 'Add: −28/3 + (−8) = −28/3 − 24/3', 'Answer: <b>−52/3</b> = −17 1/3']],
    ['5 1/8 + (−6) − 5/4', ['Common bottom 8: 41/8 + (−48/8) − 10/8', 'Left to right: 41/8 − 48/8 = −7/8', 'Then −7/8 − 10/8', 'Answer: <b>−17/8</b> = −2 1/8']],
    ['−12 + 18 + 8(−2.6)', ['Multiply first: 8(−2.6) = −20.8', 'Add left to right: −12 + 18 = 6', '6 + (−20.8)', 'Answer: <b>−14.8</b>']]
  ];
  let ei = 0, si = 0;
  const head = h('div',{class:'big-out c',style:'font-size:22px'}), steps = workBox(), nextB = h('button',{class:'btn hlb'}, 'Next step');
  const paintE = () => { head.textContent = EXS[ei][0]; steps.replaceChildren(...EXS[ei][1].slice(0, si).map(t => h('div',{html:t}))); nextB.disabled = si >= EXS[ei][1].length; nextB.textContent = si ? 'Next step' : 'Show step 1'; };
  nextB.addEventListener('click', () => { si++; paintE(); });
  const fig = h('div',{class:'card pad col c'}); let fi = 1;
  const FR = [[1, 3], [12, 11], [7, 8], [5, 6], [4, 9]];
  const paintF = () => { const [p, q] = FR[fi], e = expand(p, q); fig.innerHTML = `<div class="big-out" style="font-size:24px">${fr(p, q)} = ${barTxt(e, false)}</div><div class="hint">${e.rep.length ? 'The digits under the bar repeat forever.' : 'It stops.'}</div>`; };
  box.append(rule('<b>Order of operations</b>: parentheses, exponents, then × ÷ left to right, then + − left to right.'), chips(EXS.map((x, i) => ['Try ' + (i + 1), i]), i => { ei = i; si = 0; paintE(); }), head, steps, nextB,
    h('div',{class:'lbl'},'Fractions as decimals'), chips(FR.map(([p, q], i) => [`${p}/${q}`, i]), i => { fi = i; paintF(); }), fig);
  paintE(); paintF();
};
/* 35 · Number 10: tell the story */
const STF = ['A cold front can drop the temperature by 20°F in a few hours.', 'Divers go down slowly on purpose so their ears can adjust.', 'Money you spend makes your balance go down, a negative change.', 'Ice melts faster in warm air, so a bigger rate means a bigger negative change.', 'Elevation is measured from sea level, so going down is a negative change.', 'A balloon sinks when it is heavier than the air around it.'];
L[35] = box => {
  let ci = 0, pi = 0;
  const PAIRS = [[RATES[0], FRS[0]], [RATES[1], FRS[1]], [RATES[2], FRS[2]]];
  const bar = h('div',{class:'stage',style:'padding:4px'}), story = cardBox(), map = workBox(), fact = h('div',{class:'rule'});
  const paint = () => {
    const c = STC[ci], [r, f] = PAIRS[pi], tot = prodQ(r, f), W = 300, seg = W / f[2];
    bar.innerHTML = `<svg class="fx" viewBox="0 0 320 84" role="img" aria-label="A bar cut into ${f[2]} equal parts with ${f[1]} shaded" data-n="${f[1]}" data-d="${f[2]}"><text x="160" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">1 ${c.per}: ${r[0]} ${c.u}</text>${Array.from({length:f[2]}, (_, i) => `<rect x="${(10 + i * seg).toFixed(1)}" y="26" width="${(seg - 3).toFixed(1)}" height="28" rx="4" fill="${i < f[1] ? 'var(--w)' : 'none'}" opacity="${i < f[1] ? .6 : 1}" stroke="var(--w)" stroke-width="2"/>`).join('')}<text x="160" y="76" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">only ${f[1]} of ${f[2]} parts → ${f[0]} of ${c.art} ${c.per}</text></svg>`;
    story.innerHTML = `<div class="lbl">The expression</div><div class="big-out" style="font-size:26px">${exprP(r, f)}</div><div class="lbl">A story that fits ${c.e}</div><div style="font-weight:700">${c.who} ${c.act} <span class="hl">${r[0]} ${c.u}</span> every ${c.per}. What is the total change after <span class="hl">${f[0]}</span> of ${c.art} ${c.per}?</div><div class="hint">Answer: <b>${fmt(mk(tot, 'f'))}</b> ${c.u}</div>`;
    map.replaceChildren(h('div',{html:`<b>−${r[0]}</b> → ${c.who.toLowerCase()} ${c.act} ${r[0]} ${c.u} <b>each ${c.per}</b> (the rate)`}), h('div',{html:`<b>(${f[0]})</b> → for <b>${f[0]} of ${c.art} ${c.per}</b> (a part of 1)`}), h('div',{html:`<b>${fmt(mk(tot, 'f'))}</b> → negative because it is a ${c.act.split(' ')[0] === 'loses' ? 'loss' : 'drop'}`}));
    fact.innerHTML = '💡 <b>Fact:</b> ' + STF[ci];
  };
  const wrong = workBox(); wrong.append(h('div',{html:'<b>✗ “drops 3¾, then drops 5/6 more”</b>: that is adding, −3¾ + (−5/6).'}), h('div',{html:'<b>✗ “rises 3¾ every hour”</b>: rising is positive, so the answer would be +.'}), h('div',{html:'<b>✗ “drops 3¾, then rises 5/6”</b>: that is a sum with mixed signs, −3¾ + 5/6.'}));
  const facts = workBox(); facts.append(h('div',{html:'<b>Fact 1:</b> a negative number in a story means <b>down, less, loss or below</b>.'}), h('div',{html:'<b>Fact 2:</b> “times 5/6” means you take <b>5 of 6 equal parts</b> of the rate, so the answer is smaller in size than 3¾.'}), h('div',{html:'<b>Fact 3:</b> negative × positive = <b>negative</b>. The total change is a drop.'}), h('div',{html:'<b>Fact 4:</b> 3¾ × 5/6 = 15/4 × 5/6 = 75/24 = 25/8 = <b>3 1/8</b>.'}), h('div',{html:'<b>Fact 5:</b> 5/6 of an hour is <b>50 minutes</b> (60 ÷ 6 = 10, times 5).'}), h('div',{html:'<b>Fact 6:</b> every story needs 3 things: <b>who</b> changes, <b>how much per 1</b> hour, minute or day, and <b>for how long</b>.'}));
  box.append(rule('<b>−3¾(5/6)</b> reads as: a <b>drop of 3¾ per 1</b> hour (or minute, or day), for <b>5/6 of one</b>. Pick a scenario!'), chips(STC.map((c, i) => [c.e + ' ' + c.n, i]), i => { ci = i; paint(); }), bar, story, fact, h('div',{class:'lbl'},'Read each part'), map,
    h('div',{class:'lbl'},'Try other numbers'), chips([['−3¾(5/6)', 0], ['−2½(2/3)', 1], ['−4⅓(3/4)', 2]], i => { pi = i; paint(); }), h('div',{class:'lbl'},'Facts to remember'), facts, h('div',{class:'lbl'},'Watch out: these do not match'), wrong);
  paint();
};
