/* ---------- BOOT ---------- */
MODES.c = {units:UNITS_C, skills:SKILLS_C, guide:GUIDE_C, parts:PARTS_C, lab:LAB_C, cards:CARDS_C, games:GAMES_C, short:SHORT_C, steps:STEPS_C, ready:READY_C, boss:buildBossC};
MODES.m = {units:UNITS_M, skills:SKILLS_M, guide:GUIDE_M, parts:PARTS_M, lab:LAB_M, cards:CARDS_M, games:GAMES_M, short:SHORT_M, steps:STEPS_M, ready:READY_M, boss:buildBossM};
MODES.d = {units:UNITS_D, skills:SKILLS_D, guide:GUIDE_D, parts:PARTS_D, lab:LAB_D, cards:CARDS_D, games:GAMES_D, short:SHORT_D, steps:STEPS_D, ready:READY_D, boss:buildBossD};
MODES.e = {units:UNITS_E, skills:SKILLS_E, guide:GUIDE_E, parts:PARTS_E, lab:LAB_E, cards:CARDS_E, games:GAMES_E, short:SHORT_E, steps:STEPS_E, ready:READY_E, boss:buildBossE};
MODES.w = {units:UNITS_W, skills:SKILLS_W, guide:GUIDE_W, parts:PARTS_W, lab:LAB_W, cards:CARDS_W, games:GAMES_W, short:SHORT_W, steps:STEPS_W, ready:READY_W, boss:buildBossW};
MODES.t = {units:UNITS_T, skills:SKILLS_T, guide:GUIDE_T, parts:PARTS_T, lab:LAB_T, cards:CARDS_T, games:GAMES_T, short:SHORT_T, steps:STEPS_T, ready:READY_T, boss:buildBossT};
initFlock(); dailyCheck();
buildNav(); buildModebar(); $('#subj').addEventListener('click', subjectSheet); setMode(S.mode); applySubject(); drawRing(); go(VIEWS[S.tab] ? S.tab : 'learn');
setTimeout(() => { if (imported && S.fl && S.fl.sheep.length > 1) toast('Welcome! Your Plus & Minus progress came along'); drainNames(); }, 400);
acctBoot();
