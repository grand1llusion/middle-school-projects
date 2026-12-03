/* Phone screenshots of the sign-in screens and the leaderboard (375x667 light, 390x844 dark), against a fake API.
   Run: PW=/opt/npm-tools/node_modules/playwright node tests/signin-shots.js <outdir> */
const { chromium } = require(process.env.PW || 'playwright'); const path = require('path'), fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const cfg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../config.json'), 'utf8'));
const page = 'file://' + path.resolve(__dirname, '../build/_page.html');
const fake = `window.__TEST__ = true; (() => {
  const claimed = ['BouncyBunny','CozyPenguin','LoudDog','LuckyDuck','MightyElephant','SleepyPanda','SparklyOtter','TallGiraffe','WigglyPiglet','SplashyDolphin','CrunchySquirrel','DizzyDragonfly'];
  const pool = [['FluffyKitten','LoudDog','LuckyDuck','SillyGoose','HappyKoala'],['MightyElephant','CrunchySquirrel','SplashyDolphin','WobblyFlamingo','DizzyDragonfly']]; let np = 0;
  const row = (r, n, st) => ({ rank: r, playerId: n === 'FluffyKitten' ? window.__PID : 'P' + n, displayName: n, coat: r % 6, wear: [], stars: st, streak: r % 3, kittens: 1 + r % 4 });
  const board = { period: 'week', total: 14, rows: [row(1,'LoudDog',42),row(2,'LuckyDuck',37),row(3,'FluffyKitten',24),row(4,'SleepyPanda',18),row(5,'MightyElephant',11),row(6,'BouncyBunny',9),row(7,'CozyPenguin',4),row(8,'TallGiraffe',0)], ownRow: row(3,'FluffyKitten',24) };
  const res = (b, s = 200) => ({ ok: s < 400, status: s, json: async () => b });
  window.fetch = async (url, o = {}) => {
    const p = String(url).replace(${JSON.stringify(cfg.apiUrl)}, '');
    if (p.startsWith('/v1/names/available')) return res({ names: pool[np++ % 2], full: false });
    if (p === '/v1/names/claimed') return res({ names: claimed });
    if (p === '/v1/auth/claim' || p === '/v1/auth/login') { const b = JSON.parse(o.body); return res({ idToken: 'i', accessToken: 'a', refreshToken: 'r', expiresIn: 3600, playerId: window.__PID, displayName: b.name, clientId: 'c' }); }
    if (/progress$/.test(p)) return res({ doc: JSON.parse(o.body).doc, rev: 1 });
    if (/\\/clubs$/.test(p)) return res({ clubs: [{ clubId: 'C1', name: 'The Cousins', inviteCode: 'KQ7M2X' }] });
    if (/leaderboard/.test(p)) return res(board);
    return res({}, 404);
  };
  window.__PID = 'PIDFLUFFYKIT';
})();`;
(async () => {
  const b = await chromium.launch(); const all = [];
  for (const [tag, vp, dark] of [['375', { width: 375, height: 667 }, false], ['390d', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' }), p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(fake);
    await p.goto(page); await p.waitForTimeout(400);
    const shot = n => p.screenshot({ path: path.join(out, `${tag}_${n}.png`) });
    const over = async n => { const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o > 0) errs.push(n + ' overflows by ' + o); };
    const sheetFits = async n => { const r = await p.evaluate(() => { const s = document.querySelector('#sheet .sheet'); return s ? s.scrollHeight - s.clientHeight : 0; }); if (r > 0) errs.push(n + ' sheet scrolls by ' + r); };
    const pin = async s => { for (const c of s) await p.click(`#sheet .keypad button[aria-label="${c}"]`); await p.waitForTimeout(300); };
    await p.click('#nav button >> nth=4'); await p.waitForTimeout(300); await shot('club_out'); await over('club_out');
    await p.click("text=I'm new"); await p.waitForTimeout(300); await shot('names'); await sheetFits('names');
    await p.click('text=Show me more names'); await p.waitForTimeout(300); await shot('names_more');
    await p.click('#sheet .nbtn >> nth=0'); await p.waitForTimeout(250); await pin('12'); await shot('pin_make'); await sheetFits('pin_make');
    await pin('34'); await shot('pin_again'); await pin('1234');
    await p.waitForTimeout(300); await shot('write_down'); await sheetFits('write_down');
    await p.waitForTimeout(3200); await shot('write_down_ready');
    await p.click('text=I wrote it down'); await p.waitForTimeout(700); await shot('club_board'); await over('club_board');
    await p.evaluate(() => document.querySelector('#view').scrollIntoView()); await p.waitForTimeout(100);
    await p.screenshot({ path: path.join(out, `${tag}_club_board_full.png`), fullPage: true });
    await p.evaluate(() => window.__T.CLOUD.signOut()); await p.waitForTimeout(300); await shot('welcome_back');
    await p.click('#view .btn.ok >> nth=0'); await p.waitForTimeout(250); await shot('login_pin'); await sheetFits('login_pin');
    await p.click('#sheet >> text=not me'); await p.waitForTimeout(300); await shot('name_grid'); await sheetFits('name_grid');
    console.log(tag, errs.length ? errs.join('; ') : 'no overflow / errors'); await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
