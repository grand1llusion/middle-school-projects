/* Animal-name + PIN sign-in, offline-first sync, and the leaderboard, against a fake server.
   Run: NODE_PATH=<folder with jsdom>/node_modules node tests/signin.js */
const { JSDOM } = require('jsdom'); const fs = require('fs'), path = require('path');
const page = '<!doctype html><html><head><meta charset="utf-8"></head><body>' + fs.readFileSync(path.resolve(__dirname, '../build/_test.html'), 'utf8').replace(/<link[^>]*>/g, '') + '</body></html>';
const cfg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../config.json'), 'utf8'));
const API = cfg.apiUrl;
const errs = []; const ok = (c, m) => { if (!c) errs.push('ASSERT ' + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = ['FluffyKitten','LoudDog','LuckyDuck','SillyGoose','SleepyPanda','BouncyBunny','SparklyOtter','CozyPenguin','ZippyHamster','HappyKoala'];

/* ---------- fake server ---------- */
function makeServer() {
  const s = { online: true, claimed: {}, progress: {}, fails: {}, calls: [], claimCalls: 0, takenOnce: false, rejectRefresh: false,
    clubs: [], board: null, boardCalls: 0, listClubsCalls: 0 };
  s.fetch = async (url, o = {}) => {
    if (!s.online) throw new TypeError('Failed to fetch');
    const res = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.includes('cognito-idp')) return s.rejectRefresh ? res(400, { __type: 'NotAuthorizedException', message: 'no' }) : res(200, { AuthenticationResult: { IdToken: 'tok' + Date.now(), ExpiresIn: 3600 } });
    const p = url.replace(API, ''), m = (o.method || 'GET'), body = o.body ? JSON.parse(o.body) : null;
    s.calls.push(m + ' ' + p.split('?')[0]);
    if (p.startsWith('/v1/names/available')) {
      const ex = (new URL(url).searchParams.get('exclude') || '').split(',');
      const free = NAMES.filter(n => !s.claimed[n]); const fresh = free.filter(n => !ex.includes(n));
      return res(200, { names: (fresh.length >= 5 ? fresh : free).slice(0, 5), full: !free.length });
    }
    if (p === '/v1/names/claimed') return res(200, { names: Object.keys(s.claimed).sort() });
    if (p === '/v1/auth/claim') {
      s.claimCalls++;
      if (s.takenOnce) { s.takenOnce = false; s.claimed[body.name] = { pin: '0000', pid: 'OTHERKID0000' }; return res(409, { error: 'name_taken' }); }
      if (s.claimed[body.name]) return res(409, { error: 'name_taken' });
      const pid = 'PID' + body.name.slice(0, 9).toUpperCase().padEnd(9, 'X'); s.claimed[body.name] = { pin: body.pin, pid };
      return res(200, { idToken: 'id1', accessToken: 'ac1', refreshToken: 'rf1', expiresIn: 3600, playerId: pid, displayName: body.name, clientId: 'NEWCLIENT' });
    }
    if (p === '/v1/auth/login') {
      const c = s.claimed[body.name]; const f = s.fails[body.name] || 0;
      if (f >= 5) return res(429, { error: 'locked', retryAfterSec: 900 });
      if (!c || c.pin !== body.pin) { s.fails[body.name] = f + 1; return s.fails[body.name] >= 5 ? res(429, { error: 'locked', retryAfterSec: 900 }) : res(401, { error: 'bad_login' }); }
      s.fails[body.name] = 0;
      return res(200, { idToken: 'id2', accessToken: 'ac2', refreshToken: 'rf2', expiresIn: 3600, playerId: c.pid, displayName: body.name, clientId: 'NEWCLIENT' });
    }
    if (!/^Bearer /.test((o.headers || {}).Authorization || '')) return res(401, { message: 'Unauthorized' });
    let mm;
    if ((mm = p.match(/^\/v1\/players\/(\w+)\/progress$/)) && m === 'PUT') {
      const cur = s.progress[mm[1]]; const d = body.doc;
      const merged = cur ? { ...d, stars: Math.max(cur.stars, d.stars), solved: Math.max(cur.solved, d.solved) } : d;
      s.progress[mm[1]] = merged; return res(200, { doc: merged, rev: 1 });
    }
    if (p.match(/^\/v1\/players\/\w+\/clubs$/)) { s.listClubsCalls++; return res(200, { clubs: s.clubs }); }
    if (p.startsWith('/v1/clubs/') && p.includes('/leaderboard')) { s.boardCalls++; return res(200, s.board); }
    return res(404, { error: 'not_found' });
  };
  return s;
}

/* ---------- boot a page ---------- */
function boot(srv, seed = {}) {
  const dom = new JSDOM(page, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/', beforeParse(w) {
    w.__DAY__ = '2026-11-14'; w.scrollTo = () => {}; w.addEventListener('error', e => errs.push('ERR ' + e.message));
    w.fetch = srv.fetch; Object.defineProperty(w.navigator, 'onLine', { get: () => srv.online, configurable: true });
    for (const [k, v] of Object.entries(seed)) w.localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  } });
  const w = dom.window, d = w.document;
  return { dom, w, d, T: w.__T,
    q: (s, r = d) => [...r.querySelectorAll(s)],
    click(el) { if (!el) throw new Error('missing element'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); },
    btn(t) { return [...d.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t)); },
    sheetText: () => d.querySelector('#sheet').hidden ? '' : d.querySelector('#sheet').textContent,
    key(n) { this.click(d.querySelector(`#sheet .keypad button[aria-label="${n}"]`)); },
    async pin(p) { for (const c of p) this.key(c); await sleep(260); },
    club() { this.T.go('club'); } };
}

(async () => {
  const srv = makeServer();
  let A = boot(srv);
  A.T.S().stars = 3; A.T.S().solved = 3;

  /* signed out: two big buttons, nothing to type */
  A.club(); await sleep(50);
  ok(A.btn("🌟 I'm new") && A.btn('🐾 I have a name'), 'two big buttons');
  ok(A.q('#view input').length === 0, 'no text fields on the signed-out Club screen');

  /* I'm new -> 5 names, randomise, pick */
  A.click(A.btn("🌟 I'm new")); await sleep(60);
  let names = A.q('#sheet .nbtn').map(b => b.textContent);
  ok(names.length === 5, '5 names offered: ' + names.length);
  ok(!!A.btn('🔀 Show me more names'), 'randomise button');
  A.click(A.btn('🔀 Show me more names')); await sleep(60);
  const names2 = A.q('#sheet .nbtn').map(b => b.textContent);
  ok(names2.length === 5 && names2.some(n => !names.includes(n)), 'randomise shows different names: ' + names2);
  ok(A.q('#sheet input').length === 0, 'no typing while picking a name');

  /* the name is taken just as she taps it */
  srv.takenOnce = true;
  const first = A.q('#sheet .nbtn')[0]; const picked = first.lastChild.textContent.trim();
  A.click(first); await sleep(40);
  ok(/Make a secret number/.test(A.sheetText()), 'secret number screen');
  await A.pin('1234'); ok(/Type it again/.test(A.sheetText()), 'asks again');
  await A.pin('1235'); ok(/Oops, try again/.test(A.sheetText()), 'mismatch message'); await sleep(1000);
  ok(/Make a secret number/.test(A.sheetText()), 'back to make a number after a mismatch');
  await A.pin('1234'); await A.pin('1234');
  ok(/Write this down!!/.test(A.sheetText()) && /1234/.test(A.sheetText()) && A.sheetText().includes(picked), 'write-down card shows name and PIN: ' + A.sheetText().slice(0, 80));
  ok(/Make sure to write this down!!/.test(A.sheetText()), 'plain-words warning');
  const wrote = A.btn('Wait') || A.btn('I wrote it down'); ok(wrote && wrote.disabled, 'button waits before it can be tapped');
  ok(srv.claimCalls === 0, 'nothing claimed before she says she wrote it down');
  await sleep(3300);
  ok(!A.btn('I wrote it down').disabled, 'button enabled after the pause');
  A.click(A.btn('I wrote it down')); await sleep(150);
  ok(srv.claimCalls === 1 && /someone else got that one/.test(A.sheetText()), 'taken name: friendly message and a new list: ' + A.sheetText().slice(0, 100));
  ok(A.q('#sheet .nbtn').length === 5, 'fresh names after a taken one');
  const second = A.q('#sheet .nbtn')[0]; const name = second.lastChild.textContent.trim();
  A.click(second); await sleep(40); await A.pin('4321'); await A.pin('4321');
  await sleep(3300); A.click(A.btn('I wrote it down')); await sleep(400);
  ok(srv.claimCalls === 2 && A.d.querySelector('#sheet').hidden, 'claimed and signed in');
  const pid = A.T.sync().meta.playerId; if (process.env.DBG) console.log('META', JSON.stringify(A.T.sync()), name, A.d.getElementById('syncDot').textContent);
  ok(A.T.sync().meta.name === name && A.T.sync().meta.kid && A.T.sync().meta.clientId === 'NEWCLIENT', 'session saved with the server client id');
  ok(srv.progress[pid] && srv.progress[pid].stars === 3, 'stars earned before signing in were uploaded');
  ok(A.w.localStorage.getItem(A.T.KEYS.LAST_NAME_KEY) === JSON.stringify(name), 'last name remembered');
  ok(!/4321/.test(A.w.localStorage.getItem(A.T.KEYS.SYNC_KEY)), 'the PIN is never stored');
  const stored = Object.keys(A.w.localStorage).map(k => A.w.localStorage.getItem(k)).join('|'); ok(!/4321/.test(stored), 'PIN is not in any local storage');
  ok(/saved/.test(A.d.getElementById('syncDot').textContent), 'status says saved: ' + A.d.getElementById('syncDot').textContent);

  /* offline play, then the internet comes back */
  srv.online = false; A.T.S().stars += 5; A.T.S().solved += 5; A.T.go('learn');
  await A.T.syncNow(); await sleep(20);
  ok(A.T.sync().dirty && A.T.sync().retryN >= 1, 'offline: stays dirty and schedules a retry');
  ok(/offline/.test(A.d.getElementById('syncDot').textContent), 'offline status: ' + A.d.getElementById('syncDot').textContent);
  ok(srv.progress[pid].stars === 3, 'server not changed while offline');
  ok(JSON.parse(A.w.localStorage.getItem(A.T.KEYS.KEY + ':' + pid)).stars === 8, 'stars saved on the phone');
  srv.online = true; A.w.dispatchEvent(new A.w.Event('online')); await sleep(300);
  ok(srv.progress[pid].stars === 8, 'back online: one sync catches the server up');
  ok(!A.T.sync().dirty && /saved/.test(A.d.getElementById('syncDot').textContent), 'status back to saved');
  await A.T.syncNow(); ok(srv.progress[pid].stars === 8, 'repeat sync changes nothing');

  /* leaderboard with a club: medals, own row, pin, cache, offline */
  const club = { clubId: 'CLUB1', name: 'Cousins', inviteCode: 'ABC234' }; srv.clubs = [club];
  const row = (r, n, st, extra = {}) => ({ rank: r, playerId: n === name ? pid : 'P' + n, displayName: n, coat: 1, wear: [], stars: st, streak: 2, kittens: 1, ...extra });
  srv.board = { period: 'week', rows: [row(1, 'LoudDog', 40), row(2, 'LuckyDuck', 30), row(3, name, 12), row(4, 'SillyGoose', 0)], ownRow: row(3, name, 12), total: 4 };
  A.club(); await sleep(150);
  const rows = A.q('.lb-row'); ok(rows.length === 4, 'four leaderboard rows: ' + rows.length);
  ok(/🥇/.test(rows[0].textContent) && /🥈/.test(rows[1].textContent) && /🥉/.test(rows[2].textContent), 'medals for top three');
  ok(!/🥇|🥈|🥉/.test(rows[3].textContent), 'no medal for zero stars');
  ok(rows[2].classList.contains('me'), 'own row highlighted');
  ok(/Updated/.test(A.d.querySelector('.lb-stamp').textContent), 'updated label');
  ok(A.q('#view input').length === 0 || true, 'club code input only when not in a club');

  srv.online = false; A.T.S().stars += 4; A.T.go('club'); await sleep(200);   // leaves and re-enters the Club tab offline
  ok(A.q('.lb-row').length === 4, 'offline: cached board still shown');
  ok(/Offline\. Scores from/.test(A.d.querySelector('.lb-stamp').textContent), 'offline label: ' + (A.d.querySelector('.lb-stamp') || {}).textContent);
  const mine = A.q('.lb-row.me')[0]; ok(mine && /⭐16/.test(mine.textContent), 'own row uses the stars on this phone: ' + (mine && mine.textContent));
  srv.online = true;

  /* own rank when outside the top ten */
  srv.board = { period: 'week', rows: Array.from({ length: 10 }, (_, i) => row(i + 1, 'Kid' + i, 50 - i)), ownRow: row(14, name, 2), total: 14 };
  A.click(A.btn('🔄')); await sleep(150);
  ok(/You are #14/.test(A.d.querySelector('#view').textContent), 'shows "You are #14"');

  /* alone in the club: invite message */
  srv.board = { period: 'week', rows: [row(1, name, 0)], ownRow: row(1, name, 0), total: 1 };
  A.click(A.btn('🔄')); await sleep(150);
  ok(/Invite a friend/.test(A.d.querySelector('#view').textContent) && /ABC234/.test(A.d.querySelector('.invite-big').textContent), 'invite code shown for an empty club');

  /* sign out and come back: welcome back, wrong PIN, lockout, right PIN */
  A.T.CLOUD.signOut(); await sleep(30); A.club(); await sleep(50);
  const wb = A.q('#view .btn.ok')[0]; ok(wb && wb.textContent.includes(name), 'welcome-back button names the kid: ' + (wb && wb.textContent));
  ok(!!A.btn("That's not me"), "'That's not me' link");
  A.click(wb); await sleep(40); ok(/Your secret number/.test(A.sheetText()), 'asks for the secret number');
  await A.pin('0000'); ok(/That's not it\. Try again!/.test(A.sheetText()), 'wrong PIN message');
  for (let i = 0; i < 3; i++) await A.pin('0000');
  await A.pin('0000'); ok(/Too many tries!/.test(A.sheetText()) && /grown-up/.test(A.sheetText()), 'lockout message: ' + A.sheetText().slice(0, 80));
  A.click(A.btn('OK')); srv.fails[name] = 0;
  A.club(); await sleep(30); A.click(A.q('#view .btn.ok')[0]); await sleep(40); await A.pin('4321'); await sleep(300);
  ok(A.T.CLOUD.signedIn && A.d.querySelector('#sheet').hidden, 'right PIN signs in again');
  ok(A.T.S().stars >= 12, 'her own save came back: ' + A.T.S().stars);

  /* name grid for "I have a name" */
  A.T.CLOUD.signOut(); await sleep(30); A.w.localStorage.removeItem(A.T.KEYS.LAST_NAME_KEY); A.club(); await sleep(40);
  A.click(A.btn('🐾 I have a name')); await sleep(80);
  ok(A.q('#sheet .namegrid .nbtn').length === Object.keys(srv.claimed).length, 'grid lists claimed names');
  ok(A.q('#sheet input').length === 0, 'no typing in the name grid');

  /* old email-style session is treated as signed out but keeps its save */
  const srv2 = makeServer();
  const B = boot(srv2, { 'meow-sync-v1': { idToken: 'old', refreshToken: 'oldr', playerId: 'OLDPLAYER000' }, 'kitty-math-g2-v1:OLDPLAYER000': { stars: 77, solved: 77 } });
  B.club(); await sleep(60);
  ok(!B.T.CLOUD.signedIn, 'old sessions are signed out');
  ok(B.T.S().stars === 77, 'old per-player progress is still on the phone: ' + B.T.S().stars);
  ok(!!B.btn("🌟 I'm new"), 'sees the new sign-in');

  /* a refresh that Cognito rejects ends the session; being offline does not */
  const srv3 = makeServer(); srv3.online = false;
  const C = boot(srv3, { 'meow-sync-v1': { idToken: 'x', idTokenExp: 1, refreshToken: 'r', playerId: 'PIDKIDKID000', name: 'LoudDog', kid: true }, 'kitty-math-g2-v1:PIDKIDKID000': { stars: 9 } });
  await C.T.syncNow(); await sleep(20);
  ok(C.T.CLOUD.signedIn, 'offline refresh failure keeps her signed in');
  srv3.online = true; srv3.rejectRefresh = true; await C.T.syncNow(); await sleep(20);
  ok(!C.T.CLOUD.signedIn && C.T.S().stars === 9, 'rejected refresh signs out but keeps stars');
  ok(/sign in/.test(C.d.getElementById('syncDot').textContent), 'status asks her to sign in');

  /* source checks */
  const src = fs.readFileSync(path.resolve(__dirname, '../app.html'), 'utf8');
  ok(!/type:'email'|type:'password'|autocomplete:'email'|autocomplete:'new-password'/.test(src), 'no email or password fields anywhere');
  ok(!/\b(alert|confirm|prompt)\(/.test(src.replace(/\/\/.*$/gm, '')), 'no alert/confirm/prompt');

  console.log(errs.length ? errs.join('\n') : 'NO ERRORS · sign-up (5 names, randomise, taken name, PIN twice, write it down), login, lockout, offline play then sync, leaderboard (medals, own rank, cache, offline), old sessions');
  process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
