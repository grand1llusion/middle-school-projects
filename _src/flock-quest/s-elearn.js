/* ---------- TOPIC E · LEARN LABS (Energy) ---------- */

/* 101 · kinetic or potential: slide a cart along a track and watch the energy trade */
L[101] = box => {
  let x = 0;
  const hf = p => { const d = (50 - p) / 50; return d * d; };
  const fig = h('div',{class:'stage',style:'padding:4px'}), peV = h('b',{}), keV = h('b',{}), peB = h('i'), keB = h('i'), note = h('div',{class:'c',style:'font-weight:700;min-height:44px'});
  const paint = () => {
    const pts = []; for (let p = 0; p <= 100; p += 4) pts.push(`${(20 + p * 2.8).toFixed(1)},${(118 - hf(p) * 88).toFixed(1)}`);
    const cx = 20 + x * 2.8, cy = 118 - hf(x) * 88, pe = Math.round(hf(x) * 100), ke = 100 - pe;
    fig.innerHTML = `<svg class="fx" viewBox="0 0 320 140" role="img" aria-label="A cart on a track with ${pe} percent potential energy" data-pe="${pe}" data-ke="${ke}"><line x1="10" x2="310" y1="126" y2="126" stroke="var(--mut)" stroke-width="2"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/><circle cx="${cx.toFixed(1)}" cy="${(cy - 11).toFixed(1)}" r="11" fill="var(--hl)" stroke="var(--ink)" stroke-width="2.5"/></svg>`;
    peV.textContent = pe + '%'; keV.textContent = ke + '%'; peB.style.width = pe + '%'; keB.style.width = ke + '%';
    note.textContent = pe === 100 ? 'At the very top the cart is not moving. All of its energy is stored: potential.' : ke === 100 ? 'At the bottom it moves fastest. All of its energy is motion: kinetic.' : pe > 50 ? 'High up: mostly stored (potential), a little moving.' : 'Low and fast: mostly motion (kinetic).';
  };
  const sl = slider('Where is the cart?', 0, 100, 1, 0, v => { x = v; paint(); });
  const verdict = h('div',{class:'work card pad'}, 'Tap an example below.');
  const ex = shuffle([...sample(KP_K, 3).map(e => [e[0], e[1], 0]), ...sample(KP_P, 3).map(e => [e[0], e[1], 1])]);
  box.append(rule('<b>Potential</b> energy is stored. <b>Kinetic</b> energy is moving. A cart trades one for the other.'), fig,
    h('div',{class:'col',style:'gap:6px'}, h('div',{class:'row sp'}, h('span',{class:'lbl'},'🔋 Potential (stored)'), peV), h('div',{class:'meter',style:'height:16px'}, peB), h('div',{class:'row sp'}, h('span',{class:'lbl'},'⚡ Kinetic (moving)'), keV), h('div',{class:'meter',style:'height:16px'}, keB)),
    note, ...sl.el, chips([['Top', 0], ['Halfway down', 25], ['Bottom', 50], ['Up the far side', 75]], v => { x = v; sl.set(v); paint(); }),
    h('div',{class:'lbl'},'Kinetic or potential? Tap one'), chips(ex.map(e => [e[0], e]), e => { verdict.innerHTML = `<b>${e[2] ? '🔋 Potential' : '⚡ Kinetic'}.</b> ${e[1]}`; }), verdict);
  paint();
};

/* 102 · forms of energy explorer */
L[102] = box => {
  const card = h('div',{class:'card pad col c'});
  const paint = k => {
    const f = FORMS[k];
    card.innerHTML = `<div style="font-size:46px;line-height:1">${f.e}</div><div class="big-out" style="font-size:24px">${f.n} energy</div><div class="tag">${f.k === 'K' ? '⚡ Kinetic (moving)' : f.k === 'P' ? '🔋 Potential (stored)' : 'Push or pull'}</div><div>${f.def}</div><div class="hint">Examples: ${f.ex.join(', ')}</div><div class="hint">Comes from: ${f.src}</div>`;
  };
  const kin = FORM_ORDER.concat(['wind']).filter(k => FORMS[k].k === 'K'), pot = FORM_ORDER.filter(k => FORMS[k].k === 'P');
  const map = h('div',{class:'grid2'}, h('div',{class:'card pad col',style:'gap:4px'}, h('b',{},'⚡ Kinetic'), ...kin.map(k => h('div',{class:'hint',style:'color:var(--ink)'}, `${FORMS[k].e} ${FORMS[k].n}`))),
    h('div',{class:'card pad col',style:'gap:4px'}, h('b',{},'🔋 Potential'), ...pot.map(k => h('div',{class:'hint',style:'color:var(--ink)'}, `${FORMS[k].e} ${FORMS[k].n}`))));
  box.append(rule('Energy shows up in many <b>forms</b>. Tap one to meet it.'), card, chips(FORM_ORDER.concat(['wind', 'magnetic']).map(k => [`${FORMS[k].e} ${FORMS[k].n}`, k]), paint), h('div',{class:'lbl'},'Which are moving and which are stored?'), map);
  paint('mechanical');
};

/* 103 · energy facts: hot particles move faster, and sound needs air */
L[103] = box => {
  let temp = 20; const NS = 14, dots = Array.from({length:NS}, (_, i) => ({x:20 + (i % 5) * 58 + rnd(-8, 8), y:22 + Math.floor(i / 5) * 34 + rnd(-6, 6), a:Math.random() * 6.283}));
  const fig = h('div',{class:'stage',style:'padding:4px'}), say = h('div',{class:'c',style:'font-weight:700;min-height:44px'});
  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spd = () => .4 + temp / 100 * 4.2;
  const hot = () => Math.round(temp / 100 * 255), col = () => `rgb(${60 + Math.round(temp / 100 * 170)},${110 - Math.round(temp / 100 * 40)},${190 - Math.round(temp / 100 * 150)})`;
  const draw = () => {
    fig.innerHTML = `<svg class="fx" viewBox="0 0 320 120" role="img" aria-label="Particles moving at temperature ${temp}" data-temp="${temp}"><rect x="2" y="2" width="316" height="116" rx="10" fill="var(--surf)" stroke="var(--line)" stroke-width="2"/>${dots.map(d => `<line x1="${d.x.toFixed(1)}" y1="${d.y.toFixed(1)}" x2="${(d.x - Math.cos(d.a) * spd() * 4).toFixed(1)}" y2="${(d.y - Math.sin(d.a) * spd() * 4).toFixed(1)}" stroke="${col()}" stroke-width="3" opacity=".45" stroke-linecap="round"/><circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="7" fill="${col()}"/>`).join('')}</svg>`;
    say.textContent = temp < 30 ? 'Cold: the particles creep along slowly.' : temp < 70 ? 'Warmer: the particles move faster.' : 'Hot: the particles zoom around. That is more thermal energy.';
  };
  const step = () => { dots.forEach(d => { d.x += Math.cos(d.a) * spd(); d.y += Math.sin(d.a) * spd(); if (d.x < 10 || d.x > 310){ d.a = Math.PI - d.a; d.x = Math.max(10, Math.min(310, d.x)); } if (d.y < 10 || d.y > 110){ d.a = -d.a; d.y = Math.max(10, Math.min(110, d.y)); } }); draw(); };
  const iv = still ? null : setInterval(step, 60); cleanup = () => { if (iv) clearInterval(iv); };
  const sl = slider('Temperature', 0, 100, 1, temp, v => { temp = v; draw(); });
  let air = true;
  const jar = h('div',{class:'stage',style:'padding:4px'}), jarSay = h('div',{class:'c',style:'font-weight:700;min-height:44px'}), pump = h('button',{class:'btn hlb'});
  const paintJar = () => {
    const arcs = air ? [0, 1, 2].map(i => `<path d="M${112 + i * 30} 52q10 12 0 24" fill="none" stroke="var(--d)" stroke-width="3" stroke-linecap="round" opacity="${.9 - i * .25}"/>`).join('') : '';
    const airDots = air ? Array.from({length:18}, (_, i) => `<circle cx="${96 + (i % 6) * 26 + (i % 2) * 6}" cy="${36 + Math.floor(i / 6) * 26}" r="3" fill="var(--mut)" opacity=".5"/>`).join('') : '';
    jar.innerHTML = `<svg class="fx" viewBox="0 0 320 130" role="img" aria-label="${air ? 'A bell in air, sound waves reach the ear' : 'A bell in a vacuum, no sound waves'}" data-air="${air ? 1 : 0}"><rect x="84" y="14" width="152" height="98" rx="14" fill="var(--surf)" stroke="var(--ink)" stroke-width="3"/>${airDots}${arcs}<text x="150" y="70" font-size="30" text-anchor="middle">🔔</text><text x="276" y="72" font-size="30" text-anchor="middle">👂</text><text x="36" y="72" font-size="26" text-anchor="middle">🔦</text><path d="M52 66h28" stroke="var(--hl)" stroke-width="4" stroke-dasharray="4 4" stroke-linecap="round"/></svg>`;
    jarSay.innerHTML = air ? '🔊 The bell shakes the air, and the vibrations carry sound to your ear.' : '🔇 No air to vibrate, so no sound. But light (radiant energy) still crosses a vacuum. That is how sunlight reaches Earth.';
    pump.textContent = air ? '🫧 Pump the air out' : '💨 Let the air back in';
  };
  pump.addEventListener('click', () => { air = !air; paintJar(); });
  box.append(rule('<b>Thermal energy</b> is the motion of particles. <b>Sound</b> needs matter to travel through.'), fig, say, ...sl.el, chips([['Freezing', 5], ['Room', 30], ['Hot', 85]], v => { temp = v; sl.set(v); draw(); }), h('div',{class:'lbl'},'Can sound cross empty space?'), jar, jarSay, pump,
    h('div',{class:'work card pad'}, h('div',{html:'The unit of energy is the <b>Joule (J)</b>.'}), h('div',{html:'Most energy on Earth first came from the <b>Sun</b>.'}), h('div',{html:'Energy is never created or destroyed. It <b>changes form</b>.'})));
  draw(); paintJar();
};

/* 104 · energy changes */
L[104] = box => {
  const chain = h('div',{class:'card pad col c'}), why = h('div',{class:'work card pad'});
  const badge = k => `<span class="eb"><span class="e">${FORMS[k].e}</span>${FORMS[k].n}</span>`;
  const paint = c => {
    const ks = c.mid ? [c.from, c.mid, c.to] : [c.from, c.to];
    chain.innerHTML = `<div style="font-size:34px;line-height:1">${c.pic}</div><div class="lbl">${c.what}</div><div class="ech">${ks.map(badge).join('<span class="ar">→</span>')}</div>`;
    why.replaceChildren(h('div',{html:c.why}), h('div',{html:'The <b>total</b> energy stays the same. Some usually leaks out as <b>thermal</b> (heat) energy.'}));
  };
  box.append(rule('Energy never disappears. It <b>changes form</b>: a battery, a toaster and a plant each change one form into another.'), chain, why,
    h('div',{class:'lbl'},'Tap a device'), chips(['apple', 'flash', 'lamp', 'car', 'plant', 'toaster', 'solar', 'dam', 'bow', 'reactor'].map(id => { const c = convById(id); return [`${c.pic}`, c]; }), paint));
  paint(convById('flash'));
};

/* 105 · read the graph */
L[105] = box => {
  const items = FIX.items, u = 'Calories'; let T = 150; const sel = new Set(); let tt = 2;
  const fig = h('div',{class:'stage',style:'padding:4px'}), tally = h('div',{class:'work card pad'}), cite = h('div',{class:'hint c',style:'min-height:34px'}), eb = h('div',{class:'row',style:'gap:6px'});
  const paint = () => {
    fig.innerHTML = barSVG(items, {unit:u, T, sel});
    const c = cntAbove(items, T), agree = c >= 4;
    tally.replaceChildren(h('div',{html:`Claim: “Most of these snacks are above <b>${comma(T)}</b> Calories.”`}), h('div',{html:`${c} of 7 bars are above the line. That is ${agree ? 'more than half' : 'not more than half'}, so you <b>${agree ? 'agree' : 'disagree'}</b>.`}));
    const side = [...sel].map(i => (items[i].v > T) === agree);
    cite.innerHTML = sel.size < 2 ? `Tap two bars below to use as evidence (${sel.size} of 2).` : side.every(Boolean) ? `✓ Two pieces of evidence: ${[...sel].map(i => `${items[i].n} (${items[i].v})`).join(' and ')}. They back up your ${agree ? 'agree' : 'disagree'}.` : 'Those bars do not back up your answer. Pick bars that are on the same side as your answer.';
    eb.querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', sel.has(i)));
  };
  items.forEach((it, i) => eb.append(h('button',{class:'chip',style:'min-height:34px;font-size:14px',onclick:() => { if (sel.has(i)) sel.delete(i); else { if (sel.size >= 2) sel.delete([...sel][0]); sel.add(i); } paint(); }}, it.n)));
  const sl = slider('Claim line (Calories)', 0, 400, 5, T, v => { T = v; paint(); });
  const E = 64, k = 4, line = h('div',{class:'stage',style:'padding:4px',html:lineSVG(E, k)}), read = h('div',{class:'work card pad'});
  const paintLine = () => read.replaceChildren(h('div',{html:`At <b>${tt} s</b>: PE = <b>${peAt(E, k, tt)} J</b>, KE = <b>${keAt(E, k, tt)} J</b>`}), h('div',{html:`${peAt(E, k, tt)} + ${keAt(E, k, tt)} = <b>${E} J</b>. The total never changes.`}));
  const sl2 = slider('Seconds falling', 0, 4, 1, tt, v => { tt = v; paintLine(); });
  box.append(rule('Back up a claim with <b>two data points</b> from the graph. “Most” means more than half.'), fig, ...sl.el, tally, h('div',{class:'lbl'},'Pick two bars as evidence'), eb, cite,
    h('div',{class:'lbl'},'A falling object: PE trades for KE'), line, ...sl2.el, read);
  paint(); paintLine();
};
