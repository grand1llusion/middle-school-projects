/* Writing Studio: the paragraph checker, the screen, rewards, and the coach call (against a fake coach).
   Run: NODE_PATH=<folder with jsdom>/node_modules node tests/write.js   (build with FQ_API set so the coach card can appear) */
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const html = '<!doctype html><html><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.resolve(__dirname, '../build/_test.html'), 'utf8').replace(/<link[^>]*>/, '') + '</body></html>';
const errs = []; const ok = (c, m) => { if (!c) errs.push('ASSERT ' + m); };
let coachCalls = [], coachReply = null;
function phone(seed){
  const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'https://example.test/', beforeParse(w){
    w.addEventListener('error', e => errs.push('ERR ' + e.message)); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    w.console.error = (...a) => errs.push('console.error ' + a.join(' '));
    w.fetch = async (u, o = {}) => {
      if (/\/coach$/.test(u)){ coachCalls.push({ u, o }); const r = coachReply || { status:200, body:{ praise:'Great hook!', tips:['Add one more detail.'], marks:{ hook:'got', topic:'got', details:'almost', flow:'not yet', ending:'almost' }, care:false, left:7 } }; return { ok:r.status < 400, status:r.status, json:async () => r.body }; }
      return { ok:false, status:404, json:async () => ({}) };
    };
    if (seed) for (const k in seed) w.localStorage.setItem(k, JSON.stringify(seed[k]));
  }});
  return dom.window;
}
const GOOD = `Imagine waking up to find a sheep standing in your kitchen! Every family should adopt a sheep, because sheep are gentle, funny, and surprisingly smart. First, a sheep keeps the lawn trimmed, so nobody has to push a mower. For example, my neighbor's two sheep eat grass all day, and her yard always looks perfect. Also, sheep give soft wool that can become warm hats. Sheep don't need much attention, but they love a pat on the head. That is why every family deserves the joy of a sheep.`;
const WEAK = `i am going to write about sheep. sheep are very good. they are nice and i like them. they are really soft. sheep are cool.`;
const STORY = `Boom! Thunder shook the old house as I crept down the dark hallway. The floor creaked under my feet, and I heard a strange whisper behind the door. Suddenly, a cold wind blew the door open, so I froze in place. Inside, a tiny glowing lantern flickered on a dusty table. I grabbed it, but the light shivered and went out. Finally, I ran back to bed and pulled the blanket over my head.`;
(async () => {
const w0 = phone(), T = w0.__T.WR, P = id => T.WR_PROMPTS.find(p => p.id === id);
const by = r => Object.fromEntries(r.checks.map(c => [c.id, c.st]));

/* the checker */
const g = T.wrCheck(GOOD, P('o1')), gb = by(g);
ok(g.stars === 3 && g.score >= .9, 'strong paragraph earns 3 stars, got ' + g.stars + ' ' + JSON.stringify(gb));
for (const id of ['hook','topic','details','flow','fanboys','ending','length','grammar','power']) ok(gb[id] === 'got', 'strong: ' + id + ' is ' + gb[id]);
const wk = T.wrCheck(WEAK, P('o1')), wb = by(wk);
ok(wk.stars === 0, 'weak paragraph gets 0 stars');
ok(wb.hook === 'not yet' && wb.fanboys === 'not yet' && wb.length === 'not yet' && wb.grammar !== 'got' && wb.power !== 'got' && wb.flow === 'not yet', 'weak flags: ' + JSON.stringify(wb));
ok(/capital/i.test(wk.checks.find(c => c.id === 'grammar').msg) || /capital/i.test(JSON.stringify(wk.checks)), 'weak: capital letter tip');
const st = T.wrCheck(STORY, P('s1')), sb = by(st);
ok(st.checks.some(c => c.id === 'senses') && !st.checks.some(c => c.id === 'topic'), 'story swaps topic/details for senses');
ok(sb.senses === 'got' && sb.hook === 'got' && sb.fanboys === 'got' && st.stars >= 2, 'story paragraph does well: ' + JSON.stringify(sb));
ok(T.wrCheck('', P('o1')).stars === 0 && T.wrCheck('   ', null).checks.length > 0, 'empty text is safe');
/* specific rules */
const msg = (t, id, p = 'o1') => T.wrCheck(t, P(p)).checks.find(c => c.id === id).msg;
ok(/apostrophe/.test(msg('We dont like it. It was fun.', 'grammar')), 'missing apostrophe');
ok(/comma after "However"/.test(msg('However the sheep ran away. It was fun.', 'grammar')), 'intro comma');
ok(/comma missing before "but"/.test(msg('I wanted to pet the sheep but the sheep ran away fast.', 'grammar')), 'missing comma before but');
ok(!/comma missing/.test(msg('I wanted to pet the sheep, but the sheep ran away fast.', 'grammar')), 'no false alarm when comma present');
ok(/comma splice/.test(msg('I really love my sheep, they are soft and kind to me.', 'grammar')), 'comma splice');
ok(!/comma splice/.test(msg('When the rain stopped, we went outside to play with them.', 'grammar')), 'intro clause is not a splice');
ok(/could have/.test(msg('We could of won the game if we tried.', 'grammar')), 'could of');
ok(/Capitalize the word "I"/.test(msg('Today i went to the farm and saw a sheep.', 'grammar')), 'lowercase i');
ok(!/Capitalize/.test(msg("I can't wait. I'm so excited.", 'grammar')), 'apostrophe I not flagged');
ok(T.wrSplit('Dr. Lee paid 3.5 dollars. Wow!').length === 2, 'abbreviations and decimals do not split');
ok(msg('Sheep. Sheep. Sheep. Sheep are nice.', 'variety').includes('sheep'), 'repeated openers');
/* deterministic */
ok(JSON.stringify(T.wrCheck(GOOD, P('o1'))) === JSON.stringify(g), 'same text gives the same answer');
/* never shows junk text */
for (const t of [GOOD, WEAK, STORY, '!!!', '12345', 'a'.repeat(900)]) { const r = T.wrCheck(t, P('x1')); ok(!/NaN|undefined|\[object|null/.test(JSON.stringify(r)), 'junk text in result for ' + t.slice(0, 10)); }
ok(T.wrPick('2026-12-17', 0).id !== T.wrPick('2026-12-17', 1).id && T.wrPick('2026-12-17', 0).id === T.wrPick('2026-12-17', 0).id, 'daily prompt is stable and can be rerolled');

/* the screen */
const w = phone({ 'flock-quest-v1': { subject:'ela', tab:'learn', xp:0, m:{}, hs:{}, chk:{} } }), d = w.document, $$ = (s, r = d) => [...r.querySelectorAll(s)], click = el => { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles:true })); };
const tick = () => new Promise(r => setImmediate(r));
ok(d.querySelector('#view .wr-box'), 'ELA opens the Writing Studio on the first tab');
ok($$('#nav button')[0].textContent.trim() === 'Write', 'nav says Write for ELA, got ' + $$('#nav button')[0].textContent);
ok(!/Coming soon/.test(d.querySelector('#view').textContent), 'no shell text on the Write tab');
const ta = d.querySelector('.wr-box'), type = t => { ta.value = t; ta.dispatchEvent(new w.Event('input', { bubbles:true })); };
const checkBtn = () => $$('#view button').find(b => /Check my paragraph/.test(b.textContent));
click(checkBtn()); ok(/0\s*%|0% of/.test(d.querySelector('#view').textContent) || $$('.wr-row').length >= 8, 'empty check shows badges');
w.__T.S.fl = w.__T.S.fl; const xp0 = w.__T.S.xp;
click($$('#view button').find(b => /New prompt/.test(b.textContent)));
const pid = JSON.parse(w.localStorage.getItem('flock-quest-draft-v1')).pid; const PP = P(pid);
type(PP.k === 'story' ? STORY : GOOD); ok(/words/.test(d.querySelector('.hint').textContent + d.body.textContent), 'counter shows');
click(checkBtn()); ok($$('.wr-row').length >= 9, 'badges drawn: ' + $$('.wr-row').length);
const xp1 = w.__T.S.xp; ok(xp1 > xp0, 'a good paragraph earns XP (' + xp0 + ' → ' + xp1 + ')');
click(checkBtn()); ok(w.__T.S.xp === xp1, 'checking the same text again does not farm XP');
ok(!$$('#view button').some(b => /Ask the coach/.test(b.textContent)), 'coach button hidden when signed out');
ok(/Sign in on the Progress tab|not turned on in this version/.test(d.querySelector('#view').textContent), 'signed-out coach hint');
ok(JSON.parse(w.localStorage.getItem('flock-quest-draft-v1')).text.length > 100, 'draft is kept on the phone');
/* draft survives leaving and returning */
click($$('#nav button')[6]); click($$('#nav button')[0]); ok(d.querySelector('.wr-box').value.startsWith(PP.k === 'story' ? 'Boom' : 'Imagine'), 'draft comes back');
/* daily XP cap */
const wr = w.__T.WR; const S = w.__T.S; S.wr.n = 3; S.wr.done = {}; const before = S.xp; const msg2 = wr.wrReward(P('o2'), { stars:3, words:80 }); ok(S.xp === before && /limit/.test(msg2), 'daily cap stops XP: ' + msg2);
S.wr.n = 0; ok(/at least 40/.test(wr.wrReward(P('o2'), { stars:3, words:10 })) && S.xp === before, 'too-short text earns nothing');

/* the coach, signed in */
const w2 = phone({ 'flock-quest-v1': { subject:'ela', tab:'learn', xp:0, m:{}, hs:{}, chk:{} }, 'flock-quest-acct-v1': { id:'tok', exp:Date.now() / 1000 + 3000, refresh:'r', client:'c', pid:'pl1', name:'LoudDog', rev:0, sig:'' } });
const d2 = w2.document, click2 = el => el.dispatchEvent(new w2.MouseEvent('click', { bubbles:true })), btn2 = re => [...d2.querySelectorAll('#view button')].find(b => re.test(b.textContent));
const ta2 = d2.querySelector('.wr-box'); ta2.value = GOOD; ta2.dispatchEvent(new w2.Event('input', { bubbles:true })); click2(btn2(/Check my paragraph/));
if (!w2.__T.ACC.CLOUD.api){ ok(/not turned on in this version/.test(d2.querySelector('#view').textContent) && !btn2(/Ask the coach/), 'no coach in the offline-only build'); console.log('(offline-only build: coach tests skipped)'); }
else {
ok(btn2(/Ask the coach/), 'coach button shows when signed in');
click2(btn2(/Ask the coach/)); await tick(); await tick(); await tick();
ok(coachCalls.length === 1 && /\/v1\/players\/pl1\/coach$/.test(coachCalls[0].u), 'coach called on the kid\'s own route');
const sent = JSON.parse(coachCalls[0].o.body); ok(sent.text.startsWith('Imagine') && ['opinion','explain','story'].includes(sent.kind) && sent.prompt, 'coach gets text, kind and prompt');
ok(coachCalls[0].o.headers.Authorization === 'Bearer tok', 'coach call is signed');
ok(/Great hook/.test(d2.querySelector('#view').textContent) && /7 coach checks left/.test(d2.querySelector('#view').textContent), 'coach reply shown');
coachReply = { status:429, body:{ error:'daily_limit' } }; click2(btn2(/Ask the coach/)); await tick(); await tick(); await tick();
ok(/all of today/.test(d2.querySelector('#view').textContent), '429 message');
coachReply = { status:200, body:{ praise:'Nice.', tips:[], marks:{ hook:'got', topic:'got', details:'got', flow:'got', ending:'got' }, care:true, left:3 } }; click2(btn2(/Ask the coach/)); await tick(); await tick(); await tick();
ok(/grown-up you trust/.test(d2.querySelector('#view').textContent), 'care note shown');
coachReply = { status:502, body:{ error:'coach_unavailable' } }; click2(btn2(/Ask the coach/)); await tick(); await tick(); await tick();
ok(/napping/.test(d2.querySelector('#view').textContent), '502 message');
ta2.value = 'Too short.'; ta2.dispatchEvent(new w2.Event('input', { bubbles:true })); const n = coachCalls.length; click2(btn2(/Ask the coach/)); await tick(); ok(coachCalls.length === n, 'short text is not sent');
}
/* other subjects keep their screens */
const w3 = phone({ 'flock-quest-v1': { subject:'hist', tab:'learn', xp:0, m:{}, hs:{}, chk:{} } }); ok(/Coming soon/.test(w3.document.querySelector('#view').textContent) && w3.document.querySelector('#nav button').textContent.trim() === 'Learn', 'other shells unchanged');
ok(!/NaN|undefined|\[object/.test(d.querySelector('#view').textContent + d2.querySelector('#view').textContent), 'no junk text on screen');
console.log(errs.length ? errs.join('\n') : 'WRITING TESTS: NO ERRORS');
process.exit(errs.length ? 1 : 0);
})();
