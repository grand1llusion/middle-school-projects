#!/bin/bash
# Builds the lab from its parts.
#   build/index.html  artifact-format page (publish this as the Claude artifact and pass it to _tools/publish_lab.py)
#   build/_test.html  same page plus test hooks (window.__T, __last, __q) for tests/click-through.js
#   build/_page.html  full HTML document for local phone-size screenshots
set -e
cd "$(dirname "$0")"; mkdir -p build
PARTS="s-core.js s-data.js s-mdata.js s-ddata.js s-edata.js s-gen.js s-mgen.js s-dgen.js s-egen.js s-engine.js s-learn.js s-mlearn.js s-dlearn.js s-elearn.js s-games.js s-mgames.js s-dgames.js s-egames.js s-wk.js s-t2.js s-wlearn.js s-tlearn.js s-puzzles.js s-mpuz.js s-acct.js s-write.js s-views.js s-sheep.js s-boss.js s-flock.js s-boot.js"
EXPORTS="WR:{wrCheck,wrSplit,wrPick,WR_PROMPTS,wrState,wrReward},ACC:{acctState,acctPush,acctPull,acctSoon,acctBind,acctEnter,sigOf,adopt,hasProgress,CLOUD,OLD_COPY_KEY,ACCT_KEY},PZ:{MZ_CONN,MZ_WORD,MZ_XW,MZ_CLUES,MZ_CHAIN,MZ_FORMS,PZ_KINDS,PZ_PACKS,PZ_XW,XW_CLUE,PZ_WORD,PZ_CONN,PZ_CHAIN,CHAIN_FORMS,buildXW,pzPick,dayNum,FORMS,CONV,KP_K,KP_P,FACTS,TFS,SCENES,GAMES_E,FIX:typeof FIX!=='undefined'?FIX:null},BOSSES,SUBJECTS,openMission,sheepFor,__dc:()=>dailyCheck(),dailyCheck,GENS,MODES,setMode,runSet,S,SK,partMax,grade,isRight,parseNum,answerText,N,VIEWS,go,mast,lvl,qv,Q,cur:()=>({GUIDE,PARTS,SHORT,STEPS,buildBoss,SKILLS,UNITS,GAMES,CARDS,LAB,READY,MODE})"
# Cloud settings: FQ_API/FQ_REGION/FQ_CLIENT env vars, else config.json (gitignored), else none (card hidden).
eval "$(python3 - <<'PY'
import json, os, shlex
c = {}
try: c = json.load(open('config.json'))
except Exception: pass
g = lambda e, k, d='': os.environ.get(e) or c.get(k) or d
for n, v in (('API', g('FQ_API','apiUrl')), ('REGION', g('FQ_REGION','region','us-west-2')), ('CLIENT', g('FQ_CLIENT','clientId'))):
    print('CL_%s=%s' % (n, shlex.quote(v)))
PY
)"
{ cat s-head.html; echo "<script>"; echo "(()=>{'use strict';"; for f in $PARTS; do cat "$f"; echo; done; echo "})();"; echo "</script>"; } | sed -e "s|__CLOUD_API__|$CL_API|" -e "s|__CLOUD_REGION__|$CL_REGION|" -e "s|__CLOUD_CLIENT__|$CL_CLIENT|" > build/index.html
EXPORTS="$EXPORTS" python3 - <<'PY'
import os, re
s = open('build/index.html').read()
open('build/_check.js', 'w').write(re.search(r'<script>(.*)</script>', s, re.S).group(1))
t = s.replace('function runSet(box, items, o){', 'function runSet(box, items, o){ window.__last = items;', 1).replace('const q = G.gen(); st.n++;', 'const q = G.gen(); window.__q = q; st.n++;', 1)
i = t.rindex('})();')
open('build/_test.html', 'w').write(t[:i] + 'window.__T={' + os.environ['EXPORTS'] + '};\n' + t[i:])
open('build/_page.html', 'w').write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>' + s + '</body></html>')
PY
node --check build/_check.js && rm build/_check.js && echo "syntax ok · $(wc -c < build/index.html) bytes"
