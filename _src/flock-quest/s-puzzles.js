/* ---------- DAILY PUZZLES: one of each kind per day, built from the week's lessons ---------- */
const PZ_KINDS = [
  ['conn', 'Connections', '🧩', 'Sort 16 tiles into 4 hidden groups'],
  ['word', 'Term Guess', '🔤', 'Guess the science word in 6 tries'],
  ['cross', 'Mini Crossword', '✏️', 'Fill in the grid from the clues'],
  ['chain', 'Energy Chain', '🔗', 'Fill in the energy forms']
];
const PZ_OFF = {conn:0, word:3, cross:1, chain:5};
const dayNum = ds => Math.floor(Date.parse(ds + 'T12:00:00Z') / 864e5);

/* ----- Week 7 · Energy and transformations ----- */
const PZ_CONN = [
  [['Chemical energy', ['Battery', 'Sugar', 'Gasoline', 'Firewood']], ['Thermal energy', ['Hot cocoa', 'Boiling water', 'Warm oven', 'Hot sidewalk']], ['Radiant energy', ['Sunlight', 'Flashlight beam', 'Lamp light', 'Starlight']], ['Sound energy', ['Thunder', 'Drum beat', 'Whistle', 'Barking']]],
  [['Kinetic: moving', ['Rolling ball', 'Falling raindrop', 'Sprinting kid', 'Spinning fan']], ['Elastic energy', ['Stretched rubber band', 'Compressed spring', 'Drawn bow', 'Bent diving board']], ['Gravitational energy', ['Book on a shelf', 'Boulder on a cliff', 'Skier at hilltop', 'Apple on a branch']], ['Chemical energy', ['Battery', 'Candy bar', 'Gasoline', 'Firewood']]],
  [['Electrical → light', ['Lamp', 'LED bulb', 'Night light', 'String lights']], ['Electrical → heat', ['Toaster', 'Iron', 'Electric stove', 'Heating pad']], ['Electrical → sound', ['Speaker', 'Doorbell', 'Headphones', 'Radio']], ['Electrical → motion', ['Blender', 'Electric fan', 'Washing machine', 'Power drill']]],
  [['Fuels you burn', ['Coal', 'Natural gas', 'Gasoline', 'Firewood']], ['Foods', ['Pasta', 'Banana', 'Peanut butter', 'Cereal']], ['Renewable energy makers', ['Wind turbine', 'Solar panel', 'Hydroelectric dam', 'Geothermal plant']], ['Nuclear energy words', ['Uranium', 'Fission', 'Reactor core', 'Atom’s nucleus']]],
  [['Potential-energy words', ['Stored', 'Position', 'Height', 'Waiting']], ['Kinetic-energy words', ['Moving', 'Speed', 'Flowing', 'Rolling']], ['Thermal-energy words', ['Heat', 'Temperature', 'Particles', 'Warm']], ['Energy basics', ['Joule', 'Work', 'Change', 'Transfer']]],
  [['Chemical → mechanical', ['Car engine', 'Lawn mower', 'Muscles lifting', 'Motorcycle']], ['Radiant → chemical', ['Photosynthesis', 'Leaf in sunlight', 'Growing seedling', 'Algae in a pond']], ['Gravitational → mechanical', ['Waterfall', 'Roller coaster drop', 'Skier going downhill', 'Falling apple']], ['Elastic → mechanical', ['Slingshot', 'Bow and arrow', 'Pogo stick', 'Wind-up toy']]],
  [['Mechanical energy', ['Kicking a ball', 'Shooting a basket', 'Swinging a bat', 'Throwing a football']], ['Sound energy', ['Yelling', 'Plucking a guitar', 'Clapping', 'Humming']], ['Thermal energy', ['Steaming soup', 'Hot coffee', 'Heated pan', 'Warm bath']], ['Radiant energy', ['Sunbeam', 'Laser pointer', 'Moonlight', 'Flashlight beam']]],
  [['Chemical (stored)', ['Candy', 'Gasoline', 'Battery', 'Firewood']], ['Elastic (stored)', ['Rubber band', 'Spring', 'Bow', 'Trampoline']], ['Gravitational (stored)', ['Boulder', 'Book on a shelf', 'Diver on a platform', 'Chandelier']], ['Nuclear (stored)', ['Uranium atom', 'Plutonium', 'Atomic nucleus', 'Sun’s core']]]
].map(g => ({groups:g}));

const PZ_WORD = [
  ['JOULE', 'The unit that measures energy'], ['ENERGY', 'The ability to do work or cause change'], ['KINETIC', 'Energy of motion'], ['THERMAL', 'Heat energy'], ['NUCLEAR', 'Stored in the nucleus of an atom'],
  ['CHEMICAL', 'Stored in food, batteries and fuel'], ['RADIANT', 'Light energy that travels in waves'], ['ELASTIC', 'Stored in a stretched rubber band'], ['SOUND', 'Energy that cannot cross a vacuum'], ['SOLAR', 'Energy from the Sun'],
  ['TURBINE', 'Wind spins this to make electricity'], ['BATTERY', 'Stores chemical energy to make electricity'], ['SPRING', 'Compress it and it stores elastic energy'], ['MOTION', 'Kinetic energy comes from this'], ['STORED', 'What potential energy is'],
  ['HEIGHT', 'More of this means more gravitational energy'], ['ATOM', 'Nuclear energy is stored in its nucleus'], ['PLANT', 'It turns sunlight into chemical energy'], ['CIRCUIT', 'A path electrical energy flows around'], ['VACUUM', 'Empty space where sound cannot travel'],
  ['TOASTER', 'Changes electrical energy into heat'], ['LAMP', 'Changes electrical energy into light'], ['HEAT', 'Thermal energy moving from warm to cool'], ['FOOD', 'Your body gets chemical energy from it'], ['MAGNET', 'Pushes or pulls without touching'],
  ['GRAVITY', 'Pulls things toward Earth'], ['POTENTIAL', 'Stored energy'], ['SPEED', 'Go faster and your kinetic energy rises'], ['WAVE', 'Light and sound both travel this way'], ['FUEL', 'Burned to release chemical energy'], ['CURRENT', 'Flow of electric charge']
];

/* mini crosswords: [word, row, col, A or D] */
const PZ_XW = [[["THERMAL", 4, 0, "A"], ["FUEL", 1, 6, "D"], ["HEAT", 4, 1, "D"], ["WAVE", 1, 2, "D"], ["ATOM", 4, 5, "D"]], [["NUCLEAR", 6, 0, "A"], ["JOULE", 2, 4, "D"], ["KINETIC", 0, 2, "D"], ["SOLAR", 2, 6, "D"], ["TURBINE", 1, 0, "D"]], [["CHEMICAL", 4, 0, "A"], ["LAMP", 3, 6, "D"], ["STORED", 0, 2, "D"], ["CIRCUIT", 1, 0, "D"], ["HEIGHT", 2, 4, "D"]], [["RADIANT", 5, 0, "A"], ["HEAT", 3, 4, "D"], ["SOUND", 1, 2, "D"], ["BATTERY", 0, 0, "D"], ["LIGHT", 1, 6, "D"]], [["ELASTIC", 3, 0, "A"], ["SPEED", 3, 3, "D"], ["ENERGY", 1, 0, "D"], ["VACUUM", 1, 6, "D"], ["HEAT", 0, 4, "D"]], [["CIRCUIT", 5, 0, "A"], ["BATTERY", 0, 2, "D"], ["VACUUM", 1, 4, "D"], ["CHEMICAL", 0, 0, "D"], ["PLANT", 1, 6, "D"]], [["TURBINE", 1, 0, "A"], ["ENERGY", 1, 6, "D"], ["STORED", 0, 0, "D"], ["RADIANT", 1, 2, "D"], ["LIGHT", 0, 4, "D"]], [["GRAVITY", 6, 0, "A"], ["ENERGY", 2, 0, "D"], ["KINETIC", 1, 4, "D"], ["BATTERY", 0, 6, "D"], ["STEAM", 3, 2, "D"]]];
const XW_CLUE = {"THERMAL": "Heat energy", "FUEL": "Burned to release chemical energy", "HEAT": "Thermal energy moving from warm to cool", "WAVE": "Light and sound travel as this", "ATOM": "Tiny particle with a nucleus", "NUCLEAR": "Energy stored in the nucleus of an atom", "JOULE": "Unit used to measure energy", "KINETIC": "Energy of motion", "SOLAR": "Energy from the Sun", "TURBINE": "Wind spins this to make electricity", "CHEMICAL": "Energy stored in food, fuel and batteries", "LAMP": "Changes electrical energy into light", "STORED": "What potential energy is", "CIRCUIT": "Loop that electrical energy flows around", "HEIGHT": "Higher means more gravitational energy", "RADIANT": "Light energy carried by waves", "SOUND": "Vibrations you can hear", "BATTERY": "Stores chemical energy to power a device", "LIGHT": "Radiant energy you can see", "ELASTIC": "Stretched rubber bands store this energy", "SPEED": "More of this means more kinetic energy", "ENERGY": "Ability to do work or cause change", "VACUUM": "Empty space where sound cannot travel", "PLANT": "Uses photosynthesis to make sugars", "GRAVITY": "Pulls objects toward Earth", "STEAM": "Hot water vapor that spins turbines"};

/* energy chains: nodes [emoji, label, form]; hide lists the nodes she fills in; notes explain each link */
const PZ_CHAIN = [
  {t:'Sunlight to a bike stop', n:[['☀️', 'Sunlight', 'radiant'], ['🌱', 'Plant sugars', 'chemical'], ['🚴', 'Cyclist pedaling', 'mechanical'], ['🛑', 'Warm brake pads', 'thermal']], hide:[1, 3], notes:['Plants use photosynthesis to store sunlight as chemical energy.', 'Your muscles turn chemical energy into motion.', 'Braking rubs the pads, and motion becomes thermal energy.']},
  {t:'A flashlight', n:[['🔋', 'Fresh battery', 'chemical'], ['🔌', 'Wires in the circuit', 'electrical'], ['💡', 'Glowing bulb', 'radiant'], ['🌡️', 'Warm bulb', 'thermal']], hide:[1, 2], notes:['The battery’s chemical energy pushes charge through the wires.', 'The bulb turns electrical energy into light.', 'Some energy always leaks out as heat.']},
  {t:'A hydroelectric dam', n:[['💧', 'Water behind the dam', 'gravitational'], ['🌊', 'Rushing water', 'mechanical'], ['⚙️', 'Turning generator', 'electrical'], ['🏙️', 'City lights', 'radiant']], hide:[1, 3], notes:['High water stores gravitational energy. Falling turns it into motion.', 'The moving water spins a turbine and generator that make electrical energy.', 'Lights turn electrical energy into light.']},
  {t:'A nuclear power plant', n:[['☢️', 'Uranium atoms', 'nuclear'], ['♨️', 'Hot steam', 'thermal'], ['🌀', 'Spinning turbine', 'mechanical'], ['⚡', 'Power lines', 'electrical']], hide:[1, 2], notes:['Splitting atoms releases nuclear energy as heat.', 'Steam pushes the turbine blades, so heat becomes motion.', 'The generator turns motion into electrical energy.']},
  {t:'A solar speaker', n:[['☀️', 'Sunlight', 'radiant'], ['🔆', 'Solar panel and wires', 'electrical'], ['🔊', 'Speaker', 'sound']], hide:[1, 2], notes:['A solar panel turns radiant energy into electrical energy.', 'The speaker shakes with the current, and the vibrations are sound.']},
  {t:'A wind-up toy', n:[['🔑', 'Turning the key', 'mechanical'], ['🌀', 'Tightly wound spring', 'elastic'], ['🧸', 'Toy rolling along', 'mechanical'], ['🔊', 'Whirring noise', 'sound']], hide:[1, 3], notes:['Winding squeezes the spring and stores elastic energy.', 'The spring unwinds and pushes the toy along.', 'The moving parts vibrate the air and make sound.']},
  {t:'A toaster', n:[['🔌', 'Wall outlet', 'electrical'], ['🟧', 'Hot coils', 'thermal'], ['🌟', 'Orange glow', 'radiant']], hide:[1, 2], notes:['Electrical energy flowing through the coils makes them hot.', 'Very hot coils glow, giving off light.']},
  {t:'A roller coaster', n:[['🎢', 'Cart at the top', 'gravitational'], ['💨', 'Cart zooming down', 'mechanical'], ['🛑', 'Warm brakes', 'thermal']], hide:[0, 2], notes:['Rolling down trades stored height energy for motion.', 'Brakes rub, and motion turns into thermal energy.']},
  {t:'A bow and arrow', n:[['💪', 'Archer pulling back', 'mechanical'], ['🏹', 'Drawn bow', 'elastic'], ['➡️', 'Flying arrow', 'mechanical'], ['🌡️', 'Warm target', 'thermal']], hide:[1, 3], notes:['Bending the bow stores elastic energy.', 'Letting go turns that stored energy into motion.', 'The arrow stops and its motion becomes thermal energy.']},
  {t:'A campfire', n:[['🪵', 'Firewood', 'chemical'], ['🔥', 'Burning flames', 'thermal'], ['🌟', 'Glow you can see', 'radiant']], hide:[1, 2], notes:['Burning breaks particles apart and releases thermal energy.', 'Hot flames also give off light.']},
  {t:'Eating lunch', n:[['🥪', 'Sandwich', 'chemical'], ['🏃', 'Runner at recess', 'mechanical'], ['🥵', 'Warm, sweaty runner', 'thermal']], hide:[0, 2], notes:['Your body turns the sandwich’s chemical energy into motion.', 'Some energy always becomes thermal energy.']}
];
const CHAIN_FORMS = ['chemical', 'electrical', 'gravitational', 'mechanical', 'nuclear', 'radiant', 'sound', 'thermal', 'elastic'];

let PZ_CUR = {forms:null, list:null, clues:null, ask:'form of energy', head:'Forms of energy', pre:''};
const PZ_PACKS = {
  sci:{name:'Week 7 · Energy', blurb:'Kinetic and potential energy, forms of energy and energy changes.', conn:PZ_CONN, word:PZ_WORD, cross:PZ_XW, chain:PZ_CHAIN}
};
const pzPick = (pack, kind, ds) => { const b = pack[kind]; return b[((dayNum(ds) + PZ_OFF[kind]) % b.length + b.length) % b.length]; };

/* ----- shared keyboard ----- */
function pzKeys(onKey, extra){
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], map = {}, el = h('div',{class:'kb'});
  rows.forEach((r, i) => { const row = h('div',{class:'kbr'}); if (i === 2 && extra && extra.enter) row.append(h('button',{class:'k wide','data-k':'ENTER',onclick:() => onKey('ENTER')}, 'Enter')); [...r].forEach(ch => { const b = h('button',{class:'k','data-k':ch,onclick:() => onKey(ch)}, ch); map[ch] = b; row.append(b); }); if (i === 2) row.append(h('button',{class:'k wide','data-k':'BACK','aria-label':'Backspace',onclick:() => onKey('BACK')}, '⌫')); el.append(row); });
  return {el, map};
}
function pzListen(onKey){
  const kd = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (/^[a-zA-Z]$/.test(k)) onKey(k.toUpperCase()); else if (k === 'Backspace') onKey('BACK'); else if (k === 'Enter'){ e.preventDefault(); onKey('ENTER'); } };
  document.addEventListener('keydown', kd); cleanup = () => document.removeEventListener('keydown', kd);
}

/* ----- Connections ----- */
function playConn(box, P, done){
  const groups = P.groups.map((g, i) => ({name:g[0], items:g[1], lv:i}));
  let tiles = shuffle(groups.flatMap(g => g.items.map(t => ({t, g:g.lv})))), sel = [], solved = [], lives = 4, over = false;
  const area = h('div',{class:'col'});
  const finish = win => {
    over = true; groups.forEach(g => { if (!solved.includes(g)) solved.push(g); }); solved.sort((a, b) => a.lv - b.lv); sel = [];
    paint(); done(win, h('div',{class:'hint'}, win ? 'You found every group.' : 'The rest of the groups are shown above.'));
  };
  const paint = () => {
    const free = tiles.filter(x => !solved.some(g => g.lv === x.g));
    area.replaceChildren(
      h('div',{class:'row sp'}, h('span',{class:'hint'}, over ? '' : 'Pick 4 that belong together.'), h('span',{class:'lives','aria-label':lives + ' mistakes left'}, '●'.repeat(lives) + '○'.repeat(4 - lives))),
      ...solved.map(g => h('div',{class:'cn-row c' + g.lv}, h('b',{}, g.name), h('span',{}, g.items.join(' · ')))),
      free.length ? h('div',{class:'cn-grid'}, free.map(x => h('button',{class:'cn-t' + (sel.includes(x) ? ' sel' : ''),'aria-pressed':sel.includes(x) ? 'true' : 'false',onclick:() => { if (over) return; const i = sel.indexOf(x); if (i >= 0) sel.splice(i, 1); else if (sel.length < 4) sel.push(x); paint(); }}, x.t))) : null,
      over ? null : h('div',{class:'grid2'}, h('button',{class:'btn ghost',onclick:() => { tiles = shuffle(tiles); paint(); }}, 'Shuffle'), h('button',{class:'btn ghost',onclick:() => { sel = []; paint(); }}, 'Deselect all')),
      over ? null : h('button',{class:'btn hlb',disabled:sel.length !== 4,onclick:submit}, 'Submit'));
  };
  const submit = () => {
    if (sel.length !== 4 || over) return;
    const cnt = {}; sel.forEach(x => cnt[x.g] = (cnt[x.g] || 0) + 1); const top = Math.max(...Object.values(cnt)), lv = +Object.keys(cnt).find(k => cnt[k] === top);
    if (top === 4){ solved.push(groups[lv]); sel = []; if (solved.length === 4) return finish(true); toast('Group found!'); paint(); }
    else { lives--; toast(top === 3 ? 'One away!' : 'Not a group'); sel = []; if (lives <= 0) return finish(false); paint(); }
  };
  box.append(area); paint();
}

/* ----- Term Guess (Wordle-style) ----- */
function playWord(box, P, done){
  const word = P[0].toUpperCase(), n = word.length, MAX = 6; let rows = [], cur = '', over = false;
  const grid = h('div',{class:'wd-grid',style:`grid-template-columns:repeat(${n},1fr);max-width:${Math.min(n * 44, 320)}px`}), hint = h('div',{class:'hint c'}, `${n} letters · Clue: ${P[1]}`), kb = pzKeys(key, {enter:true});
  const score = g => { const res = Array(n).fill('x'), left = {}; [...word].forEach((c, i) => { if (g[i] === c) res[i] = 'g'; else left[c] = (left[c] || 0) + 1; }); [...g].forEach((c, i) => { if (res[i] !== 'g' && left[c]){ res[i] = 'y'; left[c]--; } }); return res; };
  const rank = {x:1, y:2, g:3};
  function paint(){
    const cells = [];
    for (let r = 0; r < MAX; r++) for (let c = 0; c < n; c++){ const row = rows[r], ch = row ? row.g[c] : r === rows.length && !over ? (cur[c] || '') : '', st = row ? row.res[c] : ''; cells.push(h('div',{class:'wd-c' + (st ? ' ' + st : '') + (r === rows.length && !over && ch ? ' fill' : '')}, ch)); }
    grid.replaceChildren(...cells);
    Object.values(kb.map).forEach(b => { b.classList.remove('g', 'y', 'x'); });
    rows.forEach(row => [...row.g].forEach((ch, i) => { const b = kb.map[ch], cl = ['', 'x', 'y', 'g'][Math.max(rank[row.res[i]], ['', 'x', 'y', 'g'].findIndex((_, j) => b.classList.contains(['', 'x', 'y', 'g'][j])) ) ]; const have = ['g', 'y', 'x'].find(s => b.classList.contains(s)); if (!have || rank[row.res[i]] > rank[have]){ if (have) b.classList.remove(have); b.classList.add(row.res[i]); } }));
    if (rows.length >= 3 && !over) hint.textContent = `${n} letters · Clue: ${P[1]} · starts with ${word[0]}`;
  }
  function key(k){
    if (over) return;
    if (k === 'BACK'){ cur = cur.slice(0, -1); paint(); }
    else if (k === 'ENTER'){
      if (cur.length < n){ toast(`Need ${n} letters`); return; }
      const res = score(cur); rows.push({g:cur, res}); const win = cur === word; cur = '';
      if (win || rows.length >= MAX){ over = true; paint(); done(win, h('div',{class:'col c'}, h('div',{class:'big-out'}, word), h('div',{class:'hint'}, P[1] + (win ? ` · solved in ${rows.length}` : '')))); } else paint();
    } else if (cur.length < n){ cur += k; paint(); }
  }
  pzListen(key);
  box.append(hint, h('div',{class:'row',style:'justify-content:center'}, grid), kb.el); paint();
}

/* ----- Mini crossword ----- */
function buildXW(X){
  const cells = {}, words = X.map(([w, r, c, d]) => ({w, r, c, d, cells:[...w].map((ch, i) => d === 'A' ? [r, c + i] : [r + i, c])}));
  words.forEach(wd => wd.cells.forEach(([r, c], i) => { const k = r + ',' + c; (cells[k] = cells[k] || {r, c, ch:wd.w[i], ws:[]}).ws.push(wd); }));
  const list = Object.values(cells).sort((a, b) => a.r - b.r || a.c - b.c); let n = 0;
  list.forEach(ce => { const st = ce.ws.filter(wd => wd.cells[0][0] === ce.r && wd.cells[0][1] === ce.c); if (st.length){ ce.n = ++n; st.forEach(wd => wd.n = ce.n); } });
  return {cells, words, list, R:Math.max(...list.map(k => k.r)) + 1, C:Math.max(...list.map(k => k.c)) + 1};
}
function playCross(box, P, done){
  const X = buildXW(P), val = {}, bad = new Set(); let hints = 0, over = false, cur = X.words.slice().sort((a, b) => a.n - b.n || (a.d === 'A' ? -1 : 1))[0], at = 0;
  const key = (r, c) => r + ',' + c, cellEls = {}, clueBar = h('div',{class:'cw-clue'}), kb = pzKeys(onKey);
  const grid = h('div',{class:'cw-grid',style:`grid-template-columns:repeat(${X.C},1fr);max-width:${Math.min(X.C * 38, 300)}px`});
  for (let r = 0; r < X.R; r++) for (let c = 0; c < X.C; c++){
    const ce = X.cells[key(r, c)];
    if (!ce){ grid.append(h('div',{class:'cw-b'})); continue; }
    const b = h('button',{class:'cw-c','data-r':r,'data-c':c,'aria-label':`Row ${r + 1}, column ${c + 1}`,onclick:() => { if (over) return; const here = cur.cells.some(p => p[0] === r && p[1] === c); const other = ce.ws.find(w => w !== cur); if (here && other){ cur = other; } else if (!here){ cur = ce.ws.find(w => w.d === cur.d) || ce.ws[0]; } at = cur.cells.findIndex(p => p[0] === r && p[1] === c); paint(); }}, ce.n ? h('i',{}, ce.n) : null, h('span',{}));
    cellEls[key(r, c)] = b; grid.append(b);
  }
  const lists = h('div',{class:'cw-lists'}), cl = wd => `${wd.n}${wd.d === 'A' ? ' Across' : ' Down'}`;
  const wordClue = wd => `${cl(wd)}: ${PZ_CUR.clues[wd.w]} (${wd.w.length})`;
  const pickWord = wd => { if (over) return; cur = wd; const k = wd.cells.findIndex(p => !val[key(p[0], p[1])]); at = k < 0 ? 0 : k; paint(); };
  ['A', 'D'].forEach(d => lists.append(h('div',{class:'col',style:'gap:4px'}, h('div',{class:'lbl'}, d === 'A' ? 'Across' : 'Down'), ...X.words.filter(w => w.d === d).sort((a, b) => a.n - b.n).map(wd => h('button',{class:'cw-cl','data-w':wd.w,onclick:() => pickWord(wd)}, h('b',{}, wd.n + '. '), PZ_CUR.clues[wd.w] + ` (${wd.w.length})`)))));
  function paint(){
    const act = new Set(cur.cells.map(p => key(p[0], p[1]))), here = key(...cur.cells[at]);
    Object.entries(cellEls).forEach(([k, b]) => { b.lastChild.textContent = val[k] || ''; b.classList.toggle('in', act.has(k)); b.classList.toggle('on', k === here); b.classList.toggle('bad', bad.has(k)); });
    clueBar.textContent = wordClue(cur);
    lists.querySelectorAll('.cw-cl').forEach(b => b.classList.toggle('on', b.dataset.w === cur.w));
  }
  function check(){
    X.list.forEach(ce => { const k = key(ce.r, ce.c); if (val[k] && val[k] !== ce.ch) bad.add(k); else bad.delete(k); });
    if (X.list.every(ce => val[key(ce.r, ce.c)] === ce.ch)){ over = true; paint(); return done(true, h('div',{class:'hint'}, hints ? `Solved with ${hints} hint${hints > 1 ? 's' : ''}.` : 'Solved with no hints!')); }
    paint();
  }
  function onKey(k){
    if (over) return;
    const kk = key(...cur.cells[at]);
    if (k === 'BACK'){ if (val[kk]) delete val[kk]; else if (at > 0){ at--; delete val[key(...cur.cells[at])]; } bad.delete(kk); paint(); return; }
    if (k === 'ENTER') return;
    val[kk] = k; bad.delete(kk); if (at < cur.cells.length - 1) at++; paint();
    if (X.list.every(ce => val[key(ce.r, ce.c)])) check();
  }
  pzListen(onKey);
  const hintBtn = h('button',{class:'btn ghost',onclick:() => { if (over || hints >= 3){ toast('No hints left'); return; } const ce = X.cells[key(...cur.cells[at])]; val[key(ce.r, ce.c)] = ce.ch; hints++; hintBtn.textContent = `Hint (${3 - hints} left)`; paint(); if (X.list.every(c2 => val[key(c2.r, c2.c)])) check(); }}, 'Hint (3 left)');
  box.append(clueBar, h('div',{class:'row',style:'justify-content:center'}, grid), kb.el, h('div',{class:'grid2'}, h('button',{class:'btn hlb',onclick:check},'Check'), hintBtn), lists); paint();
}

/* ----- Energy Chain ----- */
function playChain(box, P, done){
  const fill = {}; P.hide.forEach(i => fill[i] = null); const state = {}; let tries = 4, over = false, act = P.hide[0];
  const list = h('div',{class:'col',style:'gap:4px'}), msg = h('div',{class:'hint c'}, `Fill each ? with the ${PZ_CUR.ask}. You have ${tries} checks.`), pal = h('div',{class:'ch-pal'});
  const paint = () => {
    list.replaceChildren(...P.n.flatMap((nd, i) => {
      const hid = P.hide.includes(i), f = fill[i], st = state[i];
      const row = h('div',{class:'ch-row'}, h('span',{class:'em'}, nd[0]), h('span',{class:'lab'}, nd[1]),
        hid ? h('button',{class:'ch-slot' + (act === i && !over ? ' act' : '') + (st ? ' ' + st : ''),'data-i':i,disabled:over || st === 'good',onclick:() => { act = i; paint(); }}, f ? PZ_CUR.forms[f].e + ' ' + PZ_CUR.forms[f].n : '?') : h('span',{class:'ch-fix'}, PZ_CUR.forms[nd[2]].e + ' ' + PZ_CUR.forms[nd[2]].n));
      return [row, i < P.n.length - 1 ? h('div',{class:'ch-arrow'}, h('span',{}, '↓'), over ? h('small',{}, P.notes[i]) : null) : null];
    }).filter(Boolean));
    pal.querySelectorAll('button').forEach(b => b.disabled = over);
  };
  (P.pal || PZ_CUR.list).forEach(k => pal.append(h('button',{class:'ch-p','data-f':k,onclick:() => { if (over || act == null || state[act] === 'good') return; fill[act] = k; state[act] = ''; const nxt = P.hide.find(i => i !== act && state[i] !== 'good' && !fill[i]); if (nxt != null) act = nxt; paint(); }}, PZ_CUR.forms[k].e + ' ' + PZ_CUR.forms[k].n)));
  const check = h('button',{class:'btn hlb',onclick:() => {
    if (over) return; if (P.hide.some(i => !fill[i])){ toast('Fill every ? first'); return; }
    let all = true; P.hide.forEach(i => { const ok = fill[i] === P.n[i][2]; state[i] = ok ? 'good' : 'bad'; if (!ok) all = false; });
    tries--; if (all || tries <= 0){ over = true; P.hide.forEach(i => { fill[i] = P.n[i][2]; state[i] = 'good'; }); paint(); check.hidden = true; done(all, h('div',{class:'hint'}, all ? `Solved with ${4 - tries} check${4 - tries > 1 ? 's' : ''}.` : 'The answers are filled in above, with the reason for each change.')); }
    else { msg.textContent = `Not yet. Green ones are right. ${tries} check${tries > 1 ? 's' : ''} left.`; P.hide.forEach(i => { if (state[i] === 'bad'){ fill[i] = null; } }); act = P.hide.find(i => state[i] !== 'good'); paint(); }
  }}, 'Check');
  box.append(h('div',{class:'c'}, h('b',{style:'font:600 17px var(--fd)'}, P.t)), msg, list, h('div',{class:'lbl'}, PZ_CUR.head), pal, check); paint();
}

/* ----- the Puzzles tab ----- */
const pzState = () => (S.pz = S.pz || {done:{}, streak:0, last:'', best:0});
const pzLive = () => { const z = pzState(), t = dayStr(); return z.last && dayGap(z.last, t) <= 1 ? z.streak : 0; };
function pzRecord(ds, kind, win, extra){
  const z = pzState(), k = ds + '|' + kind, prev = z.done[k], today = dayStr(); if (prev && prev.win) return null;
  z.done[k] = Object.assign({win}, extra || {}); let msg = '';
  if (win){
    xp(ds === today ? 20 : 8); msg = ds === today ? '+20 XP' : '+8 XP';
    if (ds === today && z.last !== today){ z.streak = z.last && dayGap(z.last, today) === 1 ? z.streak + 1 : 1; z.last = today; z.best = Math.max(z.best || 0, z.streak); S.fl.hay = Math.min(30, S.fl.hay + 1); msg += ` · 🔥 ${z.streak}-day puzzle streak · +1 hay`; }
  }
  save(); return msg;
}
VIEWS.puzzles = v => {
  const pack = PZ_PACKS[S.subject || 'math'];
  if (!pack){
    v.append(h('div',{class:'card pad col c'}, h('div',{style:'font-size:44px'}, '🧩'), h('h2',{style:'font-size:22px'}, 'Puzzles for this class are coming'), h('div',{}, 'Daily puzzles use the lessons from one class. Switch to Adv Science to play this week’s set.'),
      h('button',{class:'btn hlb',onclick:() => { S.subject = 'sci'; save(); applySubject(); go('puzzles'); }}, '🔬 Switch to Adv Science')));
    return;
  }
  PZ_CUR = {forms:pack.forms || FORMS, list:pack.formList || CHAIN_FORMS, clues:pack.clues || XW_CLUE, ask:pack.ask || 'form of energy', head:pack.head || 'Forms of energy', pre:pack.pre || ''};
  const KINDS = PZ_KINDS.map(k => (pack.kinds && pack.kinds[k[0]]) || k), pre = PZ_CUR.pre, zk = (d, k) => d + '|' + pre + k;
  const today = dayStr(); let day = today;
  const days = Array.from({length:7}, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return dayStr(d); });
  const dlabel = (ds, i) => i === 0 ? 'Today' : i === 1 ? 'Yest.' : new Date(ds + 'T12:00:00').toLocaleDateString('en-US', {weekday:'short'});
  const home = () => {
    if (cleanup){ cleanup(); cleanup = null; }
    const z = pzState(), solved = KINDS.filter(([k]) => (z.done[zk(day, k)] || {}).win).length, sd = new Date(day + 'T12:00:00');
    v.replaceChildren(
      h('div',{class:'card pad col'}, h('div',{class:'row sp',style:'flex-wrap:nowrap'}, h('div',{}, h('b',{style:'font:600 18px var(--fd)'}, 'Daily puzzles'), h('div',{class:'hint'}, pack.name + ' · ' + pack.blurb)), h('span',{style:'font-size:30px'}, '🧩')),
        h('div',{class:'grid2'}, h('div',{class:'card pad c'}, h('div',{class:'lbl'},'Puzzle streak'), h('b',{style:'font:600 26px var(--fd)'}, '🔥 ' + pzLive())), h('div',{class:'card pad c'}, h('div',{class:'lbl'}, day === today ? 'Solved today' : 'Solved that day'), h('b',{style:'font:600 26px var(--fd)'}, `${solved}/4`))),
        h('div',{class:'hint'}, 'Solve any puzzle today to keep your streak. Older days are for practice: +8 XP the first time you solve one.')),
      seg(days.map((d, i) => [d, dlabel(d, i)]), day, k => { day = k; home(); }),
      h('div',{class:'lbl'}, sd.toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'})),
      ...KINDS.map(([k, name, em, blurb]) => { const r = z.done[zk(day, k)]; return h('button',{class:'card mrow u-' + 'wxdw'[KINDS.findIndex(x => x[0] === k)],style:'width:100%;text-align:left','data-pz':k,onclick:() => play(k)},
        h('span',{class:'ico'}, em), h('div',{}, h('div',{class:'nm'}, name), h('div',{class:'hint'}, blurb)), h('span',{class:'pct',style:r && r.win ? 'color:var(--ok)' : r ? 'color:var(--no)' : ''}, r && r.win ? '✓' : r ? 'Retry' : '→')); }));
    window.scrollTo(0, 0);
  };
  const play = kind => {
    if (cleanup){ cleanup(); cleanup = null; }
    const P = pzPick(pack, kind, day), K = KINDS.find(x => x[0] === kind), box = h('div',{class:'col'});
    v.replaceChildren(h('div',{class:'row sp',style:'flex-wrap:nowrap'}, backBtn('Puzzles', home), h('div',{style:'text-align:right'}, h('b',{style:'font:600 18px var(--fd)'}, K[2] + ' ' + K[1]), h('div',{class:'hint'}, day === today ? 'Today' : day))), box);
    const fin = (win, node) => {
      const msg = pzRecord(day, pre + kind, win), res = h('div',{class:'card pad col c',style:'border:2px solid var(--' + (win ? 'ok' : 'no') + ')'}, h('div',{style:'font-size:36px'}, win ? '🎉' : '🤔'), h('h2',{style:'font-size:22px'}, win ? 'Solved!' : 'Not this time'), msg ? h('div',{class:'hint',style:'color:var(--ink)'}, msg) : null, node);
      box.append(res, h('div',{class:'grid2'}, h('button',{class:'btn hlb',onclick:() => play(kind)}, win ? 'Play again' : 'Try again'), h('button',{class:'btn ghost',onclick:home}, 'All puzzles')));
      if (cleanup){ cleanup(); cleanup = null; } setTimeout(() => res.scrollIntoView({block:'nearest', behavior:'smooth'}), 30);
    };
    ({conn:playConn, word:playWord, cross:playCross, chain:playChain})[kind](box, P, fin);
    window.scrollTo(0, 0);
  };
  home();
};
