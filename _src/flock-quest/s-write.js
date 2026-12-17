/* ---------- WRITING STUDIO (ELA): write one paragraph, a rule-based checker badges it, an optional coach gives kind tips ----------
   The checker runs on the phone: instant, free, same answer every time, works offline.
   The coach (a very small model behind the family backend) judges what rules can't, e.g. whether a hook is interesting.
   Drafts stay in this phone's storage. The text is only sent when she taps "Ask the coach", and the server does not keep it. */
const WR_DRAFT_KEY = 'flock-quest-draft-v1';
const WR_PROMPTS = [
  {id:'o1', k:'opinion', e:'🐑', t:'Should every family adopt a sheep? Take a side and prove it.', kw:['sheep','family','adopt']},
  {id:'o2', k:'opinion', e:'📱', t:'Should phones be allowed at lunch? Take a side.', kw:['phone','lunch']},
  {id:'o3', k:'opinion', e:'🍕', t:'What is the best pizza topping? Convince your reader.', kw:['pizza','topping']},
  {id:'o4', k:'opinion', e:'🛌', t:'Should school start later in the morning? Take a side.', kw:['school','start','morning','later']},
  {id:'x1', k:'explain', e:'🎒', t:'Explain how to survive your first day at a new school.', kw:['first','day','school']},
  {id:'x2', k:'explain', e:'🤝', t:'Explain what makes a great teammate.', kw:['teammate','team']},
  {id:'x3', k:'explain', e:'🐾', t:'Explain why one kind of animal makes the best pet.', kw:['pet','animal']},
  {id:'x4', k:'explain', e:'🧠', t:'Explain how you get ready for a big test.', kw:['test','study','ready','prepare']},
  {id:'s1', k:'story', e:'⛈️', t:'Write the opening of a story that begins in a storm.', kw:[]},
  {id:'s2', k:'story', e:'🚪', t:'A door appears in your bedroom wall. Describe what happens next.', kw:[]},
  {id:'s3', k:'story', e:'🐐', t:'A goat sneaks into the school. Tell what happens.', kw:[]},
  {id:'s4', k:'story', e:'🎒', t:'You find a backpack that is not yours. What is inside?', kw:[]}
];
const WR_KIND = {opinion:'Opinion', explain:'Explain', story:'Story'};
const wrPick = (ds, bump) => WR_PROMPTS[(((dayNum(ds) + (bump || 0)) % WR_PROMPTS.length) + WR_PROMPTS.length) % WR_PROMPTS.length];

/* ---- reading the paragraph ---- */
const WR_ABBR = /\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|e\.g|i\.e)\./gi;
function wrSplit(text){
  const t = text.replace(/’/g, "'").replace(/\s+/g, ' ').trim().replace(WR_ABBR, m => m.replace(/\./g, '\u0001')).replace(/(\d)\.(\d)/g, '$1\u0001$2');
  return (t.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || []).map(s => s.replace(/\u0001/g, '.').trim()).filter(s => /[A-Za-z0-9]/.test(s));
}
const wrWords = s => (s.replace(/’/g, "'").match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?(?:-[A-Za-z]+)*/g) || []);
const wrLow = s => s.toLowerCase().replace(/’/g, "'");
const wrStem = w => wrLow(w).replace(/[^a-z]/g, '').slice(0, 5);

const WR_TRANS = ['first of all','first','second','third','next','then','after that','finally','also','another','in addition','additionally','furthermore','moreover','however','but','on the other hand','instead','for example','for instance','such as','because of this','as a result','therefore','so','in fact','meanwhile','later','suddenly','at that moment','in the end','overall','in conclusion','to sum up','for these reasons','that is why','this is why','one reason','another reason'];
const WR_INTRO = ['however','therefore','finally','first','second','third','next','for example','for instance','in addition','additionally','furthermore','moreover','as a result','in conclusion','in fact','overall','meanwhile','consequently','on the other hand','first of all','after that','in the end','to sum up','for these reasons','all in all','in short','of course'];
const WR_END = ['in conclusion','overall','in the end','to sum up','that is why','this is why',"that's why",'as a result','therefore','for these reasons','all in all','in short','after all','this shows','clearly','from now on','from that day','ever since','at last','finally'];
const WR_HOOK_START = /^(imagine|picture|have you ever|did you know|what if|why|how|ever|suppose|close your eyes|listen|what would|can you|do you|who|where|when you)\b/i;
const WR_BORING = /^(i am going to|i'm going to|this paragraph|in this paragraph|my topic|today i|i will tell|i'm writing|i am writing|hello|hi)\b/i;
const WR_SOUND = /^(boom|crash|bang|whoosh|thud|splash|snap|crack|zoom|pop|whoa|wow|ouch|achoo|knock|ring|buzz|beep|screech|bam)\b/i;
const WR_CLAIM = /\b(should|must|best|better|worst|need|needs|important|believe|think|agree|disagree|ought|worth|great|greatest|favorite|definitely|clearly|every)\b/;
const WR_DETAIL = [/\bfor (example|instance)\b/, /\bsuch as\b/, /\baccording to\b/, /\b(one|another|a third|the first|the main) (reason|example|way|benefit|thing)\b/, /\bin fact\b/, /\bbecause\b/, /\b\d+\b/, /["“”]/];
const WR_SENSE = ['saw','see','heard','hear','smell','smelled','smelt','felt','feel','tasted','taste','loud','quiet','silent','bright','dark','cold','warm','hot','rough','soft','smooth','sticky','crunch','crunchy','whisper','whispered','echo','echoed','glow','glowed','shiver','shivered','rumble','rumbled','roar','roared','gleam','glimmer','damp','wet','sour','sweet','salty','creak','creaked','howl','howled','flicker','flickered','shimmer','sparkle','scent','aroma'];
const WR_WEAK = ['very','really','a lot','stuff','things','thing','good','bad','nice','pretty','kind of','sort of','basically','literally','got','gotten','awesome','cool','amazing'];
const WR_MISSING_APOS = {dont:"don't", cant:"can't", isnt:"isn't", doesnt:"doesn't", didnt:"didn't", wasnt:"wasn't", werent:"weren't", couldnt:"couldn't", shouldnt:"shouldn't", wouldnt:"wouldn't", hasnt:"hasn't", havent:"haven't", arent:"aren't", youre:"you're", theyre:"they're", thats:"that's", ive:"I've"};
const WR_SUBJ = /^(i|he|she|it|we|they|you|the|a|an|my|his|her|our|their|this|that|these|those|there|everyone|nobody|someone)$/;
const WR_SUBORD = /^(when|if|because|although|though|after|before|while|since|as|unless|until|once|whenever|even)$/;

function wrCount(low, list){ return list.filter(p => new RegExp('(^|[^a-z])' + p.replace(/ /g, '\\s+') + '([^a-z]|$)').test(low)); }

/* One check = {id, e, n, st:'got'|'almost'|'not yet', msg}. msg is a kind next step, or a cheer when got. */
function wrCheck(text, P){
  const raw = String(text || ''), sents = wrSplit(raw), ws = wrWords(raw), low = wrLow(raw), kind = P ? P.k : 'opinion', story = kind === 'story';
  const first = sents[0] || '', second = sents[1] || '', last = sents[sents.length - 1] || '';
  const out = []; const add = (id, e, n, st, msg) => out.push({id, e, n, st, msg});
  const lv = (n, a, b) => n >= a ? 'got' : n >= b ? 'almost' : 'not yet';

  /* hook */
  const fl = wrLow(first);
  if (!first) add('hook', '🎣', 'Hook', 'not yet', 'Start with a first sentence that grabs the reader.');
  else if (WR_BORING.test(first.trim())) add('hook', '🎣', 'Hook', 'not yet', 'Skip "I am going to write about…". Jump right in with a question, a sound or a surprise.');
  else if (/\?/.test(first) || WR_HOOK_START.test(first.trim()) || WR_SOUND.test(first.trim()) || /["“]/.test(first) || /\d/.test(first) || /!/.test(first)) add('hook', '🎣', 'Hook', 'got', 'Your first sentence pulls the reader in.');
  else add('hook', '🎣', 'Hook', 'almost', 'Make sentence one a hook: a question, a surprising fact, a sound word, or "Imagine…".');

  /* topic (opinion, explain) or senses (story) */
  if (!story){
    const stems = (P ? P.kw : []).map(wrStem), head = wrLow(first + ' ' + second), hw = wrWords(head).map(wrStem);
    const hasKw = !stems.length || stems.some(s => hw.includes(s));
    const claim = kind === 'opinion' ? WR_CLAIM.test(head) : true;
    if (hasKw && claim) add('topic', '🎯', 'Main idea', 'got', 'The big idea is clear up front.');
    else if (hasKw) add('topic', '🎯', 'Main idea', 'almost', 'Take a side out loud. Try words like "should", "best" or "I believe".');
    else add('topic', '🎯', 'Main idea', 'not yet', 'Say your big idea in the first two sentences, using a key word from the prompt' + (P && P.kw.length ? ' like "' + P.kw[0] + '"' : '') + '.');
    const dn = WR_DETAIL.filter(r => r.test(low)).length;
    add('details', '🔎', 'Details', lv(dn, 2, 1), dn >= 2 ? 'You back it up with real details.' : 'Prove it. Add a reason or example, like "For example…" or "because…".');
  } else {
    const sn = [...new Set(ws.map(wrLow).filter(w => WR_SENSE.includes(w)))].length;
    add('senses', '👃', 'Senses', lv(sn, 2, 1), sn >= 2 ? 'I can see, hear or feel your scene.' : 'Add what we can see, hear, smell or feel. Show the scene.');
  }

  /* transitions */
  const tr = wrCount(low, WR_TRANS).filter(t => !['so', 'but', 'then'].includes(t)); /* too common to count */
  const trAll = [...new Set(tr)];
  add('flow', '🌉', 'Transitions', lv(trAll.length, 2, 1), trAll.length >= 2 ? 'Nice bridge words (' + trAll.slice(0, 3).join(', ') + ').' : 'Connect your ideas with transitions like "First,", "For example,", "However," or "As a result,".');

  /* FANBOYS compound sentences */
  const comp = (raw.replace(/’/g, "'").match(/,\s+(for|and|nor|but|or|yet|so)\s+\S+(?:\s+\S+){2,}/gi) || []).length;
  add('fanboys', '🔗', 'FANBOYS', comp >= 1 ? 'got' : 'not yet', comp >= 1 ? 'You joined two ideas with a comma and a FANBOYS word.' : 'Join two complete ideas with a comma plus for, and, nor, but, or, yet, or so.');

  /* ending */
  const ll = wrLow(last), echo = (P && P.kw.length && P.kw.some(k => wrWords(ll).map(wrStem).includes(wrStem(k)))) || false;
  const endSig = sents.length > 1 && WR_END.some(p => new RegExp('(^|[^a-z])' + p.replace(/ /g, '\\s+') + '([^a-z]|$)').test(ll));
  if (sents.length < 2) add('ending', '🏁', 'Ending', 'not yet', 'Finish with a last sentence that wraps up your idea.');
  else if (endSig) add('ending', '🏁', 'Ending', 'got', 'Your last sentence wraps it up.');
  else if (echo && wrWords(last).length >= 6) add('ending', '🏁', 'Ending', 'almost', 'Good echo of your main idea. Add a signal like "In conclusion," or "That is why…".');
  else add('ending', '🏁', 'Ending', 'not yet', 'End with a closing sentence that wraps up the idea, like "That is why…" or "In conclusion,".');

  /* length */
  const nW = ws.length, nS = sents.length;
  add('length', '📏', 'Length', nS >= 5 && nW >= 60 ? 'got' : nS >= 4 && nW >= 40 ? 'almost' : 'not yet', nS >= 5 && nW >= 60 ? nW + ' words in ' + nS + ' sentences. A full paragraph!' : 'Aim for 5 or more sentences and about 60 words. You have ' + nW + ' words in ' + nS + '.');

  /* grammar and mechanics */
  const iss = [];
  sents.forEach(s => { if (/^[a-z]/.test(s)) iss.push('Start "' + s.slice(0, 18) + '…" with a capital letter.'); });
  if (last && !/[.!?]["')\]]*$/.test(last.trim())) iss.push('End your last sentence with . ! or ?');
  if (/(^|[\s(])i(?=[\s,.!?']|$)/.test(raw.replace(/’/g, "'"))) iss.push('Capitalize the word "I".');
  for (const w of ws){ const a = WR_MISSING_APOS[w.toLowerCase()]; if (a){ iss.push('Add an apostrophe: ' + a + '.'); break; } }
  const rep = low.match(/\b([a-z']+)\s+\1\b/); if (rep && !/^(had|that)$/.test(rep[1])) iss.push('You wrote "' + rep[1] + ' ' + rep[1] + '" twice in a row.');
  if (/\b(could|should|would|must) of\b/.test(low)) iss.push('Use "could have", not "could of".');
  if (/\balot\b/.test(low)) iss.push('"A lot" is two words.');
  if (/\b(u|ur|gonna|wanna|irregardless)\b/.test(low)) iss.push('Use school words: "you", "your", "going to", "want to".');
  if (/\b[A-Z]{4,}\b/.test(raw)) iss.push('Skip the ALL CAPS. Strong words do the shouting for you.');
  sents.forEach(s => { const n = wrWords(s).length; if (n > 35 && (s.match(/,/g) || []).length <= 1) iss.push('A long sentence may be a run-on. Split "' + s.slice(0, 20) + '…"'); if (n <= 2 && !/[!?]["')\]]*$/.test(s)) iss.push('"' + s + '" may be a fragment. Is it a complete thought?'); });
  sents.forEach(s => { const m = s.replace(/’/g, "'").match(/^(however|therefore|finally|first|second|third|next|for example|for instance|in addition|additionally|furthermore|moreover|as a result|in conclusion|in fact|overall|meanwhile|consequently|first of all|after that|in the end|to sum up|all in all|in short)(?![a-z,])/i); if (m) iss.push('Add a comma after "' + m[1] + '".'); });
  sents.forEach(s => { const t = s.replace(/’/g, "'"); const m = t.match(/^(.*?\S)\s+(and|but|or|yet|so)\s+(\S+)\s+(\S+)\s+(\S+)/i); if (m && !/,$/.test(m[1]) && wrWords(m[1]).length >= 4 && WR_SUBJ.test(m[3].toLowerCase()) && !(m[2].toLowerCase() === 'so' && /^that$/i.test(m[3]))) iss.push('Is there a comma missing before "' + m[2] + '" in "' + s.slice(0, 22) + '…"?'); });
  sents.forEach(s => { const t = s.replace(/’/g, "'"); const m = t.match(/^(.*?\w),\s+(i|he|she|it|we|they|you|there)\s+(\w+)/i); if (m){ const lw = wrWords(m[1]); if (lw.length >= 4 && !WR_SUBORD.test(lw[0].toLowerCase()) && !/,/.test(m[1])) iss.push('Possible comma splice in "' + s.slice(0, 22) + '…". Try a period or a FANBOYS word.'); } });
  const uniq = [...new Set(iss)];
  add('grammar', '✏️', 'Grammar', uniq.length === 0 ? 'got' : uniq.length <= 2 ? 'almost' : 'not yet', uniq.length === 0 ? 'Clean sentences, capitals and punctuation.' : uniq.slice(0, 3).join(' '));

  /* sentence variety */
  const opens = sents.map(s => wrWords(s)[0] ? wrWords(s)[0].toLowerCase() : ''), cnt = {}; opens.forEach(o => { cnt[o] = (cnt[o] || 0) + 1; });
  const rep3 = Object.keys(cnt).find(o => o && cnt[o] >= 3), lens = sents.map(s => wrWords(s).length);
  const mixed = lens.length >= 3 && Math.min(...lens) <= 9 && Math.max(...lens) >= 15;
  add('variety', '🎶', 'Variety', rep3 ? 'not yet' : mixed ? 'got' : 'almost', rep3 ? 'Three sentences start with "' + rep3 + '". Change up your openers.' : mixed ? 'Short and long sentences make it flow.' : 'Mix short punchy sentences with longer ones.');

  /* power words */
  const weak = wrCount(low, WR_WEAK);
  add('power', '💪', 'Power words', weak.length <= 1 ? 'got' : weak.length <= 3 ? 'almost' : 'not yet', weak.length <= 1 ? 'Strong, specific word choices.' : 'Swap weak words (' + weak.slice(0, 3).join(', ') + ') for exact ones. Instead of "good", try "thrilling".');

  const pts = out.reduce((a, c) => a + (c.st === 'got' ? 1 : c.st === 'almost' ? .5 : 0), 0), score = pts / out.length, stars = score >= .9 ? 3 : score >= .7 ? 2 : score >= .5 ? 1 : 0;
  return {checks:out, score, stars, words:nW, sentences:nS};
}

/* ---- state, rewards and drafts ---- */
const wrState = () => { const w = S.wr = S.wr || {done:{}, day:'', n:0}; if (w.day !== dayStr()){ w.day = dayStr(); w.n = 0; } return w; };
const wrLoadDraft = () => { try { return JSON.parse(localStorage.getItem(WR_DRAFT_KEY) || 'null') || {}; } catch(e){ return {}; } };
const wrSaveDraft = d => { try { localStorage.setItem(WR_DRAFT_KEY, JSON.stringify(d)); } catch(e){} };
const WR_DAILY_AWARDS = 3;
function wrReward(P, r){
  const w = wrState(), prev = w.done[P.id] || 0; let msg = '';
  if (r.words < 40) return 'Write at least 40 words to earn XP.';
  if (r.stars > prev && r.stars > 0){
    if (w.n < WR_DAILY_AWARDS){ const gain = 10 + 5 * (r.stars - prev); w.n++; w.done[P.id] = r.stars; xp(gain); if (r.stars === 3 && S.fl) S.fl.hay = Math.min(30, S.fl.hay + 2); msg = '+' + gain + ' XP' + (r.stars === 3 ? ' and 2 hay for the flock' : ''); }
    else msg = 'You hit today\'s XP limit for writing. Keep practicing, and your stars still count tomorrow.';
  }
  save(); return msg;
}

/* ---- the optional coach ---- */
const WR_COACH_MSG = e => e.offline ? 'No internet right now. The checker still works offline!' : e.status === 429 ? 'You used all of today\'s coach checks. Come back tomorrow!' : e.status === 404 || e.status === 403 ? 'The coach is not switched on yet.' : e.status === 401 || e.message === 'not_signed_in' ? 'Sign in on the Progress tab to use the coach.' : e.status === 502 ? 'The coach is napping. Try again in a minute.' : 'The coach could not check that. Try again.';
async function wrAskCoach(P, text){
  if (!CLOUD_ON || !signedIn()) throw Object.assign(new Error('not_signed_in'), {status:401});
  return authed(`/v1/players/${A.pid}/coach`, {method:'POST', body:JSON.stringify({text, kind:P.k, prompt:P.t})});
}

VIEWS.write = v => {
  const w = wrState(), d = wrLoadDraft(), ds = dayStr();
  let P = d.pid && WR_PROMPTS.find(p => p.id === d.pid) || wrPick(ds, 0), bump = d.bump || 0, text = d.text || '';
  const root = h('div',{class:'col wr'});
  const area = h('textarea',{class:'wr-box',rows:'8',placeholder:'Write your paragraph here…','aria-label':'Your paragraph',maxlength:'1800',spellcheck:'true',autocapitalize:'sentences'}); area.value = text;
  const count = h('div',{class:'hint'}), promptBox = h('div',{class:'card pad col wr-prompt'}), out = h('div',{class:'col'});
  const stat = () => { const s = wrSplit(area.value).length, n = wrWords(area.value).length; count.textContent = `${n} words · ${s} sentence${s === 1 ? '' : 's'} · goal: 5+ sentences, about 60 words`; };
  const saveD = () => wrSaveDraft({pid:P.id, bump, text:area.value});
  const drawPrompt = () => {
    promptBox.replaceChildren(h('div',{class:'row sp'}, h('span',{class:'tag'}, WR_KIND[P.k] + ' paragraph'), h('button',{class:'btn ghost',style:'min-height:36px;font-size:13px',onclick:() => { bump++; P = wrPick(ds, bump); out.replaceChildren(); drawPrompt(); saveD(); }}, '🔀 New prompt')),
      h('div',{style:'font-size:34px'}, P.e), h('div',{style:'font:600 18px/1.3 var(--fd)'}, P.t),
      h('div',{class:'hint'}, P.k === 'story' ? 'Hook the reader, show the scene with your senses, and finish with an ending.' : 'Hook · main idea · details · transitions · a FANBOYS sentence · an ending.'));
  };
  area.addEventListener('input', () => { stat(); saveD(); });
  const badge = c => h('div',{class:'wr-row ' + c.st.replace(' ','-')}, h('span',{class:'wr-i','aria-hidden':'true'}, c.st === 'got' ? '✅' : c.st === 'almost' ? '🟡' : '⬜'), h('div',{}, h('b',{}, c.e + ' ' + c.n), h('span',{class:'sr'}, ' ' + c.st + '. '), h('div',{class:'hint'}, c.msg)));
  const check = () => {
    const r = wrCheck(area.value, P); const reward = wrReward(P, r); saveD();
    const best = w.done[P.id] || 0;
    out.replaceChildren(h('div',{class:'card pad col'},
      h('div',{class:'row sp'}, h('b',{style:'font:600 18px var(--fd)'}, r.stars ? '⭐'.repeat(r.stars) + '☆'.repeat(3 - r.stars) : '☆☆☆'), h('span',{class:'hint'}, `${Math.round(r.score * 100)}% of the badges`)),
      h('div',{class:'hint'}, r.stars === 3 ? 'Amazing paragraph! The flock is cheering.' : r.stars ? 'Good work. Fix the 🟡 and ⬜ badges to earn more stars.' : 'A good start. Each badge below is a quest. Try one at a time.'),
      reward ? h('div',{class:'tag',style:'align-self:flex-start'}, reward) : null,
      h('div',{class:'col',style:'gap:8px'}, r.checks.map(badge)),
      h('div',{class:'hint'}, `Best on this prompt: ${best ? '⭐'.repeat(best) : 'no stars yet'}`)),
      coachCard());
  };
  const coachCard = () => {
    const box = h('div',{class:'card pad col'}), body = h('div',{class:'col'});
    const ready = CLOUD_ON && signedIn();
    box.append(h('div',{class:'row sp'}, h('b',{style:'font:600 16px var(--fd)'}, '🤖 Writing coach'), h('span',{class:'tag'}, 'optional')),
      h('div',{class:'hint'}, ready ? 'A small AI reads your paragraph and gives kind tips. It does not write for you, and your paragraph is not saved.' : CLOUD_ON ? 'Sign in on the Progress tab to unlock the coach.' : 'The coach is not turned on in this version.'), body);
    if (ready) box.append(h('button',{class:'btn',onclick:async ev => {
      const b = ev.currentTarget; if (area.value.trim().length < 40){ body.replaceChildren(h('div',{class:'hint'}, 'Write a little more first, at least a couple of sentences.')); return; }
      b.disabled = true; b.textContent = 'The coach is reading…';
      try { const c = await wrAskCoach(P, area.value.trim()); body.replaceChildren(coachView(c)); }
      catch(e){ body.replaceChildren(h('div',{class:'hint',role:'status'}, WR_COACH_MSG(e))); }
      b.disabled = false; b.textContent = '🤖 Ask the coach';
    }}, '🤖 Ask the coach'));
    return box;
  };
  const coachView = c => {
    const M = {hook:'🎣 Hook', topic:'🎯 Main idea', details:'🔎 Details', flow:'🌉 Flow', ending:'🏁 Ending'}, lab = {got:'✅', almost:'🟡', 'not yet':'⬜'};
    return h('div',{class:'col'},
      c.care ? h('div',{class:'card pad warn',role:'alert'}, 'Thank you for trusting me with your words. If something is bothering you, please show this to a grown-up you trust.') : null,
      c.praise ? h('div',{}, h('b',{}, '⭐ '), c.praise) : null,
      h('div',{class:'wr-chips'}, Object.keys(M).map(k => h('span',{class:'tag'}, lab[c.marks[k]] + ' ' + M[k]))),
      c.tips && c.tips.length ? h('ul',{class:'wr-tips'}, c.tips.map(t => h('li',{}, t))) : null,
      h('div',{class:'hint'}, `${c.left} coach check${c.left === 1 ? '' : 's'} left today.`));
  };
  drawPrompt(); stat();
  root.append(h('div',{class:'row sp'}, h('h2',{style:'font-size:22px'}, '✍️ Writing Studio'), h('span',{class:'hint'}, `${Object.keys(w.done).length}/${WR_PROMPTS.length} prompts starred`)),
    promptBox, area, count, h('button',{class:'btn hlb',onclick:check}, '✅ Check my paragraph'), out);
  v.append(root);
};
