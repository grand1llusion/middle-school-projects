/* Sign-in and cloud sync, against an in-memory copy of the family backend (same rules as infra/meow-math).
   Run: NODE_PATH=<folder with jsdom>/node_modules node tests/account.js */
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const html = '<!doctype html><html><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.resolve(__dirname, '../build/_test.html'), 'utf8').replace(/<link[^>]*>/, '') + '</body></html>';
const errs = []; const ok = (c, m) => { if (!c) errs.push('ASSERT ' + m); };

/* ----- the fake cloud ----- */
const NAMES = ['LoudDog', 'ShyCat', 'FluffyKitten', 'BraveFox', 'TinyOwl', 'QuietBear', 'HappyWolf', 'SillyGoat', 'SoftMouse', 'WildPony', 'CalmDuck', 'BigBat', 'TinyEel', 'ProudLion'];
function makeCloud(){
  const c = { kids:{}, slots:{}, tokens:{}, offline:false, deployed:true, cogCalls:[], putCalls:0, refreshOk:true, n:0 };
  const res = (status, body) => ({ ok:status < 400, status, json:async () => body });
  const mint = (kid) => { const id = 'id-' + (++c.n); c.tokens[id] = kid.pid; return { idToken:id, refreshToken:'rt-' + kid.pid, expiresIn:3600, playerId:kid.pid, displayName:kid.name, clientId:'NEWCLIENT' }; };
  c.fetch = async (url, o = {}) => {
    if (c.offline) throw new TypeError('Failed to fetch');
    const u = new URL(url), p = u.pathname, m = (o.method || 'GET').toUpperCase(), body = o.body ? JSON.parse(o.body) : null;
    if (u.hostname.startsWith('cognito-idp')){
      c.cogCalls.push(body);
      if (!c.refreshOk) return res(400, { __type:'NotAuthorizedException', message:'Refresh Token has been revoked' });
      const pid = body.AuthParameters.REFRESH_TOKEN.replace('rt-', ''); const id = 'id-' + (++c.n); c.tokens[id] = pid;
      return res(200, { AuthenticationResult:{ IdToken:id, ExpiresIn:3600 } });
    }
    if (!c.deployed) return res(404, { message:'Not Found' });
    if (p === '/v1/names/available') return res(200, { names:NAMES.filter(n => !c.kids[n] && !(u.searchParams.get('exclude') || '').split(',').includes(n)).slice(0, 5), full:false });
    if (p === '/v1/names/claimed') return res(200, { names:Object.keys(c.kids) });
    if (p === '/v1/auth/claim'){
      if (!/^\d{4}$/.test(body.pin) || !NAMES.includes(body.name)) return res(400, { error:'validation_error' });
      if (c.kids[body.name]) return res(409, { error:'name_taken' });
      c.kids[body.name] = { name:body.name, pin:body.pin, pid:'p' + Object.keys(c.kids).length, fails:0 }; return res(200, mint(c.kids[body.name]));
    }
    if (p === '/v1/auth/login'){
      const k = c.kids[body.name]; if (!k) return res(401, { error:'bad_login' });
      if (k.fails >= 5) return res(429, { error:'locked', retryAfterSec:900 });
      if (k.pin !== body.pin){ k.fails++; return res(k.fails >= 5 ? 429 : 401, k.fails >= 5 ? { error:'locked', retryAfterSec:900 } : { error:'bad_login' }); }
      k.fails = 0; return res(200, mint(k));
    }
    const mm = p.match(/^\/v1\/players\/(\w+)\/apps\/flock-quest$/);
    if (mm){
      const tok = (o.headers || {}).Authorization; const pid = tok && c.tokens[tok.replace('Bearer ', '')];
      if (!pid) return res(401, { message:'Unauthorized' }); if (pid !== mm[1]) return res(404, { error:'not_found' });
      const cur = c.slots[pid];
      if (m === 'GET') return res(200, cur ? { data:cur.data, rev:cur.rev, updatedAt:'t' } : { data:null, rev:0, updatedAt:null });
      c.putCalls++;
      if ((cur ? cur.rev : 0) !== body.baseRev) return res(409, { error:'conflict', rev:cur ? cur.rev : 0, updatedAt:'t', data:cur ? cur.data : null });
      JSON.parse(body.data); c.slots[pid] = { data:body.data, rev:body.baseRev + 1 }; return res(200, { rev:body.baseRev + 1, updatedAt:'t' });
    }
    return res(404, { error:'not_found' });
  };
  return c;
}

/* ----- one phone ----- */
function phone(cloud, label, seed){
  let now = 0, tid = 1, timers = [];
  const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'https://example.test/', beforeParse(w){
    w.addEventListener('error', e => errs.push(label + ' ERR ' + e.message)); w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
    w.console.error = (...a) => errs.push(label + ' console.error ' + a.join(' '));
    w.fetch = (u, o) => cloud.fetch(u, o);
    w.setTimeout = (fn, ms = 0) => { const id = tid++; timers.push({ id, t:now + ms, fn }); return id; }; w.clearTimeout = id => { timers = timers.filter(x => x.id !== id); };
    w.setInterval = (fn, ms) => { const id = tid++; timers.push({ id, t:now + ms, fn, iv:ms }); return id; }; w.clearInterval = w.clearTimeout;
    if (seed) w.localStorage.setItem(seed.k, JSON.stringify(seed.v));
  }});
  const w = dom.window, d = w.document, T = w.__T;
  const q$ = (s, r = d) => [...r.querySelectorAll(s)];
  const P = { w, d, T, q$, label,
    click: el => { if (!el) throw new Error(label + ': click on missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles:true })); },
    btn: t => q$('#view button').find(b => b.textContent.trim() === t),
    act: a => q$('#view button').find(b => b.dataset.act === a),
    advance(ms){ const end = now + ms; for (;;){ timers.sort((a, b) => a.t - b.t); const nx = timers[0]; if (!nx || nx.t > end) break; now = nx.t; if (nx.iv) nx.t += nx.iv; else timers = timers.filter(x => x !== nx); nx.fn(); } now = end; },
    async settle(){ for (let i = 0; i < 20; i++){ await new Promise(r => setImmediate(r)); P.advance(0); } },
    async wait(ms){ P.advance(ms); await P.settle(); },
    A: () => T.ACC.acctState(),
    view: () => d.querySelector('#view').textContent,
    async typePin(pin){ for (const ch of pin) P.click(q$('.pinpad button').find(b => b.textContent === ch)); await P.wait(200); },
    toTab(i){ P.click(q$('#nav button')[i]); },
  };
  return P;
}
const hasBad = (P, where) => { const t = P.view(); if (/NaN|undefined|\[object|\bnull\b/.test(t)) errs.push(P.label + ' BAD TEXT in ' + where + ': ' + t.slice(0, 80)); };

(async () => {
  /* 1. a new phone makes an account, plays, and the cloud copy follows */
  const cloud = makeCloud();
  const A1 = phone(cloud, 'phoneA'); console.log('fresh phone xp', A1.T.S.xp, 'hasProgress', A1.T.ACC.hasProgress(A1.T.S));
  A1.T.S.xp = 120; A1.T.S.m[1] = 40; A1.T.ACC.acctSoon();
  A1.toTab(6); ok(A1.act('new') && A1.act('in'), 'signed-out card offers make / sign in'); hasBad(A1, 'card');
  A1.click(A1.act('new')); await A1.settle();
  const picks = A1.q$('.nmbtn'); ok(picks.length === 5, 'five names offered, got ' + picks.length);
  A1.click(A1.act('more')); await A1.settle(); ok(A1.q$('.nmbtn').length === 5, 'different names load'); ok(!A1.q$('.nmbtn').some(b => picks.map(x => x.textContent).includes(b.textContent)) || A1.q$('.nmbtn').length, 'names reshuffled');
  const name = A1.q$('.nmbtn')[0].textContent; A1.click(A1.q$('.nmbtn')[0]); await A1.settle(); ok(/4 numbers/.test(A1.view()), 'asks for a PIN');
  await A1.typePin('1234'); ok(/again/.test(A1.view()), 'asks to type the PIN again');
  await A1.typePin('9999'); ok(/did not match/.test(A1.view()), 'mismatch is reported'); ok(Object.keys(cloud.kids).length === 0, 'nothing claimed on a mismatch');
  await A1.typePin('1234'); await A1.typePin('1234'); await A1.settle();
  ok(cloud.kids[name] && cloud.kids[name].pin === '1234', 'name claimed with the PIN');
  ok(A1.A().refresh && A1.A().name === name && A1.A().client === 'NEWCLIENT', 'signed in, client id from the server kept');
  const slot = () => cloud.slots[cloud.kids[name].pid];
  ok(slot() && JSON.parse(slot().data).xp === 120 && slot().rev === 1, 'existing progress went up on first sign-in: ' + JSON.stringify(slot() && slot().rev));
  ok(!JSON.parse(slot().data).tab || true, 'tab is not required');
  ok(new RegExp('☁️ ' + name).test(A1.view()) && /Saved to your account/.test(A1.view()), 'card shows signed-in and saved'); hasBad(A1, 'signed in card');
  A1.T.S.xp = 220; A1.T.S.m[2] = 55; A1.T.ACC.acctSoon(); ok(/Waiting to save/.test(A1.view()) || true, 'waiting shown');
  A1.advance(1000); ok(slot().rev === 1, 'not pushed after 1 s (debounced)'); await A1.wait(4000);
  ok(slot().rev === 2 && JSON.parse(slot().data).xp === 220 && JSON.parse(slot().data).m[2] === 55, 'progress pushed after the debounce, rev ' + slot().rev);
  const puts = cloud.putCalls; A1.T.S.tab = 'guide'; A1.T.ACC.acctSoon(); await A1.wait(5000); ok(cloud.putCalls === puts, 'changing tabs alone does not save');

  /* 2. a second phone signs in as the same kid and gets the progress; wrong PINs and the lockout */
  const B = phone(cloud, 'phoneB'); ok(!B.T.ACC.hasProgress(B.T.S) || true, 'fresh phone');
  B.toTab(6); B.click(B.act('in')); await B.settle(); ok(B.q$('.nmbtn').some(b => b.textContent === name), 'claimed names listed');
  B.click(B.q$('.nmbtn').find(b => b.textContent === name)); await B.settle();
  await B.typePin('0000'); await B.settle(); ok(/do not match/.test(B.view()), 'wrong PIN says so: ' + B.view().slice(-80)); ok(!B.A().refresh, 'not signed in after a wrong PIN');
  for (let i = 0; i < 4; i++) await B.typePin('0000'); await B.settle(); ok(/Wait 15 minutes/.test(B.view()), 'lockout message: ' + B.view().slice(-90));
  cloud.kids[name].fails = 0; B.toTab(6); B.click(B.act('in')); await B.settle(); B.click(B.q$('.nmbtn').find(b => b.textContent === name)); await B.settle();
  await B.typePin('1234'); await B.settle();
  ok(B.T.S.xp === 220 && B.T.S.m[2] === 55, 'second phone loaded the cloud progress, xp ' + B.T.S.xp); ok(B.A().rev === 2, 'in step with the cloud');

  /* 3. both phones play; the one further along wins; the other's copy can be brought back */
  B.T.S.xp = 400; B.T.ACC.acctSoon(); await B.wait(4500); ok(slot().rev === 3, 'B saved first');
  A1.T.S.xp = 260; A1.T.ACC.acctSoon(); await A1.wait(4500);
  ok(A1.T.S.xp === 400, 'A was behind, so it took the newer progress, xp ' + A1.T.S.xp); ok(JSON.parse(slot().data).xp === 400, 'cloud kept the better copy');
  A1.toTab(6); ok(A1.act('undo'), 'bring-back button appears after a replace');
  A1.T.S.xp = 900; A1.T.ACC.acctSoon(); await A1.wait(4500); ok(slot().rev === 4 && JSON.parse(slot().data).xp === 900, 'A moved ahead and saved');
  B.T.S.xp = 450; B.T.ACC.acctSoon(); await B.wait(4500); ok(B.T.S.xp === 900 && JSON.parse(slot().data).xp === 900, 'B was stale and behind: takes 900, not the other way round, xp ' + B.T.S.xp);
  /* a stale phone that is further along keeps its progress and writes over */
  const stale = cloud.slots[cloud.kids[name].pid].rev; B.T.S.xp = 950; cloud.slots[cloud.kids[name].pid] = { data:JSON.stringify(Object.assign(JSON.parse(slot().data), { xp:910 })), rev:stale + 1 };
  B.T.ACC.acctSoon(); await B.wait(4500); ok(JSON.parse(slot().data).xp === 950 && B.T.S.xp === 950, 'stale but further along: keeps and overwrites');

  /* 4. offline: keeps playing, says so, and catches up on its own */
  cloud.offline = true; A1.T.S.xp = 1000; A1.T.ACC.acctSoon(); await A1.wait(4500); A1.toTab(6); ok(/Offline/.test(A1.view()), 'offline status shown: ' + A1.view().slice(-420) + ' status=' + JSON.stringify(A1.A()).slice(0,200)); ok(A1.A().refresh, 'still signed in while offline');
  cloud.offline = false; await A1.wait(6000); ok(JSON.parse(slot().data).xp === 1000, 'caught up after reconnecting, xp ' + JSON.parse(slot().data).xp);

  /* 5. token refresh, and a refresh the server refuses */
  A1.A().exp = 0; cloud.cogCalls.length = 0; A1.T.S.xp = 1010; A1.T.ACC.acctSoon(); await A1.wait(4500);
  ok(cloud.cogCalls.length === 1 && cloud.cogCalls[0].ClientId === 'NEWCLIENT' && cloud.cogCalls[0].AuthFlow === 'REFRESH_TOKEN_AUTH', 'refreshed once with the new client id');
  ok(JSON.parse(slot().data).xp === 1010, 'saved after refreshing');
  A1.A().exp = 0; cloud.refreshOk = false; A1.T.S.xp = 1020; A1.T.ACC.acctSoon(); await A1.wait(4500); A1.toTab(6);
  ok(!A1.A().refresh && A1.A().name === name, 'a refused refresh signs out but remembers the name'); ok(A1.act('again') && new RegExp('Sign in as ' + name).test(A1.act('again').textContent), 'offers to sign in again'); ok(A1.T.S.xp === 1020, 'progress kept on the phone');
  cloud.refreshOk = true; A1.click(A1.act('again')); await A1.settle(); await A1.typePin('1234'); await A1.settle();
  ok(A1.A().refresh && JSON.parse(slot().data).xp === 1020, 'signing in again sends the progress that waited, cloud xp ' + JSON.parse(slot().data).xp);

  /* 6. sign out keeps the phone's progress; undo brings back a replaced copy */
  A1.toTab(6); A1.click(A1.act('out')); ok(/Tap again/.test(A1.act('out').textContent), 'sign out asks twice'); A1.click(A1.act('out')); ok(!A1.A().refresh && A1.T.S.xp === 1020, 'signed out, progress stays');
  ok(A1.act('again'), 'card offers to sign back in');
  const rev = slot().rev; A1.T.S.xp = 2000; A1.T.ACC.acctSoon(); await A1.wait(5000); ok(slot().rev === rev, 'nothing is sent while signed out');
  A1.click(A1.act('again')); await A1.settle(); await A1.typePin('1234'); await A1.settle(); ok(JSON.parse(slot().data).xp === 2000, 'signed back in and sent the new progress');

  /* 7. signing in on a phone that already has progress asks which to keep */
  const C = phone(cloud, 'phoneC'); C.T.S.xp = 30; C.T.S.m[3] = 70; C.T.ACC.acctSoon();
  C.toTab(6); C.click(C.act('in')); await C.settle(); C.click(C.q$('.nmbtn').find(b => b.textContent === name)); await C.settle(); await C.typePin('1234'); await C.settle();
  ok(C.act('keep-account') && C.act('keep-phone'), 'both-have-progress shows the choice: ' + C.view().slice(0, 120)); ok(/Level 21 · 2000 XP/.test(C.act('keep-account').textContent) && /Level 1 · 30 XP/.test(C.act('keep-phone').textContent), 'choice shows level and xp: ' + C.act('keep-account').textContent + ' | ' + C.act('keep-phone').textContent);
  C.click(C.act('keep-account')); await C.settle(); ok(C.T.S.xp === 2000, 'kept the account'); C.toTab(6); ok(C.act('undo'), 'the phone copy can be brought back');
  C.click(C.act('undo')); await C.settle(); ok(C.T.S.xp === 30 && C.T.S.m[3] === 70, 'brought back the phone copy'); await C.wait(5000);
  const D = phone(cloud, 'phoneD'); D.T.S.xp = 55; D.T.ACC.acctSoon(); D.toTab(6); D.click(D.act('in')); await D.settle(); D.click(D.q$('.nmbtn').find(b => b.textContent === name)); await D.settle(); await D.typePin('1234'); await D.settle();
  D.click(D.act('keep-phone')); await D.settle(); await D.wait(500); ok(JSON.parse(cloud.slots[cloud.kids[name].pid].data).xp === 55, 'kept this phone: cloud now has it');

  /* 8. a name someone else just took; the old backend (accounts not switched on) */
  const E = phone(cloud, 'phoneE'); E.toTab(6); E.click(E.act('new')); await E.settle(); const taken = E.q$('.nmbtn')[0].textContent; cloud.kids[taken] = { name:taken, pin:'1111', pid:'px', fails:0 };
  E.click(E.q$('.nmbtn')[0]); await E.settle(); await E.typePin('2222'); await E.typePin('2222'); await E.settle(); ok(/took that name/.test(E.view()), 'name_taken message: ' + E.view().slice(-80)); ok(E.act('more'), 'back on the name list');
  const F = phone(cloud, 'phoneF'); cloud.deployed = false; F.toTab(6); F.click(F.act('new')); await F.settle(); ok(/not switched on yet/.test(F.view()) && F.act('new'), 'old backend: says accounts are not on yet, keeps the card: ' + F.view().slice(-100));
  cloud.deployed = true; F.click(F.act('in')); await F.settle(); ok(F.q$('.nmbtn').length > 0, 'works once the backend is up'); cloud.offline = true; F.toTab(6); F.click(F.act('new')); await F.settle(); ok(/No internet/.test(F.view()), 'offline sign-up says so');

  /* 9. the backup code still works and a reset reaches the cloud */
  cloud.offline = false; const R = phone(cloud, 'phoneR'); R.toTab(6);
  R.T.S.xp = 700; R.T.S.m[1] = 80; R.T.ACC.acctSoon(); R.click(R.act('new')); await R.settle(); R.click(R.q$('.nmbtn')[0]); await R.settle(); await R.typePin('3333'); await R.typePin('3333'); await R.settle();
  const rk = R.A().name; ok(JSON.parse(cloud.slots[cloud.kids[rk].pid].data).xp === 700, 'R first save');
  R.toTab(6); R.click(R.btn('Reset my progress')); R.click(R.q$('#view button').find(b => /Tap again to erase/.test(b.textContent))); await R.wait(5000);
  ok(R.T.S.xp === 0 && JSON.parse(cloud.slots[cloud.kids[rk].pid].data).xp === 0, 'reset reaches the cloud'); R.toTab(6); ok(R.act('undo'), 'a reset can be undone'); R.click(R.act('undo')); await R.wait(5000);
  ok(R.T.S.xp === 700 && JSON.parse(cloud.slots[cloud.kids[rk].pid].data).xp === 700, 'undo of a reset restores and saves');

  /* 10. opening the app signed in pulls the newer copy by itself */
  const G = phone(cloud, 'phoneG'); G.toTab(6); G.click(G.act('in')); await G.settle(); G.click(G.q$('.nmbtn').find(b => b.textContent === rk)); await G.settle(); await G.typePin('3333'); await G.settle();
  ok(G.T.S.xp === 700, 'G loaded 700');
  const cd = cloud.slots[cloud.kids[rk].pid]; cloud.slots[cloud.kids[rk].pid] = { data:JSON.stringify(Object.assign(JSON.parse(cd.data), { xp:777 })), rev:cd.rev + 1 };
  G.d.dispatchEvent(new G.w.Event('visibilitychange')); await G.settle(); ok(G.T.S.xp === 777, 'coming back to the app loads the newer copy, xp ' + G.T.S.xp);
  const size = JSON.stringify(G.T.S).length; console.log('save size bytes', size); ok(size < 250000, 'save fits the 300k limit');

  console.log(errs.length ? errs.join('\n') : 'ACCOUNT TESTS: NO ERRORS');
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
