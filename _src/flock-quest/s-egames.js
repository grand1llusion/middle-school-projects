/* ---------- TOPIC E · GAMES ---------- */
function gmKP(){
  const kin = Math.random() < .5, [txt, why] = pick(kin ? KP_K : KP_P);
  return {prompt:`🎢 <span class="exs">${txt}</span>`, choices:KPO.slice(), answer:kin ? 0 : 1, cols:2, big:true, why, val:kin ? 0 : 1};
}
function gmForm(){
  const k = pick(FORM_ORDER), all = formOpts(k, 4).map(x => FORMS[x].e + ' ' + FORMS[x].n);
  return {prompt:`💡 <span class="exs">${pick(SCENES[k])}</span>`, choices:all, answer:all.indexOf(FORMS[k].e + ' ' + FORMS[k].n), cols:2, why:`${FORMS[k].n}: ${FORMS[k].def}`, val:k};
}
function gmSwap(){
  const c = pick(CONV.filter(x => !x.mid)), right = pairTxt(c), pool = shuffle(CONV.filter(x => !x.mid && pairTxt(x) !== right && x.from !== c.from).map(pairTxt)), wrongs = [...new Set(pool)].slice(0, 3), all = shuffle([right, ...wrongs]);
  return {prompt:`🔄 <span class="exs">${c.what}</span>`, choices:all, answer:all.indexOf(right), cols:1, why:c.why, val:right};
}
const GAMES_E = [
  {id:'ekp', e:'🎢', name:'Move or Store', d:'Kinetic or potential? 45 seconds', u:'w', skill:101, time:45, par:12, gen:gmKP, how:'Is it moving (kinetic) or storing energy (potential)? Go fast!'},
  {id:'ematch', e:'🧩', name:'Word Match', d:'Match the energy words', u:'x', custom:matchGame},
  {id:'esteps', e:'🪜', name:'Step Sorter', d:'Sun to bike, in order', u:'d', custom:stepGame},
  {id:'eform', e:'💡', name:'Name That Form', d:'Which form of energy?', u:'x', skill:102, rounds:8, par:8, gen:gmForm, how:'Pick the form of energy shown in each scene. 8 rounds.'},
  {id:'eswap', e:'🔄', name:'Energy Swap', d:'From → to', u:'d', skill:104, rounds:8, par:8, gen:gmSwap, how:'Pick the energy change that matches. 8 rounds.'},
  {id:'ecards', e:'🃏', name:'Flash Cards', d:'Flip. Swipe. Learn.', u:'w', custom:cardsGame}
];
