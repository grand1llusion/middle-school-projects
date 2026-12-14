/* Science screens and daily puzzles at phone size. Run: PW=/opt/npm-tools/node_modules/playwright node tests/phone-sci.js <outdir> */
const {chromium} = require(process.env.PW || 'playwright');
const OUT = process.argv[2] || 'shots'; require('fs').mkdirSync(OUT, {recursive:true});
const seed = {m:{101:50,102:20,104:80}, tab:'learn', xp:340, best:0, bossRuns:0, hs:{}, chk:{}, subject:'sci', mode:'e', pz:{done:{}, streak:3, last:'', best:3}};
(async () => {
  const b = await chromium.launch();
  for (const [W,H,dark] of [[375,667,false],[390,844,true]]){
    const ctx = await b.newContext({viewport:{width:W,height:H}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme: dark ? 'dark' : 'light'});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(s => { try { if (!localStorage.getItem('flock-quest-v1')) localStorage.setItem('flock-quest-v1', JSON.stringify(s)); } catch(e){} }, seed);
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../build/_page.html')); await p.waitForTimeout(700); if (await p.locator('#sheet button', {hasText:'Welcome to the herd'}).count()) await p.locator('#sheet button', {hasText:'Welcome to the herd'}).click(); await p.waitForTimeout(200);
    const tag = `${W}${dark ? 'd' : ''}`, vp = async name => p.screenshot({path:`${OUT}/${tag}_${name}.png`}), full = async name => p.screenshot({path:`${OUT}/${tag}_${name}.png`, fullPage:true});
    const over = async label => { const r = await p.evaluate(() => { const vw = document.documentElement.clientWidth, bad = []; document.querySelectorAll('#view *, header *, nav *, #sheet *').forEach(e => { const bb = e.getBoundingClientRect(); if (bb.width && (bb.right > vw + 1 || bb.left < -1)){ let par = e.parentElement, clip = false; while (par && par.id !== 'view' && par.id !== 'sheet'){ const o = getComputedStyle(par).overflowX; if (o !== 'visible'){ clip = true; break; } par = par.parentElement; } if (!clip) bad.push(e.tagName + '.' + e.className + ' ' + Math.round(bb.left) + '-' + Math.round(bb.right)); } }); return {sw:document.documentElement.scrollWidth, vw, bad:bad.slice(0,4)}; }); if (r.sw > r.vw || r.bad.length) errs.push(`OVERFLOW ${label}: ${r.sw}/${r.vw} ${r.bad.join(' ; ')}`); };
    const tab = async n => { await p.click(`#nav button:nth-child(${n})`); await p.waitForTimeout(250); };
    await vp('home'); await over('home');
    await tab(1); await vp('learn'); await over('learn');
    for (const i of [0, 1, 2, 3, 4]){ await tab(1); await p.locator('.tp > button').nth(i).click(); await p.waitForTimeout(400); await over('lab ' + i); await p.locator('.tp').nth(i).screenshot({path:`${OUT}/${tag}_lab${i + 1}.png`}); }
    await tab(2); await vp('guide'); await over('guide');
    await tab(3); await vp('bosslist'); await over('boss list'); await p.locator('#view .bosscard').first().click(); await p.waitForTimeout(200); await vp('boss'); await over('boss');
    await tab(5); await vp('games'); await over('games');
    for (const g of ['Move or Store', 'Energy Swap']){ await tab(5); await p.locator('#view .tile', {hasText:g}).click(); await p.waitForTimeout(200); await p.locator('.btn', {hasText:'Start'}).click(); await p.waitForTimeout(300); await vp('game_' + g.split(' ')[0]); await over('game ' + g); }
    await tab(6); await vp('puzzles'); await over('puzzles home'); await full('puzzles_full');
    await p.locator('[data-pz=conn]').click(); await p.waitForTimeout(200); const tiles = p.locator('.cn-t'); for (let i = 0; i < 4; i++) await tiles.nth(i).click(); await vp('conn'); await over('connections'); await full('conn_full');
    await tab(6); await p.locator('[data-pz=word]').click(); await p.waitForTimeout(200);
    for (const k of 'ENERGY') await p.keyboard.press(k); await p.keyboard.press('Enter'); for (const k of 'JOULE') await p.keyboard.press(k); await p.keyboard.press('Enter'); await vp('word'); await over('term guess'); await full('word_full');
    await tab(6); await p.locator('[data-pz=cross]').click(); await p.waitForTimeout(200); await p.locator('.cw-c').nth(2).click(); await p.keyboard.press('A'); await vp('cross'); await over('crossword'); await full('cross_full');
    await tab(6); await p.locator('[data-pz=chain]').click(); await p.waitForTimeout(200); await p.locator('.ch-p').nth(2).click(); await vp('chain'); await over('chain'); await full('chain_full');
    await tab(7); await full('progress'); await over('progress');
    await p.click('#subj'); await p.waitForTimeout(200); await vp('subjects'); await p.locator('#sheet button', {hasText:'Adv Math'}).click(); await p.waitForTimeout(200); await tab(6); await vp('math_puzzles'); await over('math puzzles');
    console.log(tag, errs.length ? errs.join('\n') : 'no overflow / errors');
    await ctx.close();
  }
  await b.close();
})();
