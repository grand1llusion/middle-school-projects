/* Writing Studio on a phone. Run: PW=/opt/npm-tools/node_modules/playwright node tests/phone-write.js <outdir> (build with FQ_API set to see the coach) */
const {chromium} = require(process.env.PW || 'playwright');
const OUT = process.argv[2] || 'shots'; require('fs').mkdirSync(OUT, {recursive:true});
const GOOD = `Imagine waking up to find a sheep standing in your kitchen! Every family should adopt a sheep, because sheep are gentle, funny, and surprisingly smart. First, a sheep keeps the lawn trimmed, so nobody has to push a mower. For example, my neighbor's two sheep eat grass all day, and her yard always looks perfect. Also, sheep give soft wool that can become warm hats. Sheep don't need much attention, but they love a pat on the head. That is why every family deserves the joy of a sheep.`;
const seed = {m:{}, tab:'learn', xp:40, best:0, bossRuns:0, hs:{}, chk:{}, subject:'ela', wr:{done:{}, day:'', n:0}};
const acct = {id:'tok', exp:Date.now() / 1000 + 3000, refresh:'r', client:'c', pid:'pl1', name:'LoudDog', rev:0, sig:''};
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [W, H, dark] of [[375, 667, false], [390, 844, true]]){
    const ctx = await b.newContext({viewport:{width:W, height:H}, deviceScaleFactor:2, isMobile:true, hasTouch:true, colorScheme:dark ? 'dark' : 'light'});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await ctx.addInitScript(([s, a, t]) => { try { localStorage.setItem('flock-quest-v1', JSON.stringify(s)); localStorage.setItem('flock-quest-acct-v1', JSON.stringify(a)); localStorage.setItem('flock-quest-draft-v1', JSON.stringify({pid:'o1', bump:0, text:t})); } catch(e){}
      window.fetch = async (u, o = {}) => /\/coach$/.test(u) ? {ok:true, status:200, json:async () => ({praise:'Your hook made me smile, and your reasons are clear.', tips:['Add one more detail about why sheep are smart.', 'Try a stronger word than "nice" in your last sentence.'], marks:{hook:'got', topic:'got', details:'almost', flow:'got', ending:'almost'}, care:false, left:7})} : {ok:false, status:404, json:async () => ({})}; }, [seed, acct, GOOD]);
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errs.push('console ' + m.text()); });
    await p.goto('file://' + require('path').resolve(__dirname, '../build/_page.html')); await p.waitForTimeout(700);
    const wel = p.getByRole('button', {name: /Welcome to the herd/}); if (await wel.count()){ await wel.click(); await p.waitForTimeout(200); }
    const tag = `${W}${dark ? 'd' : ''}`, ov = async n => { const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0){ errs.push(`overflow ${o}px at ${n}`); } };
    await p.screenshot({path:`${OUT}/${tag}_1_top.png`}); await ov('top');
    await p.getByRole('button', {name: /Check my paragraph/}).click(); await p.waitForTimeout(200);
    await p.locator('.wr-row').first().scrollIntoViewIfNeeded(); await p.screenshot({path:`${OUT}/${tag}_2_check.png`}); await ov('check');
    await p.getByRole('button', {name: /Ask the coach/}).click(); await p.waitForTimeout(400);
    await p.getByText('Writing coach').scrollIntoViewIfNeeded(); await p.screenshot({path:`${OUT}/${tag}_3_coach.png`}); await ov('coach');
    if (errs.length){ bad++; console.log(tag, errs.join('\n')); } else console.log(tag, 'ok');
    await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
