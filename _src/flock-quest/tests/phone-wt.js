/* Week 16 and Test 2 on a phone: modebar, labs, guide figures. Run: PW=/opt/npm-tools/node_modules/playwright node tests/phone-wt.js <outdir> */
const {chromium} = require(process.env.PW || 'playwright');
const OUT = process.argv[2] || 'shots'; require('fs').mkdirSync(OUT, {recursive:true});
const WOOLS = ['cream','lav','mint','butter','sky','silver','sage','violet','midnight','gold','glow'], FACES = ['char','brown','tan','plum'], NM = ['Clover','Fern','Willow','Juniper','Lavender','Sage','Basil','Thistle','Poppy','Maple','Olive','Pebble'];
const seed = {m:{1:60,2:30,3:90,4:5,21:40,22:15}, tab:'learn', xp:620, best:0, bossRuns:0, hs:{}, chk:{}, subject:'math', mode:'c',
  fl:{sheep:NM.map((n, i) => ({id:'s' + i, name:n, wool:WOOLS[i % 11], face:FACES[i % 4], trait:['Brave','Sleepy','Bouncy','Curious','Hungry','Shy','Silly','Snuggly','Chatty','Thirsty'][i % 10], acc:['none','leaf','flower','bandana','shades','party','scarf','cape','wizard'][i % 9], from:i ? (i % 8) + 1 : 'start', born:0})),
    rescued:{1:1,3:1}, rescued2:{}, hay:7, fed:60, water:40, day:new Date().toISOString().slice(0,10), streak:2, lastPrac:'', xpAcc:0, bossWon:{c:1}, seq:13, sel:'s1', wearSeen:5}};
(async () => {
  const b = await chromium.launch();
  for (const [W, H, dark] of [[375, 667, false], [390, 844, true]]){
    const ctx = await b.newContext({viewport:{width:W, height:H}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme:dark ? 'dark' : 'light'});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(s => { try { if (!localStorage.getItem('flock-quest-v1')) localStorage.setItem('flock-quest-v1', JSON.stringify(s)); } catch(e){} }, seed);
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../build/_page.html')); await p.waitForTimeout(600);
    const tag = `${W}${dark ? 'd' : ''}`, vp = n => p.screenshot({path:`${OUT}/${tag}_${n}.png`});
    const over = async label => { const r = await p.evaluate(() => { const vw = document.documentElement.clientWidth, bad = []; document.querySelectorAll('#view *, header *, nav *, #sheet *').forEach(e => { const bb = e.getBoundingClientRect(); if (bb.width && (bb.right > vw + 1 || bb.left < -1)){ let par = e.parentElement, clip = false; while (par && par.id !== 'view' && par.id !== 'sheet'){ const o = getComputedStyle(par).overflowX; if (o !== 'visible'){ clip = true; break; } par = par.parentElement; } if (!clip) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(bb.left) + '-' + Math.round(bb.right)); } }); return {sw:document.documentElement.scrollWidth, vw, bad:bad.slice(0, 4)}; }); if (r.sw > r.vw || r.bad.length) errs.push(`OVERFLOW ${label}: ${r.sw}/${r.vw} ${r.bad.join(' ; ')}`); };
    const tab = async n => { await p.click(`#nav button:nth-child(${n})`); await p.waitForTimeout(250); };
    await vp('home'); await over('home');
    for (const m of ['w', 't']){
      await p.click(`#modebar button[data-m="${m}"]`); await p.waitForTimeout(250); await tab(1); await vp('learn_' + m); await over('learn ' + m);
      const n = await p.locator('.tp > button').count();
      for (let i = 0; i < n; i++){ await p.locator('.tp > button').nth(i).click(); await p.waitForTimeout(250); await over(`${m} lab ${i + 1}`); if (m === 't' && i === 4 || m === 'w' && (i === 0 || i === 3 || i === 4)) await p.locator('.tp').nth(i).screenshot({path:`${OUT}/${tag}_lab_${m}${i + 1}.png`}); await p.locator('.tp > button').nth(i).click(); await p.waitForTimeout(100); }
      await tab(2); await p.waitForTimeout(150); await vp('guide_' + m); await over('guide ' + m);
    }
    await p.click('#modebar button[data-m="c"]'); await tab(6); await p.waitForTimeout(250);
    for (const k of ['conn', 'word', 'cross', 'chain']){ await tab(6); await p.waitForTimeout(200); if (k === 'conn'){ await vp('puz_home'); await over('math puzzles home'); } await p.locator(`[data-pz="${k}"]`).click(); await p.waitForTimeout(350); await vp('puz_' + k); await over('puzzle ' + k); }
    await tab(7); await p.locator('.bk, textarea.bk-in').last().scrollIntoViewIfNeeded(); await vp('backup'); await over('progress backup');
    /* guide figures: W Q2, Q9, Q10; T Q2, Q9 */
    for (const [m, nums] of [['w', [2, 9, 10, 4]], ['t', [2, 4, 15]]]){
      await p.click(`#modebar button[data-m="${m}"]`); await p.waitForTimeout(200);
      for (const q of nums){ await tab(2); await p.locator('#view button', {hasText:'Do all'}).first().click(); await p.waitForTimeout(150); for (let k = 1; k < q; k++){ const nb = p.locator('button', {hasText:/^Skip|^Next/}); if (await nb.count()) await nb.first().click().catch(() => {}); await p.waitForTimeout(40); } await vp(`g${m}${q}`); await over(`guide ${m} #${q}`); }
    }
    console.log(tag, errs.length ? errs.join('\n') : 'no overflow / errors');
    await ctx.close();
  }
  await b.close();
})();
