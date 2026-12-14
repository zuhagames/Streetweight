// ===================== FREE MODE: no story, no contracts, no hitmen, endless ammo =====================
// Started from the main menu. Everybody can still rob shops, drive cars and fight the police.
(() => {
  const FREE = () => typeof GMODE != 'undefined' && GMODE == 'free';

  // all five guns, full magazines; no money changes and no mission is handed out
  function freeStart() {
    if (typeof resetArms == 'function') resetArms();
    for (let i = 0; i < 5; i++) {
      ARMS.own[i] = true;
      ARMS.mag[i] = MAGSZ[i];
      ARMS.res[i] = RESCAP[i];
    }
    P.hp = 100;
    P.rag = null;
    P.limp = 0;
    P.legHits = 0;
    P.arm = 0;
    if (typeof HM !== 'undefined' && HM && typeof endContract == 'function') endContract(false, 'Free mode.');
    if (typeof cbHud == 'function') cbHud();
    setTimeout(() => {
      if (FREE()) bigMsg('FREE MODE', 'No missions. No hitmen. Endless ammo.', { tone: 'info', ms: 4200 });
    }, 500);
  }
  window.freeStart = freeStart;

  // a mission or a contract can never start here
  if (typeof startMission == 'function') {
    const sm = startMission;
    startMission = function () {
      if (FREE()) return;
      return sm.apply(this, arguments);
    };
  }
  if (typeof startContract == 'function') {
    const sc = startContract;
    startContract = function () {
      if (FREE()) return;
      return sc.apply(this, arguments);
    };
  }

  // endless ammo: the magazines and the reserve are topped up every frame, so there is no reload
  function freeAmmo() {
    if (!FREE()) return;
    for (let i = 0; i < 5; i++) {
      if (!ARMS.own[i]) ARMS.own[i] = true;
      if (ARMS.mag[i] < MAGSZ[i]) ARMS.mag[i] = MAGSZ[i];
      if (ARMS.res[i] < RESCAP[i]) ARMS.res[i] = RESCAP[i];
    }
    if (CRL) {
      CRL = null;
      P.reload = 0;
    }
  }
  TICK.push(freeAmmo);
  window.FREEMODE = { start: freeStart, ammo: freeAmmo, on: FREE };
})();
