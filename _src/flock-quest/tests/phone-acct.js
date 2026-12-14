/* Account card on a phone. Run: PW=/opt/npm-tools/node_modules/playwright node tests/phone-acct.js <outdir> */
const {chromium} = require(process.env.PW || 'playwright');
const OUT = process.argv[2] || 'shots'; require('fs').mkdirSync(OUT, {recursive:true});
const WOOLS = ['cream','lav','mint','butter','sky','silver','sage','violet','midnight','gold','glow'], FACES = ['char','brown','tan','plum'], NM = ['Clover','Fern','Willow','Juniper','Lavender','Sage'];
const seed = {m:{1:60,2:30,3:90,4:5,21:40,22:15}, tab:'me', xp:620, best:0, bossRuns:0, hs:{}, chk:{}, subject:'math', mode:'c',
  fl:{sheep:NM.map((n, i) => ({id:'s' + i, name:n, wool:WOOLS[i % 11], face:FACES[i % 4], trait:'Brave', acc:[]})), rescued:{1:1,3:1}, rescued2:{}, hay:7, fed:60, water:40, day:new Date().toISOString().slice(0,10), streak:2, lastPrac:'', xpAcc:0, bossWon:{c:1}, seq:13, sel:'s1', wearSeen:5}};
const MOCK = () => {
  const kids = {}, slots = {};
  window.fetch = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname, body = o.body ? JSON.parse(o.body) : null, R = (s, b) => ({ok:s < 400, status:s, json:async () => b});
    if (u.hostname.startsWith('cognito')) return R(200, {AuthenticationResult:{IdToken:'t2', ExpiresIn:3600}});
    if (p === '/v1/names/available') return R(200, {names:['LoudDog','ShyCat','FluffyKitten','BraveFox','TinyOwl'], full:false});
    if (p === '/v1/names/claimed') return R(200, {names:['QuietBear','HappyWolf']});
    if (p === '/v1/auth/claim' || p === '/v1/auth/login') return R(200, {idToken:'t1', refreshToken:'r1', expiresIn:3600, playerId:'p1', displayName:body.name, clientId:'c'});
    if (/\/apps\/flock-quest$/.test(p)){ if ((o.method || 'GET') === 'GET') return R(200, window.__remote ? {data:JSON.stringify(window.__remote), rev:3, updatedAt:'t'} : {data:null, rev:0}); return R(200, {rev:(body.baseRev || 0) + 1, updatedAt:'t'}); }
    return R(404, {});
  };
};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [W, H, dark] of [[375, 667, false], [390, 844, true]]){
    const ctx = await b.newContext({viewport:{width:W, height:H}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme:dark ? 'dark' : 'light'});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(s => { try { if (!localStorage.getItem('flock-quest-v1')) localStorage.setItem('flock-quest-v1', JSON.stringify(s)); } catch(e){} }, seed);
    await ctx.addInitScript(MOCK);
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../build/_page.html')); await p.waitForTimeout(500);
    const tag = `${W}${dark ? 'd' : ''}`;
    const shot = async n => { await p.waitForTimeout(150); const el = p.locator('.acct'); await el.scrollIntoViewIfNeeded(); await p.screenshot({path:`${OUT}/${tag}_${n}.png`}); };
    const over = async label => { const r = await p.evaluate(() => { const vw = document.documentElement.clientWidth, bad = []; document.querySelectorAll('#view *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > vw + 1 || r.left < -1)) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(r.right)); }); return {sw:document.documentElement.scrollWidth, vw, bad:bad.slice(0, 4)}; }); if (r.sw > r.vw + 1 || r.bad.length){ bad++; console.log(tag, 'OVERFLOW', label, JSON.stringify(r)); } };
    await p.click('#nav button:nth-child(7)'); await p.waitForTimeout(250); await shot('1_home'); await over('home');
    await p.click('.acct [data-act=new]'); await p.waitForTimeout(250); await shot('2_names'); await over('names');
    await p.click('.nmbtn >> nth=0'); await p.waitForTimeout(250); await shot('3_pin'); await over('pin');
    for (const d of '123') await p.click(`.pinpad button:text-is("${d}")`); await shot('4_pin_dots');
    await p.click(`.pinpad button:text-is("4")`); await p.waitForTimeout(300); for (const d of '1234') await p.click(`.pinpad button:text-is("${d}")`); await p.waitForTimeout(900); await shot('5_signedin'); await over('signed in');
    await p.evaluate(() => { document.querySelector('.acct [data-act=out]').click(); document.querySelector('.acct [data-act=out]').click(); }); await p.waitForTimeout(250); await shot('6_signedout_again'); await over('again');
    await p.evaluate(() => { window.__remote = {xp:2400, m:{1:90}}; }); await p.click('.acct [data-act=other]'); await p.waitForTimeout(250); await shot('7_pickname'); await over('pick');
    await p.click('.nmbtn >> nth=0'); for (const d of '1234') await p.click(`.pinpad button:text-is("${d}")`); await p.waitForTimeout(900); await shot('8_choose'); await over('choose');
    console.log(tag, errs.length ? errs.join('\n') : 'no errors'); if (errs.length) bad++;
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
