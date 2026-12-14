/* ---------- ACCOUNT: animal name + 4-digit PIN, with a cloud copy of progress ----------
   Same family backend as Meow Math (infra/meow-math). Offline-first: the phone saves first, the cloud catches up.
   The server keeps one private save slot per kid ("flock-quest") and never looks inside it. */
var ACCT_READY = false;            /* var: save() may call acctSoon() before this file has run */
const ACCT_KEY = 'flock-quest-acct-v1', OLD_COPY_KEY = 'flock-quest-replaced-v1';
/* The three __CLOUD_*__ values are filled in by build.sh from config.json (private, not in the repo). With no config the Cloud save card stays hidden and the app is phone-only. */
const CLOUD = { api:'__CLOUD_API__', region:'__CLOUD_REGION__', app:'flock-quest', client:'__CLOUD_CLIENT__' };
const CLOUD_ON = /^https:\/\//.test(CLOUD.api);
const lsj = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch(e){ return d; } };
const lss = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
let A = lsj(ACCT_KEY, {}); if (!A || typeof A !== 'object') A = {};
const saveA = () => lss(ACCT_KEY, A);
const signedIn = () => !!(A.refresh && A.pid);
const sigOf = () => { const o = Object.assign({}, S); delete o.tab; return JSON.stringify(o); };
let pushedSig = A.sig || '', syncTimer = null, retryTimer = null, retryOn = false, busy = false, status = 'saved', retryN = 0, acctDraw = null;
const RETRY_S = [5, 15, 60, 300];
const acctState = () => A;
const parseDoc = t => { try { const o = JSON.parse(t); return o && typeof o === 'object' && typeof o.xp === 'number' && o.m && typeof o.m === 'object' ? o : null; } catch(e){ return null; } };
const hasProgress = o => (o.xp || 0) > 0 || Object.keys(o.m || {}).length > 0;
const paintAcct = () => { try { acctDraw && acctDraw(); } catch(e){} };

/* ----- network ----- */
async function cog(target, body){
  let r;
  try { r = await fetch(`https://cognito-idp.${CLOUD.region}.amazonaws.com/`, { method:'POST', headers:{ 'Content-Type':'application/x-amz-json-1.1', 'X-Amz-Target':'AWSCognitoIdentityProviderService.' + target }, body:JSON.stringify(body) }); }
  catch(e){ throw Object.assign(new Error('offline'), { offline:true }); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.message || target), { code:d.__type || 'Error' });
  return d;
}
async function api(path, opts){
  let r;
  try { r = await fetch(CLOUD.api + path, opts); } catch(e){ throw Object.assign(new Error('offline'), { offline:true }); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error((d && d.error) || 'error'), { status:r.status, data:d });
  return d;
}
/* Only a real "no" from Cognito ends the sign-in. Being offline never signs anyone out. */
async function acctToken(){
  if (!A.refresh) return null;
  if (A.id && Date.now() / 1000 < (A.exp || 0) - 120) return A.id;
  try {
    const d = await cog('InitiateAuth', { AuthFlow:'REFRESH_TOKEN_AUTH', ClientId:A.client || CLOUD.client, AuthParameters:{ REFRESH_TOKEN:A.refresh } });
    const r = d.AuthenticationResult; A.id = r.IdToken; A.exp = Date.now() / 1000 + (r.ExpiresIn || 3600); saveA(); return A.id;
  } catch(e){
    if (!e.offline && /NotAuthorized|ResourceNotFound|InvalidParameter/.test(e.code || '')){ A.refresh = null; A.id = null; saveA(); status = 'signedout'; paintAcct(); }
    return null;
  }
}
async function authed(path, opts = {}){
  const t = await acctToken(); if (!t) throw Object.assign(new Error('not_signed_in'), { status:401 });
  return api(path, Object.assign({}, opts, { headers:Object.assign({}, opts.headers || {}, { Authorization:'Bearer ' + t }, opts.body ? { 'Content-Type':'application/json' } : {}) }));
}
const slot = () => `/v1/players/${A.pid}/apps/${CLOUD.app}`;

/* ----- keeping the cloud copy current ----- */
/* Replace this phone's progress with another copy. The copy that is replaced is kept once, so it can be brought back. */
function adopt(o){
  lss(OLD_COPY_KEY, S);
  const tab = S.tab;
  Object.keys(S).forEach(k => delete S[k]);
  Object.assign(S, { m:{}, tab, xp:0, best:0, bossRuns:0, hs:{}, chk:{}, subject:'math' }, o, { tab });
  initFlock(); dailyCheck(); save(); setMode(MODES[S.mode] ? S.mode : 'c'); applySubject(); drawRing();
}
const synced = rev => { A.rev = rev; pushedSig = sigOf(); A.sig = pushedSig; saveA(); status = 'saved'; retryN = 0; };
function acctSoon(){
  if (!ACCT_READY || !signedIn() || sigOf() === pushedSig || retryOn) return;   /* a retry is already lined up: keep its status */
  status = 'waiting'; clearTimeout(syncTimer); syncTimer = setTimeout(acctPush, 4000); paintAcct();
}
function retryLater(){ clearTimeout(retryTimer); retryOn = true; retryTimer = setTimeout(acctPush, RETRY_S[Math.min(retryN, RETRY_S.length - 1)] * 1000); retryN++; }
async function acctPush(){
  retryOn = false;
  if (!signedIn() || busy) return;
  busy = true; clearTimeout(syncTimer); clearTimeout(retryTimer);
  try {
    for (let n = 0; n < 3; n++){
      const sig = sigOf();
      try {
        const r = await authed(slot(), { method:'PUT', body:JSON.stringify({ data:sig, baseRev:A.rev || 0 }) });
        A.rev = r.rev; pushedSig = sig; A.sig = sig; saveA(); status = 'saved'; retryN = 0; return;
      } catch(e){
        if (e.status === 409 && e.data){
          /* another device saved first: the copy that is further along wins; a tie keeps this phone's */
          A.rev = e.data.rev || 0; const remote = parseDoc(e.data.data);
          if (remote && (remote.xp || 0) > (S.xp || 0)){ adopt(remote); synced(A.rev); toast('Loaded your newer progress'); return; }
          saveA(); continue;
        }
        status = e.offline ? 'offline' : e.message === 'not_signed_in' ? 'signedout' : 'error';
        if (status !== 'signedout') retryLater();
        return;
      }
    }
    status = 'error'; retryLater();
  } finally { busy = false; paintAcct(); if (signedIn() && status === 'saved' && sigOf() !== pushedSig) acctSoon(); }
}
/* Look at the cloud copy: take it when it is newer and this phone has nothing new, otherwise keep the better one. */
async function acctPull(){
  if (!signedIn() || busy) return;
  try {
    const r = await authed(slot());
    const remote = r.data == null ? null : parseDoc(r.data);
    if (!remote){ if (r.data == null) await acctPush(); return; }
    const mine = sigOf() !== pushedSig;
    if (r.rev === (A.rev || 0)){ if (mine) acctSoon(); return; }
    if (!mine || (remote.xp || 0) > (S.xp || 0)){ adopt(remote); synced(r.rev); toast('Loaded your saved progress'); }
    else { A.rev = r.rev; saveA(); await acctPush(); }
    paintAcct();
  } catch(e){ status = e.offline ? 'offline' : status; paintAcct(); }
}
/* Right after sign-in: send this phone's progress, take the account's, or ask which one. */
async function acctBind(){
  const r = await authed(slot());
  const remote = r.data == null ? null : parseDoc(r.data);
  if (!remote){ A.rev = r.rev || 0; await acctPush(); return { kind:'sent' }; }
  const mine = hasProgress(S);
  if (!mine || A.rev === r.rev && A.sig === sigOf()){ adopt(remote); synced(r.rev); return { kind:'loaded' }; }
  if (A.rev === r.rev){ await acctPush(); return { kind:'sent' }; }
  return { kind:'choose', remote, rev:r.rev };
}
async function acctEnter(path, name, pin){
  const d = await api(path, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ name, pin }) });
  const same = A.pid === d.playerId;
  A = { id:d.idToken, exp:Date.now() / 1000 + (d.expiresIn || 3600), refresh:d.refreshToken, client:d.clientId || null, pid:d.playerId, name:d.displayName, rev:same ? (A.rev || 0) : 0, sig:same ? (A.sig || '') : '' };
  pushedSig = A.sig; status = 'saved'; saveA();
  return d;
}
function acctOut(){ clearTimeout(syncTimer); clearTimeout(retryTimer); retryOn = false; A = { name:A.name, pid:A.pid, rev:A.rev, sig:A.sig }; pushedSig = A.sig || ''; saveA(); status = 'signedout'; }
function acctBoot(){
  ACCT_READY = true;
  if (!CLOUD_ON) return;
  document.addEventListener('visibilitychange', () => { if (!signedIn()) return; if (document.visibilityState === 'visible') acctPull(); else if (sigOf() !== pushedSig) acctPush(); });
  window.addEventListener('online', () => { retryN = 0; acctPull(); });
  if (signedIn()) setTimeout(acctPull, 300);
}

/* ----- the Progress-tab card ----- */
const MSG = e => e.offline ? 'No internet right now. Try again when you are online.'
  : e.status === 409 ? 'Someone just took that name. Pick another one.'
  : e.status === 429 ? `Too many tries. Wait ${Math.max(1, Math.ceil(((e.data && e.data.retryAfterSec) || 900) / 60))} minutes, then try again.`
  : e.status === 401 ? 'That name and PIN do not match.'
  : e.status === 404 || e.status === 403 ? 'Accounts are not switched on yet. Your progress is still safe on this phone.'
  : 'That did not work. Try again in a minute.';
function pinPad(onDone){
  let pin = '';
  const dots = h('div',{class:'pindots','aria-live':'polite'}), pad = h('div',{class:'pinpad'});
  const paint = () => { dots.textContent = [0,1,2,3].map(i => i < pin.length ? '●' : '○').join(' '); dots.setAttribute('aria-label', pin.length + ' of 4 digits'); };
  const key = (label, fn, extra) => h('button',Object.assign({type:'button',onclick:fn,'aria-label':label === '⌫' ? 'Delete' : label}, extra || {}), label);
  ['1','2','3','4','5','6','7','8','9'].forEach(d => pad.append(key(d, () => { if (pin.length >= 4) return; pin += d; paint(); if (pin.length === 4) { const p = pin; setTimeout(() => onDone(p), 120); } })));
  pad.append(key('⌫', () => { pin = pin.slice(0, -1); paint(); }), key('0', () => { if (pin.length >= 4) return; pin += '0'; paint(); if (pin.length === 4) { const p = pin; setTimeout(() => onDone(p), 120); } }), h('span'));
  paint();
  return { el:h('div',{class:'col'}, dots, pad), reset:() => { pin = ''; paint(); } };
}
function acctCard(){
  if (!CLOUD_ON) return h('div',{hidden:true});
  const box = h('div',{class:'card pad col acct'});
  let step = 'home', names = [], seen = [], pick = '', first = '', note = '', pending = null;
  const say = t => h('div',{class:'hint'}, t);
  const set = (s, n) => { step = s; note = n || ''; draw(); };
  const fail = (e, back) => { set(back || 'home', MSG(e)); };
  async function loadNames(more){
    set('wait', '');
    try {
      const d = await api('/v1/names/available?' + new URLSearchParams({ count:'5', exclude:seen.slice(-15).join(',') }));
      if (d.full || !(d.names || []).length){ set('home', 'All the names are taken. Ask a grown-up.'); return; }
      names = d.names; seen = seen.concat(names); set('new');
    } catch(e){ fail(e); }
  }
  async function loadClaimed(){
    set('wait', '');
    try { const d = await api('/v1/names/claimed'); names = d.names || []; if (!names.length){ set('home', 'No one has made an account yet.'); return; } set('in'); }
    catch(e){ fail(e); }
  }
  async function finish(path, name, pin, back){
    set('wait', '');
    try {
      await acctEnter(path, name, pin);
      const r = await acctBind();
      if (r.kind === 'choose'){ pending = r; set('choose'); return; }
      go(S.tab); toast(r.kind === 'loaded' ? 'Welcome back! Your progress is here' : 'Saved to your account');
    } catch(e){ fail(e, back); }
  }
  const nameBtn = (n, fn) => h('button',{class:'btn ghost nmbtn',type:'button','data-name':n,onclick:() => fn(n)}, n);
  function view(){
    if (step === 'wait') return [h('div',{class:'lbl'},'Cloud save'), say('One moment…')];
    if (step === 'new') return [h('div',{class:'lbl'},'Pick your name'), h('div',{class:'nmgrid'}, names.map(n => nameBtn(n, x => { pick = x; first = ''; set('pin'); }))),
      h('button',{class:'btn ghost',type:'button','data-act':'more',onclick:() => loadNames(true)},'Show different names'), h('button',{class:'btn ghost',type:'button',onclick:() => set('home')},'Back')];
    if (step === 'pin'){
      const pad = pinPad(p => {
        if (!first){ first = p; pad.reset(); set('pin2'); return; }
      });
      return [h('div',{class:'lbl'}, pick), say('Pick 4 numbers for your PIN. Write them down. Only a grown-up can reset it.'), pad.el, h('button',{class:'btn ghost',type:'button',onclick:() => set('new')},'Back')];
    }
    if (step === 'pin2'){
      const pad = pinPad(p => { if (p !== first){ first = ''; set('pin', 'Those did not match. Start again.'); return; } finish('/v1/auth/claim', pick, p, 'new'); });
      return [h('div',{class:'lbl'}, pick), say('Type your PIN again.'), pad.el, h('button',{class:'btn ghost',type:'button',onclick:() => { first = ''; set('pin'); }},'Back')];
    }
    if (step === 'in') return [h('div',{class:'lbl'},'Tap your name'), h('div',{class:'nmgrid'}, names.map(n => nameBtn(n, x => { pick = x; set('inpin'); }))), h('button',{class:'btn ghost',type:'button',onclick:() => set('home')},'Back')];
    if (step === 'inpin'){
      const pad = pinPad(p => finish('/v1/auth/login', pick, p, 'inpin'));
      return [h('div',{class:'lbl'}, pick), say('Type your PIN.'), pad.el, h('button',{class:'btn ghost',type:'button',onclick:() => set(A.name === pick && !A.refresh ? 'home' : 'in')},'Back')];
    }
    if (step === 'choose'){
      const r = pending, rl = Math.floor((r.remote.xp || 0) / 100) + 1;
      return [h('div',{class:'lbl'},'Which progress do you want?'),
        h('button',{class:'btn hlb',type:'button','data-act':'keep-account',onclick:() => { adopt(r.remote); synced(r.rev); pending = null; go(S.tab); toast('Loaded your account progress'); }}, `☁️ Your account · Level ${rl} · ${r.remote.xp} XP`),
        h('button',{class:'btn ghost',type:'button','data-act':'keep-phone',onclick:async () => { A.rev = r.rev; saveA(); pending = null; set('wait'); await acctPush(); go(S.tab); toast(status === 'saved' ? 'Saved to your account' : 'Will save when online'); }}, `📱 This phone · Level ${lvl()} · ${S.xp} XP`),
        say('The one you do not pick is replaced. You can bring it back once, right after.')];
    }
    /* home */
    const out = [h('div',{class:'lbl'},'Cloud save')];
    if (signedIn()){
      const st = status === 'waiting' ? '⏳ Waiting to save' : status === 'offline' ? '📴 Offline. It will save later' : status === 'error' ? '⚠️ Could not save. Trying again' : '✓ Saved to your account';
      out.push(h('div',{class:'row sp'}, h('b',{style:'font:600 20px var(--fd)'}, '☁️ ' + A.name), h('span',{class:'hint st','data-st':status}, st)), say('Sign in with this name on any phone or computer and your progress comes with you.'));
      out.push(h('button',{class:'btn ghost',type:'button','data-act':'now',onclick:async () => { await acctPush(); paintAcct(); toast(status === 'saved' ? 'Saved' : 'Will save when online'); }},'Save now'));
      if (lsj(OLD_COPY_KEY, null)) out.push(h('button',{class:'btn ghost',type:'button','data-act':'undo',onclick:() => { const o = lsj(OLD_COPY_KEY, null); if (o && parseDoc(JSON.stringify(o))){ adopt(o); acctSoon(); go(S.tab); toast('Brought back'); } }},'Bring back the progress that was replaced'));
      out.push(h('button',{class:'btn ghost',type:'button','data-act':'out',onclick:ev => { const b = ev.currentTarget; if (!b.dataset.armed){ b.dataset.armed = '1'; b.textContent = 'Tap again to sign out'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Sign out'; }, 3000); return; } acctOut(); set('home'); toast('Signed out. Progress stays on this phone'); }},'Sign out'));
    } else if (A.name){
      out.push(say(`You are signed out. Sign in as ${A.name} to keep saving to your account.`), h('button',{class:'btn hlb',type:'button','data-act':'again',onclick:() => { pick = A.name; set('inpin'); }}, 'Sign in as ' + A.name), h('button',{class:'btn ghost',type:'button','data-act':'other',onclick:loadClaimed},'Someone else'));
    } else {
      out.push(say('Make an account so your progress is saved online and follows you to any phone.'), h('button',{class:'btn hlb',type:'button','data-act':'new',onclick:() => loadNames(false)},'Make my account'), h('button',{class:'btn ghost',type:'button','data-act':'in',onclick:loadClaimed},'I have an account'));
    }
    return out;
  }
  function draw(){ box.replaceChildren(...view().concat(note ? [h('div',{class:'hint warn',role:'status'}, note)] : [])); }
  acctDraw = () => { if (step === 'home' && box.isConnected) { note = ''; draw(); } };
  draw();
  return box;
}
