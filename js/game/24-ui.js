// ===================== UI: every screen and HUD piece of Streetweight =====================
// Plain JS, one IIFE, sets window.UI. Full-screen screens (main, loading, pause, friends, shop)
// and HUD pieces (feed, mission, big moment, subtitles, phone call, ammo, player list,
// edge threat, duel scoreboard). Restyles the existing HUD ids the game writes into.
(() => {
  'use strict';
  if (window.UI) return;
  // conditional parts of a screen may be null; the DOM would print the word
  const rawRC = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function (...k) {
    return rawRC.apply(
      this,
      k.filter(x => x != null && x !== false)
    );
  };

  const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => RMQ.matches;

  // ---------- CSS ----------
  const CSS = `
:root{--sw-ink:#0b161c;--sw-sea:#1f5f6b;--sw-ochre:#f2b84b;--sw-ochre2:#ffd27a;--sw-coral:#e5573f;--sw-bone:#f3eee2;--sw-mist:#a9bcbd;--sw-line:rgba(243,238,226,.18);--sw-hd:Bahnschrift,'Franklin Gothic Medium','Arial Narrow',Impact,sans-serif;--sw-tx:'Segoe UI',system-ui,sans-serif}
#ui-hud,#ui-screens,#ui-bg,#ui-hud *,#ui-screens *,#ui-bg *{box-sizing:border-box}
#ui-hud,#ui-screens{font-family:var(--sw-tx);color:var(--sw-bone)}
#ui-hud{position:fixed;inset:0;z-index:45;pointer-events:none;overflow:hidden;--mapw:clamp(140px,min(29vh,22vw),480px)}
#ui-hud>div{position:absolute}
body.ui-open #mp,body.ui-open #mpbar{display:none!important}
body.ui-open #ui-hud,body.ui-open #vitals,body.ui-open #money,body.ui-open #stars,body.ui-open #map,body.ui-open #acts,body.ui-open #prompt,body.ui-open #cross,body.ui-open #hitm,body.ui-open #mpbar,body.ui-open #wheel,body.ui-open #busted,body.ui-open #cardmg,body.ui-open #help{visibility:hidden!important}

/* game HUD ids, restyled */
#vitals{position:fixed!important;left:16px!important;top:14px!important;right:auto!important;bottom:auto!important;width:clamp(170px,16vw,250px);background:none!important;pointer-events:none}
#vitals .vb{background:rgba(11,22,28,.72)!important;border:1px solid rgba(243,238,226,.16);padding:3px;margin-bottom:4px}
#vitals .vb i{transition:width .12s linear}
#hpb{height:10px!important}#hpb i{background:#86a77c!important}
#stb{height:4px!important}#stb i{background:#e9d9a8!important}
#money{position:fixed!important;right:16px!important;top:10px!important;left:auto!important;font:700 40px/1 var(--sw-hd)!important;font-stretch:75%;letter-spacing:.5px!important;color:#e9f1d8!important;text-shadow:0 2px 10px rgba(0,0,0,.45)!important;transition:transform .15s}
#money.bump{transform:scale(1.06)}
#stars{position:fixed!important;right:16px!important;left:auto!important;top:56px!important;font:600 17px/1 var(--sw-tx)!important;letter-spacing:3px!important;color:var(--sw-ochre)!important;text-shadow:0 1px 6px rgba(0,0,0,.5)!important}
#map{left:16px!important;right:auto!important;top:auto!important;bottom:calc(16px + env(safe-area-inset-bottom,0px))!important;border-radius:0!important;background:rgba(11,22,28,.8)!important;border:2px solid rgba(243,238,226,.16)!important;box-shadow:0 8px 24px rgba(0,0,0,.4)}
#prompt{position:fixed!important;font:700 18px/1.2 var(--sw-hd)!important;letter-spacing:1px!important;color:var(--sw-bone)!important;text-shadow:0 2px 8px #000!important;background:rgba(11,22,28,.55);padding:6px 12px;border-left:3px solid var(--sw-ochre)}
#prompt:empty{display:none}
#cross{}
#cross i{background:var(--sw-bone)!important}
#hitm i{background:var(--sw-bone)!important}
#hitm.red i{background:var(--sw-coral)!important}
#busted{font:800 92px/1 var(--sw-hd)!important;font-stretch:75%;letter-spacing:6px;color:var(--sw-coral);text-shadow:0 4px 26px rgba(0,0,0,.6)}
#cardmg{font:600 13px var(--sw-tx);color:var(--sw-bone);background:rgba(11,22,28,.7);padding:4px 10px;border-left:3px solid var(--sw-coral)}
#cardmg:empty{display:none}
#help{font:14px/1.5 var(--sw-tx);background:rgba(11,22,28,.86)!important;color:var(--sw-bone);border-top:2px solid var(--sw-ochre)}
#mpbar{position:fixed!important;left:16px!important;right:auto!important;top:64px!important;bottom:auto!important;transform:none!important;background:rgba(11,22,28,.8)!important;border:0!important;border-top:2px solid var(--sw-ochre)!important;color:var(--sw-bone)!important;font:600 13px/1.5 var(--sw-tx)!important;padding:8px 12px!important;text-align:left!important;white-space:pre!important;max-width:320px}
body.ui-players #mpbar{visibility:hidden!important}
#mpbar button{font:600 12px var(--sw-tx);margin-top:4px;padding:5px 12px;cursor:pointer;background:rgba(243,238,226,.08);color:var(--sw-bone);border:1px solid rgba(243,238,226,.25);border-radius:0}
#mpbar button:hover,#mpbar button:focus-visible{border-color:var(--sw-ochre);outline:none}
#wheel .ws{background:rgba(11,22,28,.82);border:1px solid rgba(243,238,226,.2);color:var(--sw-bone);font:600 14px var(--sw-tx);padding:6px 10px;border-radius:0}
#wheel .ws i{font-style:normal;color:var(--sw-mist);font-size:12px}
#wheel .ws.on{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
#wheel .ws.on i{color:var(--sw-ink)}
#wheel .ws.off{opacity:.35}
#wheel .wc{background:rgba(11,22,28,.7);border:1px solid rgba(243,238,226,.2);border-radius:50%}
#bigmap{border:1px solid rgba(243,238,226,.2)!important;box-shadow:0 20px 60px rgba(0,0,0,.6)}

/* HUD pieces */
#ui-feed{left:16px;bottom:calc(var(--mapw,200px)*.7 + 34px);width:min(340px,40vw);display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.fd{display:flex;align-items:center;gap:8px;max-width:100%;padding:6px 12px 6px 8px;background:rgba(11,22,28,.84);border-left:3px solid var(--sw-mist);font:600 14px/1.25 var(--sw-tx);color:var(--sw-bone);animation:fdIn .22s ease-out both,fdOut .6s ease-in 5.4s forwards}
.fd b{font:700 16px var(--sw-hd);width:18px;text-align:center;color:var(--sw-mist);flex:none}
.fd.money{border-color:var(--sw-ochre)}.fd.money b{color:var(--sw-ochre)}
.fd.kill{border-color:var(--sw-coral)}.fd.kill b{color:var(--sw-coral)}
.fd.police{border-color:#7ea9d6}.fd.police b{color:#9cc2e6}
.fd.join{border-color:#7fc0a0}.fd.join b{color:#9ad8b5}
@keyframes fdIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:none}}
@keyframes fdOut{to{opacity:0;transform:translateX(-6px)}}

#ui-mission{right:16px;top:92px;width:min(300px,34vw);text-align:right;background:rgba(11,22,28,.72);border-right:3px solid var(--sw-ochre);padding:8px 12px}
#ui-mission .mh{font:700 20px/1.1 var(--sw-hd);font-stretch:75%;letter-spacing:.5px;text-transform:uppercase}
#ui-mission .mt{font:600 13px/1.35 var(--sw-tx);opacity:.92;margin-top:2px}
#ui-mission .mm{font:600 13px var(--sw-tx);color:var(--sw-ochre);margin-top:4px;font-variant-numeric:tabular-nums;display:flex;justify-content:flex-end;gap:12px}

#ui-talk{left:50%;bottom:9vh;transform:translate(-50%,8px);opacity:0;transition:opacity .25s,transform .25s;max-width:min(720px,88vw);background:rgba(11,22,28,.8);padding:8px 18px 9px;border-top:2px solid var(--sw-ochre);text-align:center;pointer-events:none}
#ui-talk.on{opacity:1;transform:translate(-50%,0)}
#ui-talk .tw{display:block;font:700 13px var(--sw-tx);color:var(--sw-ochre);margin-bottom:2px}
#ui-talk .tt{font:600 18px/1.35 var(--sw-tx);text-shadow:0 1px 4px #000,0 0 10px rgba(0,0,0,.8)}
#sub,#hint{background:rgba(11,22,28,.6)!important;padding:4px 14px;border-radius:4px;text-shadow:0 1px 4px #000,0 0 10px rgba(0,0,0,.9)}

#ui-br{right:16px;bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:flex-end;gap:8px}
#ui-br>*{position:relative!important;right:auto!important;bottom:auto!important;top:auto!important;left:auto!important}
#acts{pointer-events:none;display:flex!important;flex-direction:column;align-items:flex-end;gap:4px}
#acts div{display:flex;align-items:center;gap:8px;background:rgba(11,22,28,.62);padding:3px 4px 3px 10px;font:600 13px var(--sw-tx);color:#e7e3d8;text-shadow:0 1px 2px #000}
#acts b{min-width:24px;padding:1px 7px;text-align:center;font:700 12px var(--sw-hd);background:rgba(243,238,226,.9);color:var(--sw-ink);text-shadow:none;border-bottom:2px solid #8c8f8c}
#ui-call{display:none;pointer-events:auto;width:min(330px,86vw);background:rgba(11,22,28,.94);border:1px solid rgba(243,238,226,.16);border-left:3px solid #7fc0a0;padding:12px 14px 14px;animation:fdIn .3s ease-out both}
#ui-call.on{display:block}
#ui-call .ck{font:600 12px var(--sw-tx);color:#9ad8b5}
#ui-call .cw{font:700 26px/1.1 var(--sw-hd);font-stretch:75%;margin-top:2px}
#ui-call .ct{font:600 14px/1.4 var(--sw-tx);color:#d8d3c6;margin-top:4px}
#ui-call .cb{display:flex;gap:8px;margin-top:12px}
#ui-call .cb button{flex:1}
#ui-ammo{display:none;background:rgba(11,22,28,.78);padding:6px 12px;border-right:3px solid var(--sw-ochre);text-align:right;min-width:160px}
#ui-ammo.on{display:block}
#ui-ammo .an{font:600 13px var(--sw-tx);color:var(--sw-mist)}
#ui-ammo .am{font:700 44px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums}
#ui-ammo .ar{font:600 18px var(--sw-hd);color:var(--sw-mist);margin-left:6px}

#ui-players{display:none;left:16px;top:64px;background:rgba(11,22,28,.8);padding:10px 12px;border-top:2px solid var(--sw-ochre);max-height:calc(100vh - 90px);overflow:hidden}
#ui-players.on{display:block}
#ui-players .ph{font:700 16px var(--sw-hd);font-stretch:75%;letter-spacing:.6px;text-transform:uppercase;margin-bottom:6px}
#ui-players .pg{display:grid;grid-template-rows:repeat(15,auto);grid-auto-flow:column;column-gap:22px}
#ui-players .pr{display:grid;grid-template-columns:minmax(120px,190px) 56px 40px 40px;gap:10px;font:600 14px/1.6 var(--sw-tx);font-variant-numeric:tabular-nums;white-space:nowrap}
#ui-players .pr span:not(:first-child){text-align:right;color:var(--sw-mist)}
#ui-players .pr.me{color:var(--sw-ochre)}
#ui-players .pr.me span{color:var(--sw-ochre)}
#ui-players .pn{overflow:hidden;text-overflow:ellipsis}

#ui-round{display:none;left:50%;top:12px;transform:translateX(-50%);background:rgba(11,22,28,.84);border-top:2px solid var(--sw-ochre);align-items:stretch}
#ui-round.on{display:flex}
#ui-round .rs{padding:8px 18px;min-width:170px;display:flex;flex-direction:column}
#ui-round .ra{align-items:flex-end;text-align:right}
#ui-round .rb{align-items:flex-start;text-align:left}
#ui-round .rc{padding:8px 16px;text-align:center;border-left:1px solid rgba(243,238,226,.14);border-right:1px solid rgba(243,238,226,.14);display:flex;flex-direction:column;justify-content:center;min-width:150px}
#ui-round .rl{font:600 13px var(--sw-tx);color:var(--sw-mist)}
#ui-round .rn{font:700 36px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums}
#ui-round .rt{font:700 22px/1.1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums}

#ui-threat{display:none}
#ui-threat.on{display:block}
#ui-threat .ta{position:absolute;left:-11px;top:-12px;width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:22px solid currentColor;transform-origin:50% 62%}
#ui-threat .tl{position:absolute;left:-70px;top:16px;width:140px;text-align:center;font:700 13px var(--sw-tx);text-shadow:0 1px 4px #000;color:var(--sw-bone);white-space:nowrap}
#ui-threat.lv1{color:var(--sw-ochre)}
#ui-threat.lv2{color:#f08a6e}
#ui-threat.lv3{color:var(--sw-coral)}
#ui-threat.lv3 .ta{animation:thPulse .8s ease-in-out infinite alternate}
@keyframes thPulse{from{opacity:.35}to{opacity:1}}

#ui-big{left:50%;top:30%;transform:translate(-50%,-50%);text-align:center;width:min(780px,92vw);opacity:0;transition:opacity .25s}
#ui-big.on{opacity:1}
#ui-big .bt{font:800 clamp(44px,8vh,84px)/.95 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:1px;text-shadow:0 4px 26px rgba(0,0,0,.65)}
#ui-big .bs{font:600 18px var(--sw-tx);margin-top:8px;text-shadow:0 2px 8px #000}
#ui-big .br{display:inline-flex;flex-wrap:wrap;justify-content:center;margin-top:16px;background:rgba(11,22,28,.8);border-top:2px solid currentColor;padding:4px 0}
#ui-big .bw{display:flex;flex-direction:column;padding:8px 22px;min-width:120px}
#ui-big .bw span{font:600 12px var(--sw-tx);color:var(--sw-mist)}
#ui-big .bw b{font:700 24px/1.1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums}
#ui-big.pass{color:var(--sw-ochre)}
#ui-big.fail{color:var(--sw-coral)}
#ui-big.bust{color:var(--sw-coral)}
#ui-big.info{color:var(--sw-bone)}
#ui-big.on .bt{animation:bigIn .45s cubic-bezier(.2,.9,.25,1) both}
@keyframes bigIn{from{opacity:0;transform:scale(1.12)}to{opacity:1;transform:none}}

/* screens */
#ui-bg{position:fixed;inset:0;z-index:60;display:none;background:var(--sw-ink)}
#ui-bg.on{display:block}
#ui-bg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
body.sw-scenery #ui-bg{display:none!important}
#ui-bgimg{position:absolute;inset:0;background-size:cover;background-position:center;display:none}
#ui-screens{position:fixed;inset:0;z-index:70;display:none;pointer-events:auto}
#ui-screens.on{display:block}
#ui-screens .scr{position:absolute;inset:0;display:none;overflow:hidden}
#ui-screens .scr.on{display:block}
#ui-screens button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit;-webkit-tap-highlight-color:transparent}
#ui-screens button:disabled{opacity:.38;cursor:default}
#ui-screens :focus-visible{outline:2px solid var(--sw-ochre);outline-offset:2px}
#ui-screens input{font:inherit;color:inherit;background:transparent;border:0;outline:none;min-width:0}
#ui-screens .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:46px;padding:0 22px;font:700 18px/1 var(--sw-hd);font-stretch:75%;letter-spacing:1px;text-transform:uppercase;background:rgba(243,238,226,.08);border:1px solid rgba(243,238,226,.22);color:var(--sw-bone)}
#ui-screens .btn:hover:not(:disabled){background:rgba(243,238,226,.18)}
#ui-screens .btn.pri{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
#ui-screens .btn.pri:hover:not(:disabled){background:var(--sw-ochre2)}
#ui-screens .btn.bad{border-color:rgba(229,87,63,.75);color:#ffb2a4}
#ui-screens .btn.bad:hover:not(:disabled){background:rgba(229,87,63,.2)}
#ui-screens .kc{display:inline-block;min-width:22px;padding:1px 6px;border:1px solid rgba(243,238,226,.35);font:700 12px/1.5 var(--sw-hd);text-align:center;color:var(--sw-bone);background:rgba(11,22,28,.5)}
#ui-screens .hn{display:inline-flex;align-items:center;gap:6px;color:var(--sw-mist);font:600 13px var(--sw-tx);white-space:nowrap}
#ui-screens .dim{color:var(--sw-mist);font:600 13px/1.4 var(--sw-tx)}
#ui-screens .err{color:#ffb2a4}

/* main */
body.sw-scenery #ui-s-main{background:linear-gradient(90deg,rgba(11,22,28,.82) 0,rgba(11,22,28,.5) 30%,rgba(11,22,28,0) 58%)}
#ui-s-main{background:linear-gradient(90deg,rgba(11,22,28,.94) 0,rgba(11,22,28,.84) 34%,rgba(11,22,28,.2) 68%,rgba(11,22,28,0) 100%)}
#ui-s-main .m-col{position:absolute;left:clamp(24px,5vw,88px);top:0;bottom:0;width:min(440px,calc(100vw - 48px));display:flex;flex-direction:column;padding:clamp(24px,6vh,70px) 0 70px}
#ui-s-main .m-logo{margin:0 0 clamp(18px,4.5vh,44px);font:800 clamp(56px,11vh,108px)/.84 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:-.5px}
#ui-s-main .m-logo span{display:block}
#ui-s-main .m-logo .w{color:var(--sw-ochre)}
#ui-s-main .m-name{display:flex;align-items:center;gap:12px;font:600 13px var(--sw-tx);color:var(--sw-mist);margin-bottom:14px}
#ui-s-main .m-name input{flex:1;font:700 22px/1 var(--sw-hd);font-stretch:75%;letter-spacing:.5px;padding:6px 2px;border-bottom:2px solid rgba(243,238,226,.2);color:var(--sw-bone)}
#ui-s-main .m-name input:focus{border-bottom-color:var(--sw-ochre)}
#ui-s-main .m-list{display:flex;flex-direction:column;gap:6px;flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin;padding-right:2px}
#ui-s-main .it{flex:0 0 auto;white-space:nowrap}
@media (max-height:780px){#ui-s-main .it{min-height:50px;font-size:24px}#ui-s-main .m-logo{font-size:clamp(46px,9.5vh,96px);margin-bottom:clamp(12px,3vh,30px)}}
#ui-s-main .it{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:0 18px 0 22px;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);font:700 27px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:.8px;color:var(--sw-bone);transition:background .12s,color .12s;animation:rowIn .42s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0)*45ms)}
#ui-s-main .it::before{content:'';position:absolute;left:0;top:-1px;bottom:-1px;width:5px;background:transparent}
#ui-s-main .it .mt{font:600 14px var(--sw-tx);text-transform:none;letter-spacing:0;color:var(--sw-mist);font-variant-numeric:tabular-nums;white-space:nowrap}
#ui-s-main .it:hover:not(:disabled),#ui-s-main .it:focus-visible{background:rgba(243,238,226,.16);outline:none}
#ui-s-main .it:focus-visible::before,#ui-s-main .it:hover:not(:disabled)::before{background:var(--sw-ochre)}
#ui-s-main .it.pri{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
#ui-s-main .it.pri .mt{color:rgba(11,22,28,.72)}
#ui-s-main .it.pri:hover:not(:disabled),#ui-s-main .it.pri:focus-visible{background:var(--sw-ochre2);border-color:var(--sw-ochre2)}
#ui-s-main .it.pri::before{display:none}
#ui-s-main .it:focus-visible{box-shadow:inset 0 0 0 2px var(--sw-ochre)}
#ui-s-main .it.pri:focus-visible{box-shadow:inset 0 0 0 3px var(--sw-ink)}
#ui-s-main .m-status{min-height:22px;margin-top:14px;font:600 14px/1.4 var(--sw-tx);color:var(--sw-mist)}
#ui-s-main .m-status.err{color:#ffb2a4}
#ui-s-main .m-top{position:absolute;top:24px;right:clamp(24px,5vw,88px);display:flex;gap:22px;align-items:center}
#ui-s-main .m-money{font:700 44px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums;color:#e9f1d8;text-shadow:0 2px 12px rgba(0,0,0,.45)}
#ui-s-main .m-on{display:flex;align-items:center;gap:8px;font:700 13px var(--sw-tx);color:var(--sw-bone);background:rgba(11,22,28,.66);padding:6px 10px;border-radius:999px}
#ui-s-main .m-on i{width:8px;height:8px;background:#7fc0a0}
#ui-s-main .m-on.off i{background:var(--sw-coral)}
#ui-s-main .m-detail{position:absolute;right:clamp(24px,5vw,88px);bottom:84px;width:min(360px,34vw);background:rgba(11,22,28,.74);border-top:2px solid var(--sw-ochre);padding:14px 16px 16px}
#ui-s-main .m-detail .dk{font:700 22px/1.05 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
#ui-s-main .m-detail p{margin:8px 0 0;font:600 14px/1.5 var(--sw-tx);color:#d8d3c6}
#ui-s-main .m-detail .dm{margin-top:8px;font:600 13px var(--sw-tx);color:var(--sw-ochre);font-variant-numeric:tabular-nums}
#ui-s-main .m-foot{position:absolute;left:clamp(24px,5vw,88px);right:clamp(24px,5vw,88px);bottom:22px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap}
#ui-s-main .m-foot .hs{display:flex;gap:20px;flex-wrap:wrap;align-items:center}
#ui-s-main .m-ver{font:600 13px var(--sw-tx);color:var(--sw-mist);white-space:nowrap}
@keyframes rowIn{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}

/* loading */
#ui-s-loading{background:linear-gradient(180deg,rgba(11,22,28,.35),rgba(11,22,28,.7))}
#ui-s-loading .ld{position:absolute;left:clamp(24px,5vw,88px);bottom:clamp(48px,12vh,120px);width:min(640px,86vw)}
#ui-s-loading .lt{font:800 clamp(40px,7.5vh,80px)/.95 var(--sw-hd);font-stretch:75%;text-transform:uppercase;text-shadow:0 4px 24px rgba(0,0,0,.6)}
#ui-s-loading .ltip{margin-top:14px;font:600 16px/1.4 var(--sw-tx);color:var(--sw-mist);min-height:24px}
#ui-s-loading .lbar{position:relative;margin-top:24px;height:4px;background:rgba(243,238,226,.16);overflow:hidden}
#ui-s-loading .lbar i{position:absolute;left:0;top:0;bottom:0;width:var(--p,0%);background:var(--sw-ochre);transition:width .25s linear}
#ui-s-loading .lbar.ind i{width:28%;animation:ldInd 1.3s ease-in-out infinite}
@keyframes ldInd{from{left:-30%}to{left:102%}}

/* pause */
#ui-s-pause{background:linear-gradient(180deg,rgba(11,22,28,.86),rgba(11,22,28,.6) 26%,rgba(11,22,28,.62) 74%,rgba(11,22,28,.92))}
#ui-s-pause .p-tabs{position:absolute;top:clamp(16px,4vh,34px);left:50%;transform:translateX(-50%);display:flex;gap:6px;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
#ui-s-pause .tab{padding:12px 16px 10px;font:700 21px/1 var(--sw-hd);font-stretch:75%;letter-spacing:.8px;text-transform:uppercase;color:var(--sw-mist);border-bottom:3px solid transparent;white-space:nowrap}
#ui-s-pause .tab:hover{color:var(--sw-bone)}
#ui-s-pause .tab[aria-selected=true]{color:var(--sw-bone);border-bottom-color:var(--sw-ochre)}
#ui-s-pause .p-body{position:absolute;left:50%;transform:translateX(-50%);top:calc(clamp(16px,4vh,34px) + 74px);bottom:96px;width:min(1040px,calc(100vw - 40px));overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(243,238,226,.25) transparent}
#ui-s-pause .p-foot{position:absolute;left:0;right:0;bottom:22px;display:flex;justify-content:center;align-items:center;gap:22px;flex-wrap:wrap}
#ui-s-pause .p-mapw{display:flex;gap:22px;align-items:flex-start;justify-content:center;flex-wrap:wrap}
#ui-s-pause .p-map{background:rgba(11,22,28,.7);border:1px solid rgba(243,238,226,.2);display:block}
#ui-s-pause .p-leg{min-width:180px;display:flex;flex-direction:column;gap:8px;padding-top:4px}
#ui-s-pause .lg{display:flex;align-items:center;gap:10px;font:600 14px var(--sw-tx)}
#ui-s-pause .lg i{display:inline-block;width:12px;height:12px;flex:none}
#ui-s-pause .p-players{display:flex;flex-direction:column;background:rgba(11,22,28,.6);border-top:2px solid var(--sw-ochre)}
#ui-s-pause .p-row{display:grid;grid-template-columns:1fr 90px 90px 90px 80px;gap:10px;padding:9px 16px;font:600 15px var(--sw-tx);font-variant-numeric:tabular-nums;border-bottom:1px solid rgba(243,238,226,.1)}
#ui-s-pause .p-row span:not(:first-child){text-align:right;color:var(--sw-mist)}
#ui-s-pause .p-row.head{font:700 12px var(--sw-tx);color:var(--sw-mist);letter-spacing:.4px}
#ui-s-pause .p-row.me{background:rgba(242,184,75,.12)}
#ui-s-pause .p-row.me span{color:var(--sw-ochre)}
#ui-s-pause .p-stats{display:flex;flex-direction:column;gap:18px}
#ui-s-pause .p-cards{display:flex;gap:12px;flex-wrap:wrap}
#ui-s-pause .p-card{min-width:200px;padding:14px 18px;background:rgba(11,22,28,.7);border-top:2px solid var(--sw-ochre);display:flex;flex-direction:column;gap:4px}
#ui-s-pause .p-card span{font:600 13px var(--sw-tx);color:var(--sw-mist)}
#ui-s-pause .p-card b{font:700 38px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums}
#ui-s-pause .p-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1px;background:rgba(243,238,226,.1)}
#ui-s-pause .sr{display:flex;justify-content:space-between;gap:16px;padding:11px 16px;background:rgba(11,22,28,.82);font:600 15px var(--sw-tx)}
#ui-s-pause .sr span{color:var(--sw-mist)}
#ui-s-pause .sr b{font-variant-numeric:tabular-nums}
#ui-s-pause .p-set{display:flex;flex-direction:column;gap:4px;max-width:640px;margin:0 auto}
#ui-s-pause .set{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:12px 16px;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.12);font:600 16px var(--sw-tx);text-align:left;width:100%}
#ui-s-pause .set:hover,#ui-s-pause .set:focus-visible{background:rgba(243,238,226,.14);outline:none}
#ui-s-pause .set:focus-visible{box-shadow:inset 0 0 0 2px var(--sw-ochre)}
#ui-s-pause .sw{min-width:64px;padding:4px 0;text-align:center;font:700 14px var(--sw-hd);letter-spacing:.6px;text-transform:uppercase;background:rgba(243,238,226,.12);color:var(--sw-mist)}
#ui-s-pause .set.on .sw{background:var(--sw-ochre);color:var(--sw-ink)}
#ui-s-pause .p-ctrl{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:rgba(243,238,226,.1);max-width:820px;margin:0 auto}
#ui-s-pause .p-ctrl div{display:flex;justify-content:space-between;gap:16px;padding:11px 16px;background:rgba(11,22,28,.82);font:600 15px var(--sw-tx)}
#ui-s-pause .p-ctrl b{font:700 14px var(--sw-hd);letter-spacing:.6px;color:var(--sw-ochre);font-weight:700}
#ui-s-pause .p-leave{display:flex;flex-direction:column;align-items:center;gap:18px;max-width:520px;margin:40px auto 0;text-align:center}
#ui-s-pause .p-leave p{margin:0;font:600 17px/1.5 var(--sw-tx);color:#d8d3c6}
#ui-s-pause .p-hint{display:flex;gap:14px}

/* shop */
#ui-s-shop{background:rgba(11,22,28,.93)}
#ui-s-shop .sh-head{position:absolute;left:0;right:0;top:0;height:86px;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:0 clamp(18px,3vw,40px);border-bottom:1px solid rgba(243,238,226,.14)}
#ui-s-shop .sh-t{margin:0;font:800 40px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:.5px}
#ui-s-shop .sh-cash{display:flex;align-items:baseline;gap:12px;margin-left:auto;font:600 14px var(--sw-tx);color:var(--sw-mist)}
#ui-s-shop .sh-cash b{font:700 34px/1 var(--sw-hd);font-stretch:75%;color:#e9f1d8;font-variant-numeric:tabular-nums}
#ui-s-shop .sh-body{position:absolute;left:clamp(18px,3vw,40px);right:clamp(18px,3vw,40px);top:106px;bottom:24px;display:grid;grid-template-columns:230px minmax(260px,1fr) minmax(280px,340px);gap:20px}
#ui-s-shop .sh-cats,#ui-s-shop .sh-items{overflow-y:auto;display:flex;flex-direction:column;gap:4px;scrollbar-width:thin;scrollbar-color:rgba(243,238,226,.25) transparent;padding-right:4px}
#ui-s-shop .cat{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 14px;font:700 19px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase;letter-spacing:.6px;color:var(--sw-mist);border-left:4px solid transparent;background:rgba(243,238,226,.04)}
#ui-s-shop .cat i{font-style:normal;font-size:14px;color:#7f9294;font-variant-numeric:tabular-nums}
#ui-s-shop .cat:hover,#ui-s-shop .cat:focus-visible{background:rgba(243,238,226,.12);color:var(--sw-bone);outline:none}
#ui-s-shop .cat.on{background:rgba(242,184,75,.14);color:var(--sw-bone);border-left-color:var(--sw-ochre)}
#ui-s-shop .row{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:54px;padding:0 16px;background:rgba(243,238,226,.05);border:1px solid rgba(243,238,226,.1);font:600 16px var(--sw-tx);text-align:left}
#ui-s-shop .row:hover,#ui-s-shop .row:focus-visible{background:rgba(243,238,226,.13);outline:none}
#ui-s-shop .row:focus-visible{box-shadow:inset 0 0 0 2px var(--sw-ochre)}
#ui-s-shop .row.on{background:var(--sw-ochre);color:var(--sw-ink);border-color:var(--sw-ochre)}
#ui-s-shop .row.dis .rn{opacity:.6}
#ui-s-shop .rp{font:700 15px var(--sw-hd);font-stretch:75%;letter-spacing:.5px;font-variant-numeric:tabular-nums;white-space:nowrap;color:#e9f1d8}
#ui-s-shop .rp.own{color:#7fc0a0}
#ui-s-shop .row.on .rp{color:var(--sw-ink)}
#ui-s-shop .sh-det{display:flex;flex-direction:column;gap:10px;background:rgba(11,22,28,.7);border-top:2px solid var(--sw-ochre);padding:18px 20px;overflow-y:auto;align-self:start;max-height:100%}
#ui-s-shop .dk{font:600 13px var(--sw-tx);color:var(--sw-mist)}
#ui-s-shop .dn{margin:0;font:800 34px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
#ui-s-shop .dd{margin:0;font:600 15px/1.5 var(--sw-tx);color:#d8d3c6}
#ui-s-shop .bars{display:flex;flex-direction:column;gap:9px;margin-top:4px}
#ui-s-shop .bar{display:grid;grid-template-columns:90px 1fr;align-items:center;gap:10px;font:600 13px var(--sw-tx);color:var(--sw-mist)}
#ui-s-shop .segs{display:grid;grid-template-columns:repeat(10,1fr);gap:3px}
#ui-s-shop .segs i{display:block;height:9px;background:rgba(243,238,226,.14)}
#ui-s-shop .segs i.on{background:var(--sw-ochre)}
#ui-s-shop .dprice{font:700 28px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums;margin-top:6px}
#ui-s-shop .buy{display:flex;flex-direction:column;gap:8px;margin-top:4px}
#ui-s-shop .buy .btn{width:100%}

/* friends */
#ui-s-friends{background:linear-gradient(180deg,rgba(11,22,28,.7),rgba(11,22,28,.92))}
#ui-s-friends .fr-wrap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(780px,94vw);max-height:94vh;overflow-y:auto;background:rgba(11,22,28,.94);border-top:2px solid var(--sw-ochre);padding:24px 26px 26px}
#ui-s-friends .fr-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}
#ui-s-friends .fr-t{margin:0;font:800 40px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
#ui-s-friends .fr-lobby{display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:26px}
#ui-s-friends .fr-choose{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#ui-s-friends .fr-card{display:flex;flex-direction:column;gap:12px;padding:20px;background:rgba(243,238,226,.04);border:1px solid rgba(243,238,226,.12)}
#ui-s-friends .fr-card h3{margin:0;font:700 26px/1 var(--sw-hd);font-stretch:75%;text-transform:uppercase}
#ui-s-friends .pin{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:10px 0 8px}
#ui-s-friends .pin span{display:flex;align-items:center;justify-content:center;height:62px;font:800 40px/1 var(--sw-hd);font-stretch:75%;font-variant-numeric:tabular-nums;background:rgba(243,238,226,.08);border-bottom:3px solid var(--sw-ochre)}
#ui-s-friends .pinin{width:100%;height:62px;text-align:center;font:800 36px/1 var(--sw-hd);font-stretch:75%;letter-spacing:10px;background:rgba(243,238,226,.08);border-bottom:3px solid rgba(243,238,226,.3);padding-left:10px}
#ui-s-friends .pinin:focus{border-bottom-color:var(--sw-ochre)}
#ui-s-friends .fr-ul{list-style:none;margin:8px 0 14px;padding:0;display:flex;flex-direction:column;gap:4px}
#ui-s-friends .fr-ul li{display:flex;justify-content:space-between;gap:10px;padding:9px 12px;background:rgba(243,238,226,.05);font:600 15px var(--sw-tx)}
#ui-s-friends .fr-ul li.me{background:rgba(242,184,75,.14)}
#ui-s-friends .tg{font:700 12px var(--sw-tx);color:var(--sw-ochre)}
#ui-s-friends .fr-modes{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
#ui-s-friends .mode{padding:10px 14px;font:700 15px/1 var(--sw-hd);font-stretch:75%;letter-spacing:.6px;text-transform:uppercase;background:rgba(243,238,226,.07);border:1px solid rgba(243,238,226,.2)}
#ui-s-friends .mode.on{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink)}
#ui-s-friends .fr-right{display:flex;flex-direction:column;gap:6px;min-width:0}
#ui-s-friends .fr-extra{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0;padding:8px 10px;background:rgba(243,238,226,.06);border:1px solid rgba(243,238,226,.14);font:600 15px var(--sw-tx)}
#ui-s-friends .fr-note{margin-top:16px;min-height:20px;font:600 14px/1.4 var(--sw-tx);color:#ffb2a4}
#ui-s-friends .fr-foot{margin-top:18px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}

@media (max-width:820px){
#ui-s-main .m-detail{display:none}
#ui-s-main .m-col{right:24px;width:auto}
#ui-s-main .it{font-size:23px;min-height:52px}
#ui-s-main{background:linear-gradient(180deg,rgba(11,22,28,.5),rgba(11,22,28,.9) 46%)}
#ui-s-main .m-top{top:16px}
#ui-s-main .m-foot{position:static;padding:0 0 8px}
#ui-s-pause .p-body{width:calc(100vw - 24px);top:calc(clamp(16px,4vh,34px) + 74px);bottom:84px}
#ui-s-pause .p-row{grid-template-columns:1fr 60px 52px 60px 52px;font-size:13px;padding:8px 10px}
#ui-s-pause .p-tabs{justify-content:flex-start;left:0;transform:none;padding:0 10px;width:100%}
#ui-s-pause .p-body{left:12px;transform:none}
#ui-s-pause .p-ctrl{grid-template-columns:1fr}
#ui-s-shop .sh-body{grid-template-columns:1fr;grid-template-rows:auto minmax(120px,1fr) auto;top:98px;overflow-y:auto}
#ui-s-shop .sh-cats{flex-direction:row;overflow-x:auto;overflow-y:hidden}
#ui-s-shop .cat{white-space:nowrap}
#ui-s-shop .sh-items{max-height:38vh}
#ui-s-shop .sh-head{height:74px}
#ui-s-shop .sh-t{font-size:30px}
#ui-s-friends .fr-wrap{padding:18px}
#ui-s-friends .fr-lobby,#ui-s-friends .fr-choose{grid-template-columns:1fr}
}
@media (max-width:600px){
#ui-s-main .m-logo{font-size:58px}
#ui-s-pause .tab{padding:10px 10px 8px;font-size:18px}
#ui-s-shop .sh-head{flex-wrap:wrap;height:auto;padding-top:14px;padding-bottom:10px;gap:8px}
#ui-s-shop .sh-body{top:auto;position:absolute;top:110px}
#ui-s-friends .pin span{height:46px;font-size:30px}
#ui-s-friends .pinin{height:50px;font-size:28px}
#ui-s-friends .fr-wrap{top:0;transform:translateX(-50%);max-height:none;height:100%;width:100%;border-top:0}
}
@media (prefers-reduced-motion:reduce){
#ui-hud *,#ui-screens *,#ui-bg *{animation:none!important;transition:none!important}
#ui-s-loading .lbar.ind i{left:0;width:40%}
}
#ui-screens :focus{outline-offset:2px}
#ui-s-main .it:focus,#ui-s-main .it:hover{outline:none}
/* legacy menu (#mp) restyled until the game calls UI.main */
html body #mp{background:linear-gradient(90deg,rgba(11,22,28,.94),rgba(11,22,28,.78) 40%,rgba(11,22,28,.15));color:var(--sw-bone);font-family:var(--sw-tx);padding:clamp(24px,6vh,70px) 0 70px 5vw}
html body #mp .box{width:min(440px,86vw);gap:6px}
html body #mp h1{font:800 64px/.9 var(--sw-hd);font-stretch:75%;text-transform:uppercase;color:var(--sw-bone);border-bottom:2px solid var(--sw-ochre);padding:0 0 12px;margin:0 0 20px;letter-spacing:.5px}
html body #mp input,html body #mp button{font:inherit;padding:12px 16px;border:1px solid rgba(243,238,226,.16);border-left:4px solid transparent;border-radius:0;background:rgba(243,238,226,.06);color:var(--sw-bone);text-align:left}
html body #mp button{cursor:pointer}
html body #mp button:hover:not(:disabled),html body #mp button:focus-visible{background:rgba(243,238,226,.16);border-left-color:var(--sw-ochre);outline:none}
html body #mp button.main{background:var(--sw-ochre);border-color:var(--sw-ochre);color:var(--sw-ink);font-weight:700;text-align:center}
html body #mp button:disabled{opacity:.38;cursor:default}
html body #mp .sec{margin-top:14px;font-size:12px;letter-spacing:2px;color:var(--sw-mist)}
html body #mp .cash{font:700 40px/1 var(--sw-hd);color:#e9f1d8;margin:-6px 0 8px}
html body #mp .pin{font:800 42px/1 var(--sw-hd);letter-spacing:8px}
html body #mp li{padding:6px;border-bottom:1px solid rgba(243,238,226,.1)}
html body #mp .err{color:#ffb2a4}
html body #mp .dim{color:var(--sw-mist);font-size:13px}
`;
  const st = document.createElement('style');
  st.id = 'ui-css';
  st.textContent = CSS;
  document.head.appendChild(st);

  // ---------- helpers ----------
  const $ = (tag, o, ...kids) => {
    const e = document.createElement(tag);
    if (o)
      for (const k in o) {
        const v = o[k];
        if (v == null || v === false) continue;
        if (k === 'text') e.textContent = String(v);
        else if (k === 'cls') e.className = v;
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : String(v));
      }
    for (const c of kids) if (c != null) e.append(c);
    return e;
  };
  const money = n => '$' + Math.round(+n || 0).toLocaleString('en-US');
  const clock = s => {
    s = Math.max(0, Math.round(+s || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const dist = m =>
    typeof m === 'number' ? (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m) + ' m') : String(m);
  const clamp01 = v => Math.max(0, Math.min(1, +v || 0));
  const hint = (keys, txt) =>
    $('span', { cls: 'hn' }, ...keys.map(k => $('span', { cls: 'kc', text: k })), $('span', { text: txt }));
  const FOC = 'button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]';
  const focusables = root => [...root.querySelectorAll(FOC)].filter(e => e.getClientRects().length);

  const S = {
    cur: null,
    main: null,
    mainTxt: '',
    mainErr: false,
    mainEl: null,
    load: null,
    tipI: 0,
    tipT: 0,
    pause: null,
    ptab: 'map',
    mapCv: null,
    mapT: 0,
    fr: null,
    joinVal: '',
    shop: null,
    shopSel: { cat: null, item: null },
    call: null,
    callT: 0,
    talkT: 0,
    bigT: 0,
    bgUrl: '',
    sceneOn: false,
    raf: 0,
    t0: 0,
    k: {},
    xesc: {}, // screens added by later modules: what Escape does on each
    xscene: {}, // ...and which of them keep the menu scenery behind them
  };

  // ---------- mount ----------
  let wrap,
    bgEl,
    bgCv,
    bgImg,
    hudEl,
    scene = null;
  const els = {},
    secs = {};
  const TIPS = [
    'Hold Tab for the weapon wheel.',
    'Press M for the full map.',
    'Press B at a weapon shop to buy guns and optics.',
    'Police stars rise with what people see you do.',
    'Stand by a wall and press G to take cover.',
  ];

  function mount() {
    hudEl = $('div', { id: 'ui-hud' });
    els.feed = $('div', { id: 'ui-feed' });
    els.mission = $('div', { id: 'ui-mission' });
    els.mission.style.display = 'none';
    els.talk = $('div', { id: 'ui-talk' });
    els.players = $('div', { id: 'ui-players' });
    els.threat = $('div', { id: 'ui-threat' }, $('i', { cls: 'ta' }), $('div', { cls: 'tl' }));
    els.round = $('div', { id: 'ui-round' });
    els.big = $('div', { id: 'ui-big' });
    els.call = $('div', { id: 'ui-call' });
    els.ammo = $('div', { id: 'ui-ammo' });
    els.br = $('div', { id: 'ui-br' }, els.call, els.ammo);
    const acts = document.getElementById('acts');
    if (acts) els.br.append(acts);
    hudEl.append(els.feed, els.mission, els.talk, els.players, els.threat, els.round, els.big, els.br);

    bgEl = $('div', { id: 'ui-bg' });
    bgCv = $('canvas');
    bgImg = $('div', { id: 'ui-bgimg' });
    bgEl.append(bgCv, bgImg);
    wrap = $('div', { id: 'ui-screens' });
    for (const n of ['main', 'loading', 'pause', 'friends', 'shop']) {
      secs[n] = $('section', { cls: 'scr', id: 'ui-s-' + n, 'data-s': n });
      wrap.append(secs[n]);
    }
    // the screens own their pointer events: nothing reaches the game underneath
    for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'wheel'])
      wrap.addEventListener(ev, e => e.stopPropagation());
    wrap.addEventListener('contextmenu', e => e.preventDefault());
    document.body.append(bgEl, hudEl, wrap);
    bgCv.style.display = '';
  }

  // ---------- screens ----------
  function show(name) {
    if (S.cur === name) return;
    S.cur = name;
    for (const k in secs) secs[k].classList.toggle('on', k === name);
    wrap.classList.add('on');
    document.body.classList.add('ui-open');
    const sc = name === 'main' || name === 'loading' || !!S.xscene[name];
    bgEl.classList.toggle('on', sc);
    if (sc) sceneStart();
    else sceneStop();
    if (name !== 'pause') stopMap();
    if (name === 'main' || S.xscene[name]) {
      if (window.SCENERY) SCENERY.start();
    } else if (window.SCENERY) SCENERY.stop();
    if (name !== 'loading') stopTips();
  }
  function hideAll() {
    S.cur = null;
    wrap.classList.remove('on');
    for (const k in secs) secs[k].classList.remove('on');
    document.body.classList.remove('ui-open');
    bgEl.classList.remove('on');
    sceneStop();
    stopMap();
    stopTips();
    if (window.SCENERY) SCENERY.stop();
  }
  function stopMap() {
    clearInterval(S.mapT);
    S.mapT = 0;
  }
  function stopTips() {
    clearInterval(S.tipT);
    S.tipT = 0;
  }

  // keeps the focused control (by data-k) and the scroll of [data-keep] panes across a repaint
  function paint(name, build, first) {
    const sec = secs[name];
    if (!sec) return;
    const act = document.activeElement;
    const k = act && sec.contains(act) ? act.getAttribute('data-k') : null;
    const keep = {};
    sec.querySelectorAll('[data-keep]').forEach(e => (keep[e.dataset.keep] = e.scrollTop));
    sec.replaceChildren(...build());
    sec.querySelectorAll('[data-keep]').forEach(e => {
      if (keep[e.dataset.keep] != null) e.scrollTop = keep[e.dataset.keep];
    });
    if (S.cur !== name) return;
    let t = k && sec.querySelector('[data-k="' + k + '"]');
    if (!t && first) t = sec.querySelector(first);
    if (!t) t = focusables(sec)[0];
    if (t) t.focus({ preventScroll: true });
  }

  // ---------- animated coastal scene behind the main menu and loading ----------
  const CLOUDS = [
    [0.12, 0.35, 0.3, 0.7, 0.1],
    [0.24, 0.55, 0.22, 0.55, 0.55],
    [0.07, 0.2, 0.16, 0.45, 0.82],
  ];
  function buildScene() {
    const W = (bgCv.width = innerWidth),
      H = (bgCv.height = innerHeight);
    const s = Math.max(0.6, Math.min(H / 720, 1.6));
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const hz = Math.round(H * 0.6);
    let gr = g.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#3f93c4');
    gr.addColorStop(0.55, '#9fd0dc');
    gr.addColorStop(1, '#f4e7c6');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, hz + 2);
    const sx = W * 0.74,
      sy = hz - H * 0.13,
      sr = H * 0.045;
    gr = g.createRadialGradient(sx, sy, sr, sx, sy, sr * 8);
    gr.addColorStop(0, 'rgba(255,246,214,.75)');
    gr.addColorStop(1, 'rgba(255,246,214,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, hz);
    g.fillStyle = '#fff7dc';
    g.beginPath();
    g.arc(sx, sy, sr, 0, Math.PI * 2);
    g.fill();
    const ridge = (col, y0, amp, ph, fr) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 6)
        g.lineTo(x, y0 - amp * (0.55 + 0.25 * Math.sin(x * fr + ph) + 0.2 * Math.sin(x * fr * 2.3 + ph * 1.7)));
      g.lineTo(W, H);
      g.closePath();
      g.fill();
    };
    ridge('#8fb49b', hz, H * 0.12, 1.2, 0.004);
    ridge('#5d8c72', hz + H * 0.012, H * 0.06, 2.5, 0.009);
    gr = g.createLinearGradient(0, hz, 0, H);
    gr.addColorStop(0, '#63b8b8');
    gr.addColorStop(0.4, '#2b8790');
    gr.addColorStop(1, '#0c4452');
    g.fillStyle = gr;
    g.fillRect(0, hz, W, H - hz);
    // sun glitter under the sun
    for (let y = hz + 2; y < H; y += 4 + (y - hz) * 0.04) {
      const w = sr * (1.2 + ((y - hz) / H) * 4);
      g.fillStyle = 'rgba(255,240,200,.16)';
      g.fillRect(sx - w, y, w * 2, 2 * s);
    }
    // the island town on the right: quay, brick and whitewashed shops, striped awnings
    const base = hz + H * 0.035;
    g.fillStyle = '#b9ac88';
    g.fillRect(W * 0.44, base, W * 0.56, H * 0.012);
    const cols = ['#efe4cd', '#e3b872', '#b8704f', '#dc9d88', '#f1ead8', '#c98a5e'];
    const roofs = ['#9a4a33', '#7b3d2e', '#5c6f73', '#a85b3e'];
    let x = W * 0.5;
    while (x < W * 0.99) {
      const bw = (34 + rnd() * 34) * s,
        bh = (40 + rnd() * 70) * s;
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.fillRect(x, base - bh, bw, bh);
      if (rnd() < 0.6) {
        g.fillStyle = roofs[Math.floor(rnd() * roofs.length)];
        g.beginPath();
        g.moveTo(x - 3 * s, base - bh);
        g.lineTo(x + bw / 2, base - bh - bw * 0.35);
        g.lineTo(x + bw + 3 * s, base - bh);
        g.fill();
      } else {
        g.fillStyle = '#5c4a40';
        g.fillRect(x - 2 * s, base - bh - 3 * s, bw + 4 * s, 3 * s);
      }
      for (let wy = base - bh + 8 * s; wy < base - 22 * s; wy += 16 * s)
        for (let wx = x + 6 * s; wx < x + bw - 8 * s; wx += 12 * s) {
          g.fillStyle = '#2c5661';
          g.fillRect(wx, wy, 5 * s, 7 * s);
          if (rnd() < 0.2) {
            g.fillStyle = 'rgba(255,236,190,.85)';
            g.fillRect(wx + 1 * s, wy + 1 * s, 2 * s, 2 * s);
          }
        }
      if (rnd() < 0.45) {
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? '#f3eee2' : '#e5573f';
          g.fillRect(x + (k * bw) / 4, base - 20 * s, bw / 4, 9 * s);
        }
      }
      x += bw + (2 + rnd() * 3) * s;
    }
    // lighthouse on a green hill
    const lx = W * 0.93;
    g.fillStyle = '#6d8f5e';
    g.beginPath();
    g.ellipse(lx, base + H * 0.01, W * 0.09, H * 0.1, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f7f3e8';
    g.beginPath();
    g.moveTo(lx - 9 * s, base - H * 0.06);
    g.lineTo(lx - 6 * s, base - H * 0.22);
    g.lineTo(lx + 6 * s, base - H * 0.22);
    g.lineTo(lx + 9 * s, base - H * 0.06);
    g.fill();
    g.fillStyle = '#d8553f';
    g.fillRect(lx - 8 * s, base - H * 0.13, 16 * s, 5 * s);
    g.fillStyle = '#38424a';
    g.fillRect(lx - 7 * s, base - H * 0.22, 14 * s, 3 * s);
    g.fillStyle = '#ffe9a6';
    g.fillRect(lx - 4 * s, base - H * 0.245, 8 * s, 10 * s);
    stat = c;
  }
  let stat = null;
  function drawScene(t) {
    const g = bgCv.getContext('2d');
    const W = bgCv.width,
      H = bgCv.height;
    const s = Math.max(0.6, Math.min(H / 720, 1.6));
    const hz = Math.round(H * 0.6);
    if (!stat) return;
    g.drawImage(stat, 0, 0);
    g.fillStyle = 'rgba(255,255,255,1)';
    for (const [yf, sp, wf, a, x0] of CLOUDS) {
      const cx = (((x0 + t * sp * 0.01) % 1.3) - 0.15) * W,
        cy = yf * H,
        cw = wf * W;
      g.globalAlpha = a;
      g.beginPath();
      g.ellipse(cx, cy, cw * 0.5, H * 0.018, 0, 0, Math.PI * 2);
      g.ellipse(cx - cw * 0.25, cy + H * 0.008, cw * 0.28, H * 0.013, 0, 0, Math.PI * 2);
      g.ellipse(cx + cw * 0.26, cy + H * 0.006, cw * 0.3, H * 0.016, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // gulls
    g.strokeStyle = 'rgba(40,50,55,.5)';
    g.lineWidth = 1.5 * s;
    g.beginPath();
    for (let k = 0; k < 5; k++) {
      const x = (((k * 0.23 + t * 0.02 * (1 + (k % 2) * 0.5)) % 1.2) - 0.1) * W,
        y = H * (0.14 + 0.1 * ((k * 0.37) % 1)) + Math.sin(t * 0.7 + k) * 4 * s,
        f = 0.6 + 0.4 * Math.sin(t * 5 + k);
      g.moveTo(x - 7 * s, y - 2 * s * f);
      g.quadraticCurveTo(x - 3 * s, y - 4 * s, x, y);
      g.quadraticCurveTo(x + 3 * s, y - 4 * s, x + 7 * s, y - 2 * s * f);
    }
    g.stroke();
    // sea shimmer
    g.fillStyle = 'rgba(255,250,230,.28)';
    for (let k = 0; k < 34; k++) {
      const y = hz + 6 + (((k * 47) % 101) / 101) * (H - hz - 12),
        depth = (y - hz) / (H - hz);
      const x = (((k * 131) % 997) / 997) * W + Math.sin(t * 0.7 + k * 1.9) * W * 0.02 * (1 + depth);
      const len = (10 + (k % 6) * 6) * s * (0.5 + depth);
      g.fillRect(x, y, len, Math.max(1, 1.4 * s * (0.4 + depth)));
    }
    // a sailing boat rocking off the island
    const bx = W * 0.58,
      by = hz + H * 0.1 + Math.sin(t * 1.3) * 2 * s;
    g.fillStyle = '#f5efe2';
    g.beginPath();
    g.moveTo(bx - 30 * s, by);
    g.lineTo(bx + 30 * s, by);
    g.lineTo(bx + 24 * s, by + 6 * s);
    g.lineTo(bx - 24 * s, by + 6 * s);
    g.fill();
    g.beginPath();
    g.moveTo(bx - 2 * s, by - 4 * s);
    g.lineTo(bx - 2 * s, by - 40 * s);
    g.lineTo(bx + 22 * s, by - 6 * s);
    g.fill();
    g.fillStyle = '#e5573f';
    g.fillRect(bx - 2 * s, by - 40 * s, 10 * s, 4 * s);
  }
  function sceneLoop() {
    if (!S.sceneOn) return;
    drawScene((performance.now() - S.t0) / 1000);
    S.raf = requestAnimationFrame(sceneLoop);
  }
  function sceneStart() {
    if (S.sceneOn) return;
    S.sceneOn = true;
    S.t0 = performance.now();
    if (S.bgUrl) return;
    buildScene();
    if (RM()) drawScene(0);
    else sceneLoop();
  }
  function sceneStop() {
    S.sceneOn = false;
    cancelAnimationFrame(S.raf);
  }
  addEventListener('resize', () => {
    if (!bgCv) return;
    if (S.sceneOn && !S.bgUrl) {
      buildScene();
      if (RM()) drawScene(0);
    }
    if (S.cur === 'pause') drawMap();
  });

  // ---------- keyboard: spatial navigation inside the open screen ----------
  function nav(dx, dy) {
    const sec = secs[S.cur];
    if (!sec) return;
    const els_ = focusables(sec);
    if (!els_.length) return;
    const cur = document.activeElement;
    if (!sec.contains(cur) || !els_.includes(cur)) {
      els_[0].focus();
      return;
    }
    const r = cur.getBoundingClientRect(),
      cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    let best = null,
      bs = Infinity;
    for (const e of els_) {
      if (e === cur) continue;
      const q = e.getBoundingClientRect(),
        ex = q.left + q.width / 2 - cx,
        ey = q.top + q.height / 2 - cy;
      const along = ex * dx + ey * dy;
      if (along <= 2) continue;
      const across = Math.abs(ex * dy) + Math.abs(ey * dx);
      const score = along + across * 2.5;
      if (score < bs) {
        bs = score;
        best = e;
      }
    }
    if (best) best.focus();
  }
  function esc() {
    const c = S.cur;
    if (c === 'pause') resumePause();
    else if (c === 'shop') closeShop();
    else if (c === 'friends') backFriends();
    else if (S.xesc[c]) S.xesc[c]();
  }
  addEventListener(
    'keydown',
    e => {
      if (S.cur) {
        e.stopImmediatePropagation();
        const k = e.code,
          inText = e.target && e.target.tagName === 'INPUT';
        if (k === 'Escape') {
          e.preventDefault();
          esc();
          return;
        }
        if (S.cur === 'pause' && (k === 'KeyQ' || k === 'KeyE') && !inText) {
          e.preventDefault();
          cyclePause(k === 'KeyQ' ? -1 : 1);
          return;
        }
        const D = {
          ArrowUp: [0, -1],
          KeyW: [0, -1],
          ArrowDown: [0, 1],
          KeyS: [0, 1],
          ArrowLeft: [-1, 0],
          KeyA: [-1, 0],
          ArrowRight: [1, 0],
          KeyD: [1, 0],
        }[k];
        if (!D) return;
        if (
          inText &&
          (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'KeyA' || k === 'KeyD' || k === 'KeyW' || k === 'KeyS')
        )
          return;
        e.preventDefault();
        nav(D[0], D[1]);
        return;
      }
      if (S.call && (e.code === 'KeyY' || e.code === 'KeyN') && !(e.target && e.target.tagName === 'INPUT')) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const c = S.call;
        hideCall();
        const fn = e.code === 'KeyY' ? c.accept : c.decline;
        if (fn) fn();
      }
    },
    true
  );
  addEventListener(
    'keyup',
    e => {
      if (S.cur) e.stopImmediatePropagation();
    },
    true
  );

  // ---------- MAIN MENU ----------
  function buildMain(o) {
    const det = $('div', { cls: 'm-detail' });
    const showDet = it => {
      det.replaceChildren(
        $('div', { cls: 'dk', text: it.label || '' }),
        it.desc ? $('p', { text: it.desc }) : null,
        it.meta ? $('div', { cls: 'dm', text: it.meta }) : null
      );
    };
    let first = true;
    const list = $(
      'div',
      { cls: 'm-list', role: 'menu' },
      ...(o.items || []).map((it, i) => {
        const sel = !it.disabled && first;
        if (sel) first = false;
        const b = $(
          'button',
          {
            cls: 'it' + (it.primary ? ' pri' : ''),
            disabled: !!it.disabled,
            'data-k': 'i' + i + (it.id ? '-' + it.id : ''),
            'data-first': sel ? '' : null,
            style: '--i:' + i,
          },
          $('span', { text: it.label || '' }),
          it.meta ? $('span', { cls: 'mt', text: it.meta }) : null
        );
        b.addEventListener('click', () => {
          if (!it.disabled && it.run) it.run();
        });
        b.addEventListener('focus', () => showDet(it));
        b.addEventListener('pointerenter', () => {
          if (!b.disabled && document.activeElement !== b) b.focus({ preventScroll: true });
        });
        return b;
      })
    );
    const nameIn = $('input', {
      type: 'text',
      maxlength: 14,
      value: o.name || '',
      placeholder: 'Your name',
      'aria-label': 'Callsign',
      'data-k': 'name',
      autocomplete: 'off',
      spellcheck: 'false',
    });
    nameIn.addEventListener('input', () => {
      if (o.setName) o.setName(nameIn.value);
    });
    nameIn.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const f = list.querySelector('button:not([disabled])');
        if (f) f.focus();
      }
    });
    S.mainEl = $('div', { cls: 'm-status', role: 'status' });
    S.mainEl.textContent = S.mainTxt;
    S.mainEl.classList.toggle('err', S.mainErr);
    const ondl = list.querySelector('.it:not([disabled])');
    if (ondl) showDet((o.items || []).find(x => !x.disabled) || {});
    return [
      $(
        'div',
        { cls: 'm-col' },
        $(
          'h1',
          { cls: 'm-logo', 'aria-label': 'Streetweight' },
          $('span', { text: 'Street' }),
          $('span', { cls: 'w', text: 'weight' })
        ),
        $('label', { cls: 'm-name' }, $('span', { text: 'Callsign' }), nameIn),
        list,
        S.mainEl
      ),
      $(
        'div',
        { cls: 'm-top' },
        $('div', { cls: 'm-money', text: money(o.money) }),
        $(
          'div',
          { cls: 'm-on' + (o.online ? '' : ' off') },
          $('i'),
          $('span', { text: o.online ? 'Online' : 'Offline' })
        )
      ),
      det,
      $(
        'div',
        { cls: 'm-foot' },
        $('div', { cls: 'hs' }, hint(['Arrows', 'W S'], 'Move'), hint(['Enter'], 'Select')),
        $('div', { cls: 'hs' }, hint(['Esc'], 'Back'), $('span', { cls: 'm-ver', text: GAMEVER }))
      ),
    ];
  }

  // version shown in the corner of the main menu
  const GAMEVER = 'Beta 2.6';
  // ---------- LOADING ----------
  function tipText() {
    return S.load && S.load.tip != null ? S.load.tip : TIPS[S.tipI % TIPS.length];
  }
  function buildLoad() {
    const L = S.load || {},
      f = L.frac,
      ind = f == null;
    return [
      $(
        'div',
        { cls: 'ld' },
        $('div', { cls: 'lt', text: L.title || '' }),
        $('div', { cls: 'ltip', text: tipText() }),
        $(
          'div',
          { cls: 'lbar' + (ind ? ' ind' : '') },
          $('i', { style: ind ? null : '--p:' + Math.round(clamp01(f) * 100) + '%' })
        )
      ),
    ];
  }

  // ---------- PAUSE ----------
  const PT = [
    ['map', 'Map'],
    ['players', 'Players'],
    ['stats', 'Stats'],
    ['settings', 'Settings'],
    ['controls', 'Controls'],
    ['leave', 'Leave'],
  ];
  const CTRL = [
    ['Move', 'W A S D'],
    ['Run (sprint in combat)', 'Shift'],
    ['Jump', 'Space'],
    ['Crouch', 'C'],
    ['Prone', 'Z'],
    ['Take cover', 'G'],
    ['Use', 'F'],
    ['Guns', '1 – 5'],
    ['Medkit, painkillers, bandage', '6 7 8'],
    ['Aim', 'Right mouse'],
    ['Fire', 'Left mouse'],
    ['Weapons and medicine', 'Tab'],
    ['Weapon shop (Duel)', 'B'],
    ['Map', 'M'],
    ['Phone: accept or decline', 'Y / N'],
    ['Menu', 'Esc'],
  ];
  function pauseTabs(o) {
    const want = o.tabs && o.tabs.length ? o.tabs.map(n => String(n).toLowerCase()) : PT.map(p => p[0]);
    return PT.filter(([id]) => want.includes(id) && (id !== 'players' || o.online)).map(([id, label]) => ({
      id,
      label,
    }));
  }
  function cyclePause(d) {
    const tabs = pauseTabs(S.pause || {});
    if (!tabs.length) return;
    const i = tabs.findIndex(t => t.id === S.ptab);
    S.ptab = tabs[(i + d + tabs.length) % tabs.length].id;
    paintPause();
  }
  // run `f` once the pause menu is closed and the game is live again
  function later(f) {
    resumePause();
    setTimeout(f, 90);
  }
  function resumePause() {
    const f = S.pause && S.pause.onResume;
    hideAll();
    if (f) f();
  }
  function paintPause() {
    const o = S.pause || {},
      tabs = pauseTabs(o);
    if (!tabs.some(t => t.id === S.ptab)) S.ptab = tabs[0] ? tabs[0].id : 'map';
    stopMap();
    paint(
      'pause',
      () => [
        $(
          'div',
          { cls: 'p-tabs', role: 'tablist' },
          ...tabs.map(t =>
            $(
              'button',
              {
                cls: 'tab',
                role: 'tab',
                'aria-selected': String(t.id === S.ptab),
                'data-k': 't-' + t.id,
                'data-first': t.id === S.ptab ? '' : null,
                onclick: () => {
                  S.ptab = t.id;
                  paintPause();
                },
              },
              t.label
            )
          )
        ),
        $('div', { cls: 'p-body', 'data-keep': 'pb' }, tabBody(S.ptab, o)),
        $(
          'div',
          { cls: 'p-foot' },
          $('button', { cls: 'btn pri', 'data-k': 'resume', onclick: () => resumePause() }, 'Resume'),
          // phones have no J and P keys: Achievements and Photo mode open from here (after the game resumes)
          ...(document.body.classList.contains('is-mobile')
            ? [
                $(
                  'button',
                  { cls: 'btn', 'data-k': 'p-ach', onclick: () => later(() => window.ACH && ACH.open()) },
                  'Achievements'
                ),
                $(
                  'button',
                  { cls: 'btn', 'data-k': 'p-photo', onclick: () => later(() => window.PHOTO && PHOTO.enter()) },
                  'Photo mode'
                ),
              ]
            : []),
          $('div', { cls: 'p-hint' }, hint(['Q', 'E'], 'Switch tab'), hint(['Esc'], 'Resume'))
        ),
      ],
      '[data-first]'
    );
  }
  function tabBody(id, o) {
    if (id === 'map') return mapBody(o);
    if (id === 'players') return playersBody(o);
    if (id === 'stats') return statsBody(o);
    if (id === 'settings') return settingsBody(o);
    if (id === 'controls')
      return $(
        'div',
        { cls: 'p-ctrl' },
        ...CTRL.map(([a, b]) => $('div', {}, $('span', { text: a }), $('b', { text: b })))
      );
    return leaveBody(o);
  }
  function mapBody(o) {
    if (typeof window.openMap === 'function')
      return $(
        'div',
        { cls: 'p-open' },
        $(
          'button',
          {
            cls: 'btn pri',
            'data-first': '',
            onclick: () => {
              hideAll();
              try {
                window.openMap();
              } catch (e) {
                console.error(e);
              }
            },
          },
          'Open map'
        )
      );
    const cv = $('canvas', { cls: 'p-map', 'aria-label': 'Map', role: 'img' });
    S.mapCv = cv;
    requestAnimationFrame(drawMap);
    S.mapT = setInterval(drawMap, 120);
    const leg = (o.legend || []).map(l =>
      $(
        'div',
        { cls: 'lg' },
        $('i', { style: 'background:' + (l.col || '#f3eee2') }),
        $('span', { text: l.label || '' })
      )
    );
    return $('div', { cls: 'p-mapw' }, cv, leg.length ? $('div', { cls: 'p-leg' }, ...leg) : null);
  }
  function drawMap() {
    const cv = S.mapCv,
      src = S.pause && S.pause.map;
    if (!cv || !cv.isConnected || !src) return;
    if (typeof src.draw === 'function')
      try {
        src.draw();
      } catch (_) {}
    const sw = src.width || 1,
      sh = src.height || 1;
    const maxW = Math.min(innerWidth * 0.62, 1000),
      maxH = innerHeight * 0.56;
    const sc = Math.min(maxW / sw, maxH / sh);
    const w = Math.max(8, Math.round(sw * sc)),
      h = Math.max(8, Math.round(sh * sc));
    const d = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
    }
    const g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(src, 0, 0, cv.width, cv.height);
  }
  function playersBody(o) {
    const rows = (o.players || [])
      .map((p, i) => Object.assign({ _i: i }, p))
      .sort((a, b) => (b.kills | 0) - (a.kills | 0) || a._i - b._i);
    return $(
      'div',
      { cls: 'p-players' },
      $(
        'div',
        { cls: 'p-row head' },
        $('span', { text: 'Player' }),
        $('span', { text: 'Ping' }),
        $('span', { text: 'Kills' }),
        $('span', { text: 'Deaths' }),
        $('span', { text: 'K/D' })
      ),
      ...rows.map(p =>
        $(
          'div',
          { cls: 'p-row' + (p.me ? ' me' : '') },
          $('span', { text: (p.name || 'Player') + (p.me ? ' (you)' : '') }),
          $('span', { text: p.ping != null ? p.ping + ' ms' : '-' }),
          $('span', { text: String(p.kills | 0) }),
          $('span', { text: String(p.deaths | 0) }),
          $('span', { text: (p.deaths ? (p.kills | 0) / p.deaths : p.kills | 0).toFixed(2) })
        )
      )
    );
  }
  const card = (l, v) => $('div', { cls: 'p-card' }, $('span', { text: l }), $('b', { text: v }));
  function statsBody(o) {
    return $(
      'div',
      { cls: 'p-stats' },
      $('div', { cls: 'p-cards' }, card('Cash', money(o.money)), o.rank != null ? card('Rank', String(o.rank)) : null),
      o.stats && o.stats.length
        ? $(
            'div',
            { cls: 'p-grid' },
            ...o.stats.map(([l, v]) => $('div', { cls: 'sr' }, $('span', { text: l }), $('b', { text: String(v) })))
          )
        : null
    );
  }
  function settingsBody(o) {
    if (typeof o.panel === 'function') return o.panel(o); // settings.js builds the settings tabs
    return $(
      'div',
      { cls: 'p-set' },
      ...(o.settings || []).map(s =>
        $(
          'button',
          {
            cls: 'set' + (s.on ? ' on' : ''),
            'data-k': 's-' + s.key,
            onclick: () => {
              try {
                if (s.next) {
                  s.next(1);
                  paintPause();
                  return;
                }
                if (s.toggle) s.toggle();
              } catch (e) {
                console.error(e);
              }
              s.on = !s.on;
              paintPause();
            },
          },
          $('span', { text: s.label || s.key }),
          $('b', { cls: s.next ? 'sw val' : 'sw', text: s.next ? '‹ ' + s.value + ' ›' : s.on ? 'On' : 'Off' })
        )
      )
    );
  }
  function leaveBody(o) {
    return $(
      'div',
      { cls: 'p-leave' },
      $('p', {
        text: o.online ? 'Leaving ends your place in the online game.' : 'Leaving returns you to the main menu.',
      }),
      $(
        'button',
        {
          cls: 'btn bad',
          'data-k': 'leave',
          disabled: !o.onLeave,
          onclick: () => {
            if (o.onLeave) o.onLeave();
          },
        },
        o.leaveLabel || (o.online ? 'Leave the game' : 'Main menu')
      )
    );
  }

  // ---------- FRIENDS ----------
  function backFriends() {
    const f = S.fr && S.fr.onBack;
    hideAll();
    if (f) f();
  }
  function paintFriends() {
    const o = S.fr || {};
    const pin = o.pin != null && o.pin !== '' ? String(o.pin) : '';
    paint(
      'friends',
      () => {
        const head = $(
          'div',
          { cls: 'fr-head' },
          $('h2', { cls: 'fr-t', text: 'Private lobby with friends' }),
          $('button', { cls: 'btn', 'data-k': 'back', onclick: () => backFriends() }, 'Back')
        );
        let body;
        if (pin) {
          const ppl = (o.players || []).map(p =>
            $(
              'li',
              { cls: p.me ? 'me' : '' },
              $('span', { text: p.name || 'Player' }),
              $('span', { cls: 'tg', text: p.host ? 'Host' : p.me ? 'You' : '' })
            )
          );
          const modes = o.modes || [];
          const cur = o.mode != null ? o.mode : modes[0] && modes[0].id;
          const modeRow = modes.length
            ? o.isHost
              ? $(
                  'div',
                  { cls: 'fr-modes' },
                  ...modes.map(m =>
                    $(
                      'button',
                      {
                        cls: 'mode' + (m.id === cur ? ' on' : ''),
                        'aria-pressed': String(m.id === cur),
                        'data-k': 'm-' + m.id,
                        onclick: () => {
                          o.mode = m.id;
                          if (o.setMode) o.setMode(m.id);
                          paintFriends();
                        },
                      },
                      m.label
                    )
                  )
                )
              : $('div', { cls: 'dim', text: 'Mode: ' + ((modes.find(m => m.id === cur) || {}).label || '') })
            : null;
          const act = o.isHost
            ? $(
                'button',
                {
                  cls: 'btn pri',
                  'data-first': '',
                  onclick: () => {
                    if (o.onStart) o.onStart();
                  },
                },
                'Start game'
              )
            : $('div', { cls: 'dim', text: 'Waiting for the host to start.' });
          body = $(
            'div',
            { cls: 'fr-lobby' },
            $(
              'div',
              {},
              $('div', { cls: 'dim', text: 'Game PIN' }),
              $('div', { cls: 'pin' }, ...pin.split('').map(c => $('span', { text: c }))),
              $('p', { cls: 'dim', text: 'Share this PIN with your friends.' })
            ),
            $(
              'div',
              { cls: 'fr-right' },
              $('div', { cls: 'dim', text: 'Players' }),
              $('ul', { cls: 'fr-ul' }, ...ppl),
              modeRow,
              // a line under the modes with its own button (a race: your vehicle, Change)
              o.extra
                ? $(
                    'div',
                    { cls: 'fr-extra' },
                    $('span', { text: o.extra.text || '' }),
                    $(
                      'button',
                      { cls: 'btn', 'data-k': 'extra', onclick: () => o.extra.onclick() },
                      o.extra.label || ''
                    )
                  )
                : null,
              act
            )
          );
        } else {
          const joinIn = $('input', {
            cls: 'pinin',
            type: 'text',
            inputmode: 'numeric',
            maxlength: 6,
            placeholder: '000000',
            'aria-label': 'Game PIN',
            'data-k': 'pin',
            value: S.joinVal || '',
          });
          let joinBtn = null;
          joinIn.addEventListener('input', () => {
            joinIn.value = joinIn.value.replace(/\D/g, '').slice(0, 6);
            S.joinVal = joinIn.value;
            if (joinBtn) joinBtn.disabled = joinIn.value.length !== 6;
          });
          joinIn.addEventListener('keydown', e => {
            if (e.key === 'Enter' && joinBtn && !joinBtn.disabled) joinBtn.click();
          });
          joinBtn = $(
            'button',
            {
              cls: 'btn pri',
              'data-k': 'join',
              disabled: (S.joinVal || '').length !== 6,
              onclick: () => {
                if (o.onJoin) o.onJoin(joinIn.value);
              },
            },
            'Join'
          );
          body = $(
            'div',
            { cls: 'fr-choose' },
            $(
              'div',
              { cls: 'fr-card' },
              $('h3', { text: 'Host a game' }),
              $('p', { cls: 'dim', text: 'Start a game and share the PIN with friends.' }),
              $(
                'button',
                {
                  cls: 'btn pri',
                  'data-first': '',
                  'data-k': 'create',
                  onclick: () => {
                    if (o.onCreate) o.onCreate();
                  },
                },
                'Create game'
              )
            ),
            $(
              'div',
              { cls: 'fr-card' },
              $('h3', { text: 'Join with a PIN' }),
              $('p', { cls: 'dim', text: 'Enter the 6 digits your friend shows.' }),
              joinIn,
              joinBtn
            )
          );
        }
        return [$('div', { cls: 'fr-wrap' }, head, body, o.note ? $('div', { cls: 'fr-note', text: o.note }) : null)];
      },
      '[data-first]'
    );
  }

  // ---------- SHOP ----------
  function closeShop() {
    const f = S.shop && S.shop.onClose;
    hideAll();
    if (f) f();
  }
  function bars(b) {
    if (!b) return null;
    return $(
      'div',
      { cls: 'bars' },
      ...Object.keys(b).map(k => {
        const v = clamp01(b[k]),
          on = Math.round(v * 10);
        return $(
          'div',
          { cls: 'bar' },
          $('span', { text: k }),
          $('div', { cls: 'segs' }, ...Array.from({ length: 10 }, (_, i) => $('i', { cls: i < on ? 'on' : '' })))
        );
      })
    );
  }
  function buyBtn(it, cash) {
    const owned = !!it.owned,
      eq = !!it.equipped;
    const short = !owned && !eq && typeof it.price === 'number' && typeof cash === 'number' && it.price > cash;
    const label = it.act || (eq ? 'Equipped' : owned ? 'Equip' : 'Buy for ' + money(it.price)); // act: own button text
    return $(
      'div',
      { cls: 'buy' },
      $(
        'button',
        {
          cls: 'btn' + (eq ? '' : ' pri'),
          'data-k': 'buy',
          disabled: eq || !!it.disabled || short,
          onclick: () => {
            if (it.buy) it.buy();
          },
        },
        label
      ),
      short ? $('div', { cls: 'dim', text: 'Not enough cash' }) : null
    );
  }
  function paintShop() {
    const o = S.shop || {},
      cats = o.categories || [],
      sel = S.shopSel;
    if (!cats.some(c => c.name === sel.cat)) sel.cat = cats[0] ? cats[0].name : null;
    const cat = cats.find(c => c.name === sel.cat) || { name: '', items: [] };
    const items = cat.items || [];
    if (!items.some(i => i.id === sel.item)) sel.item = items[0] ? items[0].id : null;
    const it = items.find(i => i.id === sel.item);
    paint(
      'shop',
      () => [
        $(
          'div',
          { cls: 'sh-head' },
          $('h2', { cls: 'sh-t', text: o.title || 'Weapon shop' }),
          $('div', { cls: 'sh-cash' }, $('span', { text: 'Cash' }), $('b', { text: money(o.cash) })),
          $('button', { cls: 'btn', 'data-k': 'close', onclick: () => closeShop() }, 'Close')
        ),
        $(
          'div',
          { cls: 'sh-body' },
          $(
            'div',
            { cls: 'sh-cats', 'data-keep': 'cats' },
            ...cats.map(c =>
              $(
                'button',
                {
                  cls: 'cat' + (c.name === sel.cat ? ' on' : ''),
                  'aria-pressed': String(c.name === sel.cat),
                  'data-k': 'c-' + c.name,
                  onclick: () => {
                    sel.cat = c.name;
                    sel.item = null;
                    paintShop();
                  },
                },
                $('span', { text: c.name }),
                $('i', { text: String((c.items || []).length) })
              )
            )
          ),
          $(
            'div',
            { cls: 'sh-items', 'data-keep': 'items' },
            ...items.map(i => {
              const txt = i.tag || (i.equipped ? 'Equipped' : i.owned ? 'Owned' : money(i.price)); // tag: own price text
              return $(
                'button',
                {
                  cls: 'row' + (i.id === sel.item ? ' on' : '') + (i.disabled ? ' dis' : ''),
                  'data-k': 'r-' + i.id,
                  'aria-pressed': String(i.id === sel.item),
                  onclick: () => {
                    sel.item = i.id;
                    paintShop();
                  },
                },
                $('span', { cls: 'rn', text: i.name }),
                $('span', { cls: 'rp' + (i.equipped || i.owned ? ' own' : ''), text: txt })
              );
            })
          ),
          it
            ? $(
                'div',
                { cls: 'sh-det' },
                $('div', { cls: 'dk', text: cat.name }),
                $('h3', { cls: 'dn', text: it.name }),
                it.desc ? $('p', { cls: 'dd', text: it.desc }) : null,
                bars(it.bars),
                $('div', {
                  cls: 'dprice',
                  text: it.tag || (it.equipped ? 'Equipped' : it.owned ? 'Owned' : money(it.price)),
                }),
                buyBtn(it, o.cash)
              )
            : $('div', { cls: 'sh-det' }, $('p', { cls: 'dim', text: 'Nothing in this category.' }))
        ),
      ],
      '[data-first]'
    );
  }

  // ---------- HUD ----------
  const KIND = { info: 'i', money: '$', kill: 'x', police: '!', join: '+' };
  function setCache(k, v) {
    if (S.k[k] === v) return false;
    S.k[k] = v;
    return true;
  }

  const UI = {
    get open() {
      return !!S.cur;
    },
    main(o) {
      o = o || {};
      S.main = o;
      if (o.status != null) {
        S.mainTxt = String(o.status);
        S.mainErr = false;
      }
      show('main');
      paint('main', () => buildMain(o), '[data-first]');
    },
    mainStatus(t, err) {
      S.mainTxt = t == null ? '' : String(t);
      S.mainErr = !!err;
      if (S.mainEl) {
        S.mainEl.textContent = S.mainTxt;
        S.mainEl.classList.toggle('err', S.mainErr);
      }
    },
    loading(title, tip, frac) {
      if (!S.load) S.tipI = 0;
      S.load = { title: title || '', tip: tip, frac: frac };
      if (tip == null) {
        if (!S.tipT)
          S.tipT = setInterval(() => {
            S.tipI++;
            const el = secs.loading.querySelector('.ltip');
            if (el && S.cur === 'loading') el.textContent = tipText();
          }, 5200);
      } else stopTips();
      show('loading');
      paint('loading', buildLoad, '');
    },
    pause(o) {
      o = o || {};
      const was = S.cur === 'pause';
      S.pause = o;
      // the tab from the options is for the first opening only: a repaint (a settings change calls UI.pause again)
      // must not jump back to the tab the menu was opened with
      if (!was) S.ptab = o.tab ? String(o.tab).toLowerCase() : 'map';
      show('pause');
      paintPause();
    },
    friends(o) {
      o = o || {};
      S.fr = o;
      show('friends');
      paintFriends();
    },
    shop(o) {
      o = o || {};
      S.shop = o;
      show('shop');
      paintShop();
    },
    feed(text, o) {
      o = o || {};
      const kind = o.kind || 'info';
      const e = $(
        'div',
        { cls: 'fd ' + kind },
        $('b', { text: o.icon != null ? String(o.icon) : KIND[kind] || 'i' }),
        $('span', { text: String(text) })
      );
      els.feed.append(e);
      while (els.feed.children.length > 4) els.feed.firstElementChild.remove();
      setTimeout(() => e.remove(), 6000);
    },
    mission(m) {
      const f = m
        ? {
            t: m.title || '',
            x: m.text || '',
            d: m.dist != null ? dist(m.dist) : '',
            k: m.time != null ? clock(m.time) : '',
            c: m.count != null ? String(m.count) : '',
          }
        : null;
      if (!setCache('mission', f ? JSON.stringify(f) : '')) return;
      if (!f) {
        els.mission.style.display = 'none';
        els.mission.replaceChildren();
        return;
      }
      els.mission.style.display = '';
      els.mission.replaceChildren(
        $('div', { cls: 'mh', text: f.t }),
        f.x ? $('div', { cls: 'mt', text: f.x }) : null,
        f.d || f.k || f.c
          ? $(
              'div',
              { cls: 'mm' },
              f.d ? $('span', { text: f.d }) : null,
              f.k ? $('span', { text: f.k }) : null,
              f.c ? $('span', { text: f.c }) : null
            )
          : null
      );
    },
    big(title, sub, o) {
      o = o || {};
      const tone = o.tone || 'info';
      clearTimeout(S.bigT);
      els.big.className = '';
      void els.big.offsetWidth;
      els.big.replaceChildren(
        $('div', { cls: 'bt', text: title || '' }),
        sub ? $('div', { cls: 'bs', text: sub }) : null,
        o.rows && o.rows.length
          ? $(
              'div',
              { cls: 'br' },
              ...o.rows.map(([l, v]) => $('div', { cls: 'bw' }, $('span', { text: l }), $('b', { text: String(v) })))
            )
          : null
      );
      els.big.className = 'on ' + tone;
      S.bigT = setTimeout(() => {
        els.big.className = '';
      }, o.ms || 3600);
    },
    talk(who, text, ms) {
      clearTimeout(S.talkT);
      els.talk.replaceChildren($('span', { cls: 'tw', text: who || '' }), $('span', { cls: 'tt', text: text || '' }));
      els.talk.classList.add('on');
      S.talkT = setTimeout(() => els.talk.classList.remove('on'), ms || 3200);
    },
    call(o) {
      o = o || {};
      clearTimeout(S.callT);
      S.call = o;
      els.call.replaceChildren(
        $('div', { cls: 'ck', text: 'Incoming call' }),
        $('div', { cls: 'cw', text: o.who || '' }),
        o.text ? $('div', { cls: 'ct', text: o.text }) : null,
        $(
          'div',
          { cls: 'cb' },
          $(
            'button',
            {
              cls: 'btn pri',
              onclick: () => {
                const c = S.call;
                hideCall();
                if (c && c.accept) c.accept();
              },
            },
            'Accept',
            $('span', { cls: 'kc', text: 'Y' })
          ),
          $(
            'button',
            {
              cls: 'btn',
              onclick: () => {
                const c = S.call;
                hideCall();
                if (c && c.decline) c.decline();
              },
            },
            'Decline',
            $('span', { cls: 'kc', text: 'N' })
          )
        )
      );
      els.call.classList.add('on');
      S.callT = setTimeout(hideCall, o.ms || 15000);
    },
    ammo(a) {
      const f = a
        ? {
            n: a.name || '',
            i: a.icon || '',
            m: a.mag != null ? String(a.mag) : '',
            r: a.res != null ? String(a.res) : '',
          }
        : null;
      if (!setCache('ammo', f ? JSON.stringify(f) : '')) return;
      if (!f) {
        els.ammo.classList.remove('on');
        els.ammo.replaceChildren();
        return;
      }
      els.ammo.classList.add('on');
      els.ammo.replaceChildren(
        $('div', { cls: 'an', text: (f.i ? f.i + ' ' : '') + f.n }),
        $('div', {}, $('span', { cls: 'am', text: f.m }), f.r ? $('span', { cls: 'ar', text: '/ ' + f.r }) : null)
      );
    },
    players(list) {
      const f = list
        ? list
            .map(p => [p.name || '', p.ping != null ? p.ping : '', p.kills | 0, p.deaths | 0, !!p.me].join('|'))
            .join(';')
        : null;
      if (!setCache('players', f)) return;
      if (!list) {
        els.players.classList.remove('on');
        document.body.classList.remove('ui-players');
        els.players.replaceChildren();
        return;
      }
      const per = 15;
      els.players.classList.add('on');
      document.body.classList.add('ui-players');
      els.players.replaceChildren(
        $('div', { cls: 'ph', text: 'Players (' + list.length + ')' }),
        $(
          'div',
          { cls: 'pg' },
          ...list.map(p =>
            $(
              'div',
              { cls: 'pr' + (p.me ? ' me' : '') },
              $('span', { cls: 'pn', text: p.name || 'Player' + (p.me ? ' (you)' : '') }),
              $('span', { text: p.ping != null ? p.ping + ' ms' : '-' }),
              $('span', { text: String(p.kills | 0) }),
              $('span', { text: String(p.deaths | 0) })
            )
          )
        )
      );
      const pg = els.players.querySelector('.pg');
      pg.style.gridTemplateRows = 'repeat(' + Math.min(per, Math.max(1, list.length)) + ',auto)';
    },
    threat(t) {
      if (!t) {
        if (setCache('threat', '')) els.threat.classList.remove('on');
        return;
      }
      const W = innerWidth,
        H = innerHeight,
        a = +t.angle || 0;
      const dx = Math.sin(a),
        dy = -Math.cos(a),
        mx = W / 2 - 70,
        my = H / 2 - 70;
      const k = Math.min(Math.abs(dx) > 1e-6 ? mx / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-6 ? my / Math.abs(dy) : 1e9);
      const x = Math.round(W / 2 + dx * k),
        y = Math.round(H / 2 + dy * k),
        lv = Math.max(1, Math.min(3, t.level | 0 || 1));
      const key = x + '|' + y + '|' + Math.round(a * 50) / 50 + '|' + lv + '|' + (t.label || '');
      if (!setCache('threat', key)) return;
      els.threat.className = 'on lv' + lv;
      els.threat.style.left = x + 'px';
      els.threat.style.top = y + 'px';
      els.threat.querySelector('.ta').style.transform = 'rotate(' + a.toFixed(3) + 'rad)';
      els.threat.querySelector('.tl').textContent = t.label || '';
    },
    round(r) {
      const f = r
        ? [
            r.a && r.a.name,
            r.a && r.a.score,
            r.b && r.b.name,
            r.b && r.b.score,
            r.round,
            r.time != null ? clock(r.time) : '',
            r.phase || '',
          ].join('|')
        : null;
      if (!setCache('round', f)) return;
      if (!r) {
        els.round.classList.remove('on');
        els.round.replaceChildren();
        return;
      }
      const a = r.a || {},
        b = r.b || {};
      els.round.classList.add('on');
      els.round.replaceChildren(
        $(
          'div',
          { cls: 'rs ra' },
          $('div', { cls: 'rl', text: a.name || 'Team A' }),
          $('div', { cls: 'rn', text: String(a.score != null ? a.score : 0) })
        ),
        $(
          'div',
          { cls: 'rc' },
          $('div', { cls: 'rl', text: r.round != null ? 'Round ' + r.round : 'Round' }),
          $('div', { cls: 'rt', text: r.time != null ? clock(r.time) : '' }),
          r.phase ? $('div', { cls: 'rl', text: r.phase }) : null
        ),
        $(
          'div',
          { cls: 'rs rb' },
          $('div', { cls: 'rl', text: b.name || 'Team B' }),
          $('div', { cls: 'rn', text: String(b.score != null ? b.score : 0) })
        )
      );
    },
    close() {
      hideAll();
    },
    // a screen of a later module (the race modes page, the vehicle picker): build() returns its children,
    // o.esc runs on Escape, o.scene keeps the menu scenery behind it, o.first is the selector to focus first
    custom(name, build, o) {
      o = o || {};
      if (!secs[name]) {
        secs[name] = $('section', { cls: 'scr', id: 'ui-s-' + name, 'data-s': name });
        wrap.append(secs[name]);
      }
      S.xesc[name] = o.esc || null;
      S.xscene[name] = !!o.scene;
      show(name);
      paint(name, build, o.first);
    },
    // repaint the custom screen that is open (keeps the focus by data-k)
    repaint(name, build) {
      if (S.cur === name) paint(name, build);
    },
    get screen() {
      return S.cur;
    },
    setBackground(url) {
      S.bgUrl = url ? String(url) : '';
      if (S.bgUrl) {
        bgImg.style.backgroundImage = 'url("' + S.bgUrl + '")';
        bgImg.style.display = 'block';
        bgCv.style.display = 'none';
      } else {
        bgImg.style.display = 'none';
        bgCv.style.display = '';
      }
    },
  };

  function hideCall() {
    clearTimeout(S.callT);
    S.call = null;
    els.call.classList.remove('on');
    els.call.replaceChildren();
  }

  window.UI = UI;

  // mount once the page body exists
  if (document.body) mount();
  else addEventListener('DOMContentLoaded', mount, { once: true });
})();
