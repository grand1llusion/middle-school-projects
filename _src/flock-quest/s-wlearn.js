/* ---------- WEEK 16 · LEARN LABS ---------- */
const cardBox = (...k) => h('div',{class:'card pad col c'}, ...k);
const workBox = () => h('div',{class:'work card pad'});

/* 24 · compare a fraction with a decimal on one number line */
L[24] = box => {
  let n = 5, d = 4, x = 1.2;
  const fig = h('div',{class:'stage',style:'padding:4px'}), out = cardBox();
  const paint = () => {
    const v = n / d, rel = same(v, x) ? '=' : v < x ? '<' : '>';
    fig.innerHTML = nline({min:0, max:2, tick:.25, lab:.5, fs:10, pts:[{x:v, t:'F', c:'var(--w)'}, {x:x, t:'D', c:'var(--d)'}]});
    out.innerHTML = `<div class="big-out" style="font-size:26px"><span class="u-w">${fr(n, d)}</span> <b class="hl">${rel}</b> <span class="u-d">${N(x)}</span></div><div class="hint">${fr(n, d)} = ${N(Math.round(v * 1000) / 1000)} as a decimal${v > 1 ? '. Top bigger than bottom, so it is greater than 1.' : same(v, 1) ? '. Top equals bottom, so it equals exactly 1.' : '.'}</div>`;
  };
  const sn = slider('Top of the fraction', 1, 15, 1, n, v => { n = v; paint(); });
  box.append(rule('To compare a fraction and a decimal, turn the fraction into a decimal (top ÷ bottom). <b>8/8 = 1</b>, not more than 1.'), fig, ...sn.el, chips([['÷ 2', 2], ['÷ 3', 3], ['÷ 4', 4], ['÷ 5', 5], ['÷ 8', 8], ['÷ 10', 10]].map(([l, v]) => [`bottom ${v}`, v]), v => { d = v; paint(); }), ...slider('Decimal', 0, 2, .05, x, v => { x = v; paint(); }).el, out,
    (() => { const wk = workBox(); wk.append(h('div',{html:'To order decimals: line up the points and add zeros. <b>1.1 → 1.100</b> and <b>1.011 → 1.011</b>.'}), h('div',{html:'Closest to 0, ½ or 1? Do the subtraction first, then see which landmark is nearest.'})); return wk; })());
  paint();
};

/* 25 · spot it on a 0 to 1 line */
L[25] = box => {
  let v = .45;
  const fig = h('div',{class:'stage',style:'padding:4px'}), out = cardBox();
  const paint = () => { fig.innerHTML = lineFig([{x:v, t:'●', c:'var(--x)'}]); out.innerHTML = `<div class="big-out" style="font-size:26px">${N(Math.round(v * 100) / 100)}</div><div class="hint">${N(Math.round(v * 100) / 100)} is ${Math.round(v * 100)} hundredths = ${fr(Math.round(v * 100), 100)}</div>`; };
  const sl = slider('Where on the line?', 0, 1, .01, v, x => { v = x; paint(); });
  box.append(rule('Each tick on a 0 to 1 line is <b>0.1</b>. Turn every fraction into a decimal to find its spot.'), fig, ...sl.el, chips([['1/10', .1], ['0.45', .45], ['2/3', 2 / 3], ['0.85', .85]], x => { v = Math.round(x * 100) / 100; sl.set(v); paint(); }), out);
  paint();
};

/* 26 · patterns, tables and properties */
L[26] = box => {
  let a = 4, r = 2, mul = true;
  const row = h('div',{class:'card pad c',style:'font:700 22px var(--fd);overflow-wrap:anywhere'}), note = h('div',{class:'hint c'});
  const paint = () => { const s = [a]; for (let i = 1; i < 7; i++) s.push(mul ? s[i - 1] * r : s[i - 1] + r); row.innerHTML = s.map((x, i) => i < 4 ? x : `<span class="hl">${x}</span>`).join(', ') + ', …'; note.innerHTML = `Rule: <b>${mul ? '×' : '+'} ${r}</b>. The highlighted numbers are the next three.`; };
  const sa = slider('Start', 1, 12, 1, a, v => { a = v; paint(); }), sr = slider('Rule number', 2, 9, 1, r, v => { r = v; paint(); });
  box.append(rule('A pattern has a <b>rule</b>: add the same number, or multiply by the same number, every time.'), row, note, chips([['× rule', 1], ['+ rule', 0]], v => { mul = !!v; paint(); }), ...sa.el, ...sr.el,
    h('div',{class:'lbl'},'Properties'), h('div',{class:'work card pad'}, h('div',{html:'<b>Associative</b>: (12 + 4) + 8 = 12 + (4 + 8). The parentheses move.'}), h('div',{html:'<b>Commutative</b>: 12 + 4 = 4 + 12. The order moves.'}), h('div',{html:'<b>Distributive</b>: 3(2 + 5) = 3·2 + 3·5.'}), h('div',{html:'<b>Table rate</b>: $16 for 2 lawns means $8 for each lawn.'})));
  paint();
};

/* 27 · read a line graph and predict */
L[27] = box => {
  const fig = h('div',{class:'stage',style:'padding:4px'}), out = cardBox(), pred = h('div',{class:'hint c',style:'min-height:40px'});
  fig.innerHTML = lgSvg(BILLS, MONTHS);
  const info = m => { out.innerHTML = `<div class="big-out" style="font-size:24px">${MONTHS[m]}: $${N(BILLS[m])}</div><div class="hint">${m ? (BILLS[m] > BILLS[m - 1] ? 'Up' : 'Down') + ' from $' + N(BILLS[m - 1]) + ' in ' + MONTHS[m - 1] : 'The first month on the graph.'}</div>`; };
  box.append(rule('A graph shows how numbers <b>change</b>. Look at the shape of the line, then predict what comes next.'), fig, chips(MONTHS.map((m, i) => [m, i]), info), out,
    h('button',{class:'btn hlb',onclick:() => { pred.innerHTML = 'The line dropped, then <b>leveled off at $25</b>. Nobody heats a house in July or August, so both months are about <b>$25</b>.'; }},'Predict July and August'), pred);
  info(5);
};

/* 28 · area, perimeter, moves and similar triangles */
L[28] = box => {
  let l = 12, w = 14, b = 10, hh = 4, k = 4;
  const fig = h('div',{class:'stage',style:'padding:4px'}), out = workBox(), mv = h('div',{class:'hint c',style:'min-height:40px'});
  const paint = () => {
    const sx = 140 / Math.max(l, w), rw = w * sx, rh = l * sx * .6; const tw = b * 8, th = hh * 8;
    fig.innerHTML = `<svg class="fx" viewBox="0 0 320 130" role="img" aria-label="A rectangle ${l} by ${w} and a triangle with base ${b} and height ${hh}"><rect x="12" y="14" width="${rw.toFixed(0)}" height="${rh.toFixed(0)}" fill="var(--w)" opacity=".3" stroke="var(--w)" stroke-width="2"/><text x="${(12 + rw / 2).toFixed(0)}" y="${(14 + rh / 2 + 5).toFixed(0)}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">${l} × ${w}</text><polygon points="190,110 ${190 + tw},110 ${190 + tw * .4},${110 - th}" fill="var(--x)" opacity=".3" stroke="var(--x)" stroke-width="2"/><text x="${190 + tw / 2}" y="124" text-anchor="middle" font-size="11" fill="var(--ink)">base ${b}</text></svg>`;
    out.replaceChildren(h('div',{html:`Rectangle area = ${l} × ${w} = <b>${l * w}</b> square units`}), h('div',{html:`Rectangle perimeter = 2 × (${l} + ${w}) = <b>${2 * (l + w)}</b>`}), h('div',{html:`Triangle area = ½ × ${b} × ${hh} = <b>${b * hh / 2}</b>`}), h('div',{html:`Scale factor ${k}: a side of 5 becomes <b>${5 * k}</b>, and 6 becomes <b>${6 * k}</b>.`}));
  };
  box.append(rule('<b>Area</b> covers the inside (square units). <b>Perimeter</b> goes around the edge. A triangle is <b>half</b> of a rectangle.'), fig, ...slider('Length', 3, 16, 1, l, v => { l = v; paint(); }).el, ...slider('Width', 3, 16, 1, w, v => { w = v; paint(); }).el, ...slider('Triangle base', 2, 16, 2, b, v => { b = v; paint(); }).el, ...slider('Triangle height', 1, 9, 1, hh, v => { hh = v; paint(); }).el, ...slider('Scale factor', 1, 6, 1, k, v => { k = v; paint(); }).el, out,
    h('div',{class:'lbl'},'Slide, flip or turn?'), chips(MOVES.map(m => [m[0], m[1]]), t => { mv.textContent = t; }), mv);
  paint();
};

/* 29 · estimate by rounding, then check */
L[29] = box => {
  let a = 18.89, b = 40.5;
  const out = workBox();
  const paint = () => { const ra = Math.round(a), rb = Math.round(b); out.replaceChildren(h('div',{html:`Round: ${N(a)} ≈ <b>${ra}</b> and ${N(b)} ≈ <b>${rb}</b>`}), h('div',{html:`Estimate: ${ra} + ${rb} = <b>${ra + rb}</b>`}), h('div',{html:`Exact: ${N(a)} + ${N(b)} = <b>${N(Math.round((a + b) * 100) / 100)}</b>`}), h('div',{class:'hint',html:'The estimate and the exact answer should be close. If they are not, check your work.'})); };
  box.append(rule('<b>Estimate first.</b> Round each number, add the easy numbers, then check the exact answer is close.'), ...slider('First number', 10, 60, .01, a, v => { a = v; paint(); }).el, ...slider('Second number', 10, 60, .01, b, v => { b = v; paint(); }).el, out,
    h('div',{class:'lbl'},'Fact families'), h('div',{class:'work card pad'}, h('div',{html:'12 − 9 = 3 because <b>9 + 3 = 12</b>.'}), h('div',{html:'48 ÷ 8 = 6 because <b>8 × 6 = 48</b>.'}), h('div',{html:'84 × 63 → 84 × 3 = 252, 84 × 60 = 5,040, add: <b>5,292</b>.'})));
  paint();
};

/* 30 · add fractions, mixed numbers and round trips */
L[30] = box => {
  let p = 3, q = 9, one = 66.4;
  const out = workBox();
  const paint = () => { const s = Q(p + q, 10); out.replaceChildren(h('div',{html:`${fr(p, 10)} + ${fr(q, 10)} = ${fr(p + q, 10)}`}), h('div',{html:`Simplify: <b>${mixed(s)}</b>${p + q > 10 ? ' (more than 1 whole)' : ''}`}), h('div',{html:`Round trip of ${N(one)} miles: 2 × ${N(one)} = <b>${N(Math.round(one * 20) / 10)}</b> miles`})); };
  box.append(rule('Same bottom? <b>Add the tops</b>, keep the bottom, then simplify. A <b>round trip</b> is there and back, so double it.'), ...slider('First top', 1, 9, 1, p, v => { p = v; paint(); }).el, ...slider('Second top', 1, 9, 1, q, v => { q = v; paint(); }).el, ...slider('One-way miles', 10, 100, .1, one, v => { one = v; paint(); }).el, out,
    h('div',{class:'lbl'},'Mixed numbers with different bottoms'), h('div',{class:'work card pad'}, h('div',{html:`12${fr(3, 4)} + 8${fr(2, 3)}`}), h('div',{html:`Common bottom 12: 12${fr(9, 12)} + 8${fr(8, 12)}`}), h('div',{html:`Add: 20${fr(17, 12)} = <b>21${fr(5, 12)}</b>`})));
  paint();
};
