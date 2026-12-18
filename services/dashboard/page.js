'use strict';
/** 🖥 The dashboard page (one file: HTML + CSS + JS). Data comes from /admin/api/*. */

function app(storeName) {
  const name = String(storeName || 'DIGITRUST').replace(/[<>&"]/g, '');
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#1a1a1a">
<link rel="manifest" href="/admin/manifest.webmanifest"><link rel="apple-touch-icon" href="/admin/icon/admin-180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<title>${name} · Admin</title>
<style>
:root{--bg:#f1f1f1;--card:#fff;--ink:#303030;--ink2:#616161;--muted:#8a8a8a;--line:#e3e3e3;--top:#1a1a1a;--nav:#ebebeb;--navh:#fafafa;
--green:#29845a;--greenbg:#cdfee1;--red:#c70a24;--redbg:#fee9e8;--amber:#8a6116;--amberbg:#fff1c2;--blue:#005bd3;--bluebg:#e3f1ff;--grey:#e3e3e3;--accent:#303030}
*{box-sizing:border-box}html,body{margin:0;height:100%}body{background:var(--bg);color:var(--ink);font:13px/1.45 -apple-system,BlinkMacSystemFont,"San Francisco","Segoe UI",Roboto,"Helvetica Neue",sans-serif}
a{color:var(--blue);text-decoration:none}
.top{height:56px;background:var(--top);color:#fff;display:flex;align-items:center;gap:14px;padding:0 16px;position:sticky;top:0;z-index:20}
.logo{font-weight:650;font-size:15px;display:flex;align-items:center;gap:8px}.logo i{width:28px;height:28px;border-radius:8px;background:#5bd47b;display:inline-flex;align-items:center;justify-content:center;font-style:normal;color:#0b3d1f;font-weight:800}
.search{flex:1;max-width:560px;margin:0 auto}.search input{width:100%;height:34px;border-radius:10px;border:1px solid #3a3a3a;background:#303030;color:#fff;padding:0 12px 0 34px;font-size:13px;outline:none}
.search{position:relative}.search:before{content:"⌕";position:absolute;left:12px;top:6px;color:#aaa;font-size:16px}
.me{font-size:12px;color:#ccc;display:flex;gap:10px;align-items:center}.me button{background:#303030;color:#fff;border:0;border-radius:8px;padding:6px 10px;cursor:pointer}
.burger{display:none;background:none;border:0;color:#fff;font-size:20px;cursor:pointer}
.wrap{display:flex;min-height:calc(100% - 56px)}
nav{width:240px;background:var(--nav);padding:12px 8px;position:sticky;top:56px;height:calc(100vh - 56px);overflow:auto;flex-shrink:0}
nav a{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:8px;color:var(--ink);font-weight:550;margin:1px 0}
nav a:hover{background:var(--navh)}nav a.on{background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.05)}nav a b{margin-left:auto;background:#303030;color:#fff;border-radius:10px;padding:0 7px;font-size:11px;font-weight:600}
nav .sep{height:1px;background:#d4d4d4;margin:10px 8px}
main{flex:1;padding:20px 24px 60px;max-width:1240px;margin:0 auto;width:100%}
h1{font-size:20px;font-weight:700;margin:4px 0 16px;display:flex;align-items:center;gap:12px}h1 small{font-size:13px;color:var(--ink2);font-weight:500}
.card{background:var(--card);border-radius:12px;box-shadow:0 1px 0 rgba(26,26,26,.07),0 0 0 1px rgba(26,26,26,.04);padding:16px;margin-bottom:16px}
.card h2{font-size:13px;font-weight:650;margin:0 0 12px;display:flex;align-items:center;justify-content:space-between}
.grid{display:grid;gap:16px}.g6{grid-template-columns:repeat(6,1fr)}.g3{grid-template-columns:2fr 1fr}.g2{grid-template-columns:1fr 1fr}
.kpi{padding:14px 16px}.kpi .l{color:var(--ink2);font-size:12px;font-weight:550;border-bottom:1px dotted #b5b5b5;display:inline-block}.kpi .v{font-size:22px;font-weight:700;margin:6px 0 2px}
.delta{font-size:12px;font-weight:600}.up{color:var(--green)}.dn{color:var(--red)}.flat{color:var(--muted)}
.tabs{display:inline-flex;background:#e3e3e3;border-radius:10px;padding:2px;gap:2px}.tabs button{border:0;background:none;padding:5px 12px;border-radius:8px;font-weight:600;color:var(--ink2);cursor:pointer;font-size:12px}
.tabs button.on{background:#fff;color:var(--ink);box-shadow:0 1px 1px rgba(0,0,0,.08)}
.chips{display:flex;flex-wrap:wrap;gap:6px}.chip{border:1px solid var(--line);background:#fafafa;border-radius:16px;padding:5px 10px;font-size:12px;cursor:pointer;color:var(--ink)}.chip:hover{background:#fff;border-color:#b5b5b5}
.msg{padding:9px 0;border-bottom:1px solid #ebebeb}.msg:last-child{border:0}.msg mark{background:#fff1c2;padding:0 1px}.answer{font-size:14px;line-height:1.6}.cite{font-size:11px;font-weight:700;vertical-align:super}
.chk{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink2);margin-right:10px}.filters input[type=checkbox],.chk input{height:auto;min-width:0;width:auto;margin:0}#scCr{margin-top:12px}.btn{border:1px solid #c9c9c9;background:#fff;border-radius:8px;padding:7px 12px;font-weight:600;cursor:pointer;font-size:12px}.btn:disabled{opacity:.5;cursor:default}.btn.pri{background:#303030;color:#fff;border-color:#303030}
.filters select{height:32px;border:1px solid #c9c9c9;border-radius:8px;padding:0 8px;font-size:13px;background:#fff}#scQ{border:1px solid #c9c9c9;border-radius:10px;padding:0 12px}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:12px;color:var(--ink2);font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line);background:#f7f7f7;white-space:nowrap}
td{padding:9px 10px;border-bottom:1px solid #ebebeb;vertical-align:middle}tr.click{cursor:pointer}tr.click:hover td{background:#f7f7f7}
.tbl{overflow-x:auto;margin:0 -16px -16px;border-radius:0 0 12px 12px}.tbl table{min-width:640px}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.badge{display:inline-flex;align-items:center;gap:4px;border-radius:8px;padding:1px 8px;font-size:12px;font-weight:550;white-space:nowrap;background:var(--grey);color:var(--ink)}
.b-green{background:var(--greenbg);color:#0c5132}.b-red{background:var(--redbg);color:#8e0b21}.b-amber{background:var(--amberbg);color:#4f4700}.b-blue{background:var(--bluebg);color:#003a5a}
.badge:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.7}
.filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.filters input{height:32px;border:1px solid #c9c9c9;border-radius:8px;padding:0 10px;min-width:220px;font-size:13px}
.pill{border:1px solid #c9c9c9;background:#fff;border-radius:8px;padding:5px 10px;font-weight:550;cursor:pointer;font-size:12px}.pill.on{background:#303030;color:#fff;border-color:#303030}
.todo div{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #ebebeb}.todo div:last-child{border:0}.todo .dot{width:8px;height:8px;border-radius:50%}
.muted{color:var(--muted)}.small{font-size:12px}.pager{display:flex;gap:8px;justify-content:flex-end;padding:12px 16px 0}.pager button{border:1px solid #c9c9c9;background:#fff;border-radius:8px;padding:5px 12px;cursor:pointer}
.bar{height:8px;background:#ebebeb;border-radius:4px;overflow:hidden}.bar i{display:block;height:100%;background:#303030}
.list div{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid #f0f0f0}.list div:last-child{border:0}
.drawer{position:fixed;top:0;right:-560px;width:540px;max-width:100%;height:100%;background:#fff;box-shadow:-8px 0 30px rgba(0,0,0,.15);z-index:40;transition:right .2s;overflow:auto}
.drawer.on{right:0}.drawer header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid var(--line);position:sticky;top:0;background:#fff}
.drawer header button{border:0;background:#f1f1f1;border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:16px}.drawer .in{padding:16px 20px}
.kv{display:grid;grid-template-columns:140px 1fr;gap:6px 12px;margin-bottom:14px}.kv dt{color:var(--ink2)}.kv dd{margin:0;font-weight:550}
.shade{position:fixed;inset:0;background:rgba(0,0,0,.25);z-index:30;display:none}.shade.on{display:block}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(120px);background:#1f2c34;color:#fff;padding:11px 18px;border-radius:12px;font-size:13px;z-index:80;transition:transform .22s;max-width:90vw;box-shadow:0 6px 24px rgba(0,0,0,.2)}.toast.on{transform:translateX(-50%) translateY(0)}.toast.bad{background:#8e0b21}
.av{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-weight:700;flex:none;letter-spacing:.5px}
.ic{border:0;background:transparent;width:38px;height:38px;border-radius:50%;cursor:pointer;font-size:18px;display:inline-flex;align-items:center;justify-content:center;color:#54656f;flex:none}.ic:hover{background:rgba(0,0,0,.06)}
.ib{display:grid;grid-template-columns:380px 1fr;height:calc(100vh - 104px);min-height:480px;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.ib.info{grid-template-columns:360px 1fr 320px}.ibi{display:none;border-left:1px solid #e9edef;overflow:auto;background:#fff}.ib.info .ibi{display:block}
.ibl{display:flex;flex-direction:column;min-height:0;border-right:1px solid #e9edef}.ibl-h{padding:10px 12px 6px;background:#fff}.ibl-t{display:flex;align-items:center;gap:4px;margin-bottom:8px}.ibl-t b{font-size:20px;flex:1}
.seg{display:flex;background:#f0f2f5;border-radius:10px;padding:3px;gap:2px}.seg button{flex:1;border:0;background:transparent;border-radius:8px;padding:7px 4px;font-size:12px;font-weight:600;color:#54656f;cursor:pointer;white-space:nowrap}.seg button.on{background:#fff;color:#111b21;box-shadow:0 1px 2px rgba(0,0,0,.1)}.seg b{background:#25d366;color:#fff;border-radius:9px;padding:0 6px;font-size:10px;margin-left:2px}
.srch input{width:100%;height:36px;border:0;background:#f0f2f5;border-radius:10px;padding:0 14px;font-size:14px;margin-top:8px;outline:none}.srch.big input{height:42px;background:#fff;border:1px solid var(--line);margin:0 0 12px}
.flt{display:flex;gap:6px;margin-top:8px}.flt button{border:0;background:#f0f2f5;border-radius:16px;padding:5px 12px;font-size:12px;color:#54656f;cursor:pointer}.flt button.on{background:#d9fdd3;color:#008069;font-weight:600}
.ibl-b{flex:1;overflow:auto}.ci{display:flex;gap:12px;align-items:center;padding:10px 14px;cursor:pointer;position:relative}.ci:hover{background:#f5f6f6}.ci.on{background:#f0f2f5}
.cb{flex:1;min-width:0;border-bottom:1px solid #f0f2f5;padding-bottom:10px;margin-bottom:-10px}.ci1{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.ci1 b{font-weight:500;font-size:15px;color:#111b21;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tm{font-size:11px;color:#667781;flex:none}.ci.un .tm{color:#1fa855;font-weight:600}.ci2{display:flex;justify-content:space-between;gap:8px;color:#667781;font-size:13px;margin-top:2px;align-items:center}
.ci2 span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ci2 em{font-style:normal;background:#25d366;color:#fff;border-radius:11px;min-width:20px;height:20px;padding:0 6px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none}.ci2 em.w{background:#f59e0b}.ci.un b{font-weight:700}
.tk{font-style:normal;color:#53bdeb;font-size:11px;letter-spacing:-3px;margin-right:3px}
.ibt{display:flex;flex-direction:column;min-height:0;min-width:0;background:#efeae2}
.ib-empty{margin:auto;text-align:center;color:#667781;display:flex;flex-direction:column;gap:8px;max-width:320px;padding:20px}.ib-empty b{color:#41525d;font-size:20px;font-weight:400}
.ibh{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#f0f2f5;border-bottom:1px solid #e9edef;min-height:58px}.hn{flex:1;min-width:0;display:flex;flex-direction:column;cursor:pointer}.hn b{font-weight:500;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hn span{font-size:12px;color:#667781}
.back{display:none}
.ibm{flex:1;overflow:auto;padding:12px 6%;display:flex;flex-direction:column;gap:3px;background-color:#efeae2;background-image:radial-gradient(rgba(0,0,0,.035) 1px,transparent 1px);background-size:18px 18px}
.day{align-self:center;margin:10px 0 6px;max-width:100%}.day span{font-size:12px;color:#54656f;background:#fff;border-radius:8px;padding:5px 12px;box-shadow:0 1px .5px rgba(0,0,0,.13)}
.bub{max-width:min(65%,560px);padding:6px 8px 8px;border-radius:8px;font-size:14.2px;line-height:1.38;position:relative;word-wrap:break-word;box-shadow:0 1px .5px rgba(0,0,0,.13);color:#111b21}
.bub.them{background:#fff;align-self:flex-start;border-top-left-radius:0}.bub.mine{background:#d9fdd3;align-self:flex-end;border-top-right-radius:0}
.bub .tx{display:inline;white-space:normal}.bub .mt{float:right;margin:6px 0 -4px 10px;font-size:11px;color:#667781;white-space:nowrap}.bub .fr{font-size:12.5px;font-weight:600;color:#1fa855;margin-bottom:2px}
.picw{position:relative;display:inline-block;max-width:100%}.picw .pic{cursor:zoom-in}
.picbar{position:absolute;top:6px;right:6px;display:none;gap:3px;background:rgba(0,0,0,.55);border-radius:8px;padding:2px}
.picw:hover .picbar{display:flex}.picbar button,.picbar a{border:0;background:none;color:#fff;font-size:14px;cursor:pointer;padding:3px 6px;text-decoration:none;line-height:1}
.imgov{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:1000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px}
.imgov img{max-width:96vw;max-height:82vh;border-radius:8px;object-fit:contain}
.imgb{display:flex;gap:10px}.imgb button,.imgb a{border:0;background:#fff;color:#111;border-radius:20px;padding:8px 16px;font:inherit;font-size:14px;cursor:pointer;text-decoration:none}
@media(max-width:760px){.picbar{display:flex}}
.bub .pic{display:block;max-width:100%;max-height:340px;border-radius:6px;margin-bottom:4px}.bub.ph{padding:4px}.bub.ph .mt{position:absolute;right:10px;bottom:8px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.bub .aud{width:250px;max-width:100%;height:40px;display:block;margin-bottom:4px}.bub .vid{display:block;max-width:100%;max-height:340px;border-radius:6px;margin-bottom:4px;background:#000}.bub .stk{width:140px;height:140px;object-fit:contain;display:block}.bub.st{background:transparent!important;box-shadow:none}
.bub .doc{display:flex;gap:8px;align-items:center;background:rgba(0,0,0,.05);border-radius:6px;padding:8px 10px;margin-bottom:4px;color:#111b21;text-decoration:none}.bub a{color:#027eb5}
.ibc{display:flex;gap:4px;padding:8px 10px;background:#f0f2f5;align-items:flex-end}.ibc textarea{flex:1;resize:none;border:0;border-radius:10px;padding:10px 14px;font:inherit;font-size:15px;max-height:140px;outline:none;background:#fff;line-height:1.35}
.att{cursor:pointer}.send{width:44px;height:44px;border-radius:50%;border:0;background:#00a884;color:#fff;font-size:18px;cursor:pointer;flex:none}.send:hover{background:#008f72}.send:disabled{opacity:.6}
.fix{margin:8px 10px 0;padding:10px 12px;background:#fff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.1)}.fh{display:flex;align-items:center;gap:6px;font-size:12px;color:#008069;font-weight:600}.fh .x{margin-left:auto;border:0;background:transparent;cursor:pointer;font-size:14px;color:#667781}
.fx{font-size:14px;margin:8px 0;padding:9px 12px;background:#d9fdd3;border-radius:10px;cursor:pointer;white-space:pre-wrap}.fx:hover{filter:brightness(.97)}.fx.alt{background:#f0f2f5}
.qr:not(:empty){margin:8px 10px 0;background:#fff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.1);max-height:240px;overflow:auto}.qi{padding:9px 14px;cursor:pointer;display:flex;gap:10px;border-bottom:1px solid #f0f2f5;font-size:13px}.qi:hover{background:#f5f6f6}.qi b{color:#008069;flex:none}.qi span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#54656f}
.warn{margin:8px 10px 0;padding:8px 12px;background:#fff6d6;border-radius:10px;font-size:12px}
.ibi-h{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:#f0f2f5;min-height:58px}.pi-h{display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 14px 14px;text-align:center}.pi-h b{font-size:17px;font-weight:500}
.pi-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:0 14px}.pi-k div{background:#f6f7f8;border-radius:10px;padding:8px;text-align:center}.pi-k span{display:block;font-size:11px;color:#667781}.pi-k b{font-size:14px}
.pi-a{display:flex;gap:6px;padding:12px 14px;flex-wrap:wrap}.ibi h4,#db h4{margin:12px 14px 6px;font-size:12px;color:#008069;text-transform:uppercase;letter-spacing:.4px}#db h4{margin:14px 0 6px}
.pi-r{display:flex;justify-content:space-between;gap:8px;padding:8px 14px;cursor:pointer;font-size:13px;align-items:center;border-bottom:1px solid #f5f5f5}.pi-r:hover{background:#f5f6f6}.pi-r>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#db .pi-r{padding:8px 0}
.hero{display:flex;gap:12px;align-items:center;margin-bottom:12px}.hero b{font-size:15px;word-break:break-all}
.act{border-top:1px solid var(--line);padding-top:12px;margin-top:14px}.act h3{margin:0 0 8px;font-size:14px}.row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center}
.act input:not([type=checkbox]):not([type=radio]),.act textarea,.act select,#bcT,.card textarea,.card input[id^=st]{min-height:38px;border:1px solid #d1d5db;border-radius:10px;padding:0 12px;font:inherit;font-size:14px;background:#fff}.act textarea,#bcT,.card textarea{padding:9px 12px;width:100%}
.act label,.card label{font-size:13px;color:var(--ink2);display:inline-flex;gap:6px;align-items:center}
.btn{border:1px solid #d1d5db;background:#fff;border-radius:10px;padding:8px 14px;font-weight:600;cursor:pointer;font-size:13px;color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;gap:4px}.btn:hover{background:#f6f6f7}.btn:disabled{opacity:.5;cursor:default}
.btn.pri{background:#00a884;color:#fff;border-color:#00a884}.btn.pri:hover{background:#008f72}.btn.big{padding:12px 18px;font-size:14px;width:100%;justify-content:center}.btn.danger{color:#b42318;border-color:#f3b4ae}
h1 .btn{margin-left:auto;font-size:13px}h1{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rep{white-space:pre-wrap;background:#f6f7f8;border-radius:10px;padding:10px 12px;font-size:12.5px;margin-top:10px;line-height:1.5}
.dep{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #f0f0f0;flex-wrap:wrap}.dep:last-child{border:0}
.ph-pick{display:flex;align-items:center;justify-content:center;height:150px;border:2px dashed #d1d5db;border-radius:14px;margin-bottom:10px;cursor:pointer;background-size:cover;background-position:center;color:#667781;text-align:center}.ph-pick.has span{display:none}.ph-pick.has{border-style:solid}
.qe textarea{min-height:38px}.qe input{min-height:38px;border:1px solid #d1d5db;border-radius:10px;padding:0 12px;font:inherit;font-size:14px}
.tabbar{display:none}
.emo{width:1.15em;height:1.15em;vertical-align:-.2em;margin:0 .12em;object-fit:contain}
.pth{position:relative;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;background:#f1f2f4;border:1px solid #e3e5e8;overflow:hidden;flex:none;color:#8a8f98;font-weight:700}
.pth img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.pth i{font-style:normal}
.ph{display:flex;align-items:center;gap:10px;margin:0 0 14px;flex-wrap:wrap}.ph h1{margin:0;flex:1}
.card.flush{padding:0;overflow:hidden}.card.flush .tbl{border-radius:0;border:0;margin:0}
.tabs2{display:flex;gap:2px;padding:8px 10px 0;border-bottom:1px solid #ebebeb;overflow-x:auto}.tabs2 button{border:0;background:transparent;padding:8px 12px 10px;font-weight:600;font-size:13px;color:#616161;cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap}
.tabs2 button.on{color:#1a1a1a;border-bottom-color:#1a1a1a}.tabs2 button:hover{color:#1a1a1a}.tabs2.solo{background:#fff;border:1px solid var(--line);border-radius:12px;margin-bottom:14px;padding:4px 10px 0}
.bar2{display:flex;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid #ebebeb}.bar2 input{flex:1;height:34px;border:1px solid #d1d5db;border-radius:9px;padding:0 12px;font-size:13px}
table.pt td{vertical-align:middle;padding-top:10px;padding-bottom:10px}table.pt td:first-child,table.pt th:first-child{padding-left:14px;padding-right:4px}table.pt{min-width:100%}.pn{font-weight:600;line-height:1.35}
table.pt td.cost{padding-top:6px;padding-bottom:6px}table.pt input.costc{width:76px;height:30px;border:1px solid #d1d5db;border-radius:7px;padding:0 8px;font-size:13px;text-align:right;font-variant-numeric:tabular-nums}table.pt input.costc:focus{border-color:#10a37f;outline:none;box-shadow:0 0 0 2px rgba(16,163,127,.15)}table.pt input.costc:disabled{opacity:.5}.pfbar{justify-content:space-between}.up{color:#0a7d33}.dn{color:#c0392b}
.srt{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#6b7280}.srt select{height:28px;border:1px solid #d1d5db;border-radius:7px;padding:0 6px;font-size:12px;background:#fff}
.pill{display:inline-flex;align-items:center;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:600;white-space:nowrap}.p-green{background:#cdfee1;color:#0c5132}.p-amber{background:#ffeb78;color:#4f4700}.p-grey{background:#e3e3e3;color:#4a4a4a}.p-red{background:#fedad9;color:#8e1f0b}.p-blue{background:#e0f0ff;color:#00527c}
.inv-out{color:#8e1f0b;font-weight:600}.inv-low{color:#8a6100;font-weight:600}
.sr{display:flex;gap:12px;align-items:center;padding:11px 14px;border-bottom:1px solid #f0f0f0;cursor:pointer}.sr:hover{background:#fafafa}.sr:last-child{border:0}.card .sr{padding:11px 0}
.sr-m{flex:1;min-width:0;display:flex;flex-direction:column}.sr-m b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sr-m span{font-size:12px;color:#667781;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sr-r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;font-size:12px;color:#54656f}
.plist{display:none}.pli{display:flex;gap:12px;align-items:center;padding:12px 14px;border-bottom:1px solid #f0f0f0;cursor:pointer}.pli-m{flex:1;min-width:0}.pli-s{display:flex;gap:8px;align-items:center;font-size:12px;margin-top:4px;flex-wrap:wrap}.pli>b{font-size:14px}
.kpi.click{cursor:pointer}.kpi.click:hover{box-shadow:0 2px 10px rgba(0,0,0,.08)}
@media(max-width:760px){.card.flush .tbl:has(table.pt){display:none}.dep>.row{width:100%;justify-content:flex-end}.plist{display:block}.sr{flex-wrap:wrap}.sr-r{width:100%;justify-content:flex-start;padding-left:50px}table.pt th:nth-child(n+6),table.pt td:nth-child(n+6){display:none}}
#lockS{position:fixed;inset:0;z-index:999;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(circle at 50% 30%,#1f3b33,#0b1512);color:#fff;padding:env(safe-area-inset-top) 20px env(safe-area-inset-bottom);text-align:center}
#lockS.on{display:flex}input.sec{-webkit-text-security:disc;text-security:disc;min-height:38px;border:1px solid #d1d5db;border-radius:10px;padding:0 12px;font:inherit;font-size:14px}#lockS img{width:84px;height:84px;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.4)}#lockS h2{margin:16px 0 4px;font-size:21px}#lockS p{margin:0 0 22px;color:rgba(255,255,255,.6);font-size:14px}
.lockbox{position:relative;width:min(320px,100%)}#lockI{position:absolute;inset:0;width:100%;height:56px;opacity:0;font-size:16px;border:0}
#lockD{height:56px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:28px;letter-spacing:6px;pointer-events:none}
#lockD em{font-style:normal;color:rgba(255,255,255,.25)}.lockbox:focus-within #lockD{border-color:#25d366}
#lockB{width:min(320px,100%);height:52px;margin-top:12px;border:0;border-radius:16px;background:#25d366;color:#053d22;font-size:17px;font-weight:700;cursor:pointer}
#lockK{margin-top:14px;background:transparent;border:1px solid rgba(255,255,255,.25);color:rgba(255,255,255,.75);border-radius:10px;padding:6px 14px;font-size:13px;cursor:pointer}
#lockE{min-height:20px;margin-top:10px;color:#ff8a80;font-size:13px}body.locked{overflow:hidden}body.locked .tabbar{display:none}
.g3c{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}.card.sup{cursor:pointer}.card.sup:hover{box-shadow:0 2px 10px rgba(0,0,0,.08)}
.sup-h{display:flex;gap:12px;align-items:center}.sup-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px}.sup-k div{background:#f6f7f8;border-radius:10px;padding:8px;text-align:center}.sup-k span{display:block;font-size:11px;color:#667781}.sup-k b{font-size:13px}
.sw{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;user-select:none}.sw input{display:none}.sw i{width:38px;height:22px;border-radius:12px;background:#d1d5db;position:relative;transition:.2s;flex:none}
.sw i:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 2px rgba(0,0,0,.2)}.sw input:checked+i{background:#00a884}.sw input:checked+i:after{left:19px}
.pick{display:grid;gap:8px}.pk{display:flex!important;gap:10px;align-items:center;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px;cursor:pointer}.pk:has(input:checked){border-color:#00a884;background:#f0fdf8}.pk span{display:flex;flex-direction:column}.pk small{color:#667781}
.mp{border-bottom:1px solid #f0f0f0;padding:12px 0}.mp:last-child{border:0}.mp-h{display:flex;gap:12px;align-items:center}.mp-p{display:flex;flex-direction:column;align-items:flex-end;font-size:12px;color:#667781}.mp-p b{color:var(--ink);font-size:14px}
.mp input,.fg input,.fg select,.card select,#spB input,#spB textarea{min-height:36px;border:1px solid #d1d5db;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;background:#fff}#spB textarea{padding:8px 10px;width:100%}
.mp label,.fg label{font-size:12px;color:var(--ink2);display:inline-flex;gap:6px;align-items:center}
.fg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;margin-top:10px}.fg label{flex-direction:column;align-items:stretch;gap:4px}
.lk{max-height:46vh;overflow:auto;margin:8px 0;border:1px solid #f0f0f0;border-radius:10px}
h1 .ic{width:32px;height:32px;font-size:18px}
.ib>*{min-width:0}.seg button{min-width:0;overflow:hidden;text-overflow:ellipsis}.ph-pick{display:flex!important;width:100%}
.bub .pic{min-width:160px;min-height:120px;object-fit:cover;background:#d1d7db}
@media(max-width:760px){.ib{grid-template-columns:minmax(0,1fr)!important}.seg button{font-size:11.5px;padding:7px 2px}}
/* ═══ V167.86 — phone: nothing wider than the screen, tables become cards, top bar simplified ═══ */
.topbtn{display:none}
@media(max-width:760px){
 html,body{max-width:100%;overflow-x:hidden}main{min-width:0;overflow-wrap:anywhere;word-break:break-word}
 .top{gap:8px}.top .search,.top .me{display:none}.topbtn{display:inline-flex;margin-left:auto;border:0;background:rgba(255,255,255,.1);color:#fff;border-radius:10px;width:38px;height:38px;align-items:center;justify-content:center;font-size:17px}
 .burger{display:none!important}h1{font-size:20px}h1 small{display:block;width:100%;margin:2px 0 0}
 .grid{gap:10px}.g6{grid-template-columns:repeat(2,minmax(0,1fr))!important}.g2,.g3,.g3c{grid-template-columns:minmax(0,1fr)!important}
 .card{padding:14px;border-radius:14px}.kpi .v{font-size:20px}
 .tabs,.filters .tabs{display:flex;overflow-x:auto;max-width:100%;scrollbar-width:none}.tabs::-webkit-scrollbar{display:none}.tabs button{flex:none}
 .filters{flex-wrap:wrap}.filters input,.filters select{min-width:0!important;flex:1 1 160px}
 .row>input,.row>select,.row>textarea,.row>label{flex:1 1 140px;min-width:0}.row>label>input,.row>label>select{flex:1;min-width:0;width:100%!important}
 .fg{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .kv{grid-template-columns:110px minmax(0,1fr)}
 .tbl{margin:0!important;overflow:visible!important;border-radius:0}
 .tbl table{min-width:0!important;width:100%;border-collapse:collapse}.tbl thead{display:none}
 .tbl tbody tr{display:block;padding:10px 2px;border-bottom:1px solid #eee}.tbl tbody tr:last-child{border:0}
 .tbl td{display:flex;justify-content:space-between;align-items:center;gap:12px;border:0!important;padding:3px 0!important;text-align:right;background:transparent!important}
 .tbl td::before{content:attr(data-l);color:#667781;font-size:12px;text-align:left;flex:none;max-width:45%}
 .tbl td:first-child{justify-content:flex-start;text-align:left;font-size:14px}.tbl td:first-child::before,.tbl td[data-l=""]::before{display:none}
 .tbl td.num{text-align:right}
 .pager{padding:12px 0 0}.drawer header{padding:12px 14px}.drawer .in{padding:14px 14px 100px}
 .sheet{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
 .sheet a,.sheet button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 6px;border-radius:14px;background:#f6f7f8;border:0;text-decoration:none;color:var(--ink);font-size:12px;font-weight:600;position:relative;cursor:pointer;font-family:inherit}
 .sheet span{font-size:24px}.sheet b{position:absolute;top:6px;right:10px;background:#25d366;color:#fff;border-radius:9px;font-size:10px;padding:0 5px}
}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:12px}
.tile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:14px;border-radius:14px;border:1px solid #e9edef;background:#fff;cursor:pointer;text-align:left;font-family:inherit;color:var(--ink);position:relative;transition:transform .08s,box-shadow .15s}
.tile:hover{box-shadow:0 4px 14px rgba(0,0,0,.07)}.tile:active{transform:scale(.97)}.tile .ti{font-size:22px}.tile b{font-size:13.5px}.tile em{position:absolute;top:10px;right:12px;font-style:normal;font-weight:700;font-size:12px;background:#f0f2f5;border-radius:10px;padding:1px 8px}
.tile.red em{background:#e53935;color:#fff}.hint3{display:flex;flex-wrap:wrap;gap:8px 16px;color:#54656f;font-size:13px}
.sr>input.olc{width:20px;height:20px;flex:none;accent-color:#00a884}.stick{position:sticky;bottom:0;background:#fff;display:flex;flex-wrap:wrap;gap:8px;padding:12px 0 4px;border-top:1px solid #eee;margin-top:8px}
@media(max-width:760px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.stick{bottom:64px}.stick .btn{flex:1 1 140px}}
.cvp{padding:12px 0;border-bottom:1px solid #eef0f2}.cvp:last-child{border:0}.cvh{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}.cvh span{color:#667781;font-size:12.5px}
.chips .chip.on{background:#d9fdd3;border-color:#25d366;color:#0b6b3a;font-weight:600}.cvp .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.aiwrap{display:flex;flex-direction:column;height:calc(100vh - 120px);max-width:900px;margin:0 auto;background:#efeae2;border-radius:16px;overflow:hidden;border:1px solid #e9edef}
.aih{display:flex;align-items:center;gap:6px;padding:10px 12px;background:#fff;border-bottom:1px solid #e9edef}.aih-t{flex:1;display:flex;flex-direction:column;min-width:0}.aih .ic{border:0;background:none;font-size:19px;cursor:pointer;padding:6px}
.ail{flex:1;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:8px}
.aim{display:flex;gap:8px;max-width:88%;align-items:flex-end}.aim.usr{align-self:flex-end}.aim.usr .aib{background:#d9fdd3;color:#111b21}.aim.bot .aib{background:#fff}.aim.ev,.aim.er{align-self:center;max-width:95%}.aim.ev .aib{background:#fff8c5;font-size:13px}.aim.er .aib{background:#fde2e2;font-size:13px}
.aia{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#00a884,#25d366);display:grid;place-items:center;font-size:15px;flex:none}
.aib{padding:8px 11px;border-radius:12px;box-shadow:0 1px .5px rgba(0,0,0,.13);font-size:14.5px;line-height:1.5;overflow-wrap:anywhere;min-width:0}.aib code{background:#f0f2f5;padding:0 4px;border-radius:4px}
.aig{max-width:min(320px,100%);border-radius:10px;display:block}.aiimgs{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.aiimgs img{width:80px;height:80px;object-fit:cover;border-radius:8px}
.aity{display:inline-flex;gap:3px;margin-right:6px}.aity i{width:6px;height:6px;border-radius:50%;background:#8696a0;animation:aity 1s infinite}.aity i:nth-child(2){animation-delay:.15s}.aity i:nth-child(3){animation-delay:.3s}@keyframes aity{0%,80%{opacity:.3}40%{opacity:1}}
.aic{align-self:stretch;margin:2px 0 2px 36px;background:#fff;border-radius:12px;border:1px solid #d1d7db;padding:10px 12px;box-shadow:0 1px 3px rgba(0,0,0,.06)}.aic.done{opacity:.75}.ach{font-size:14px;margin-bottom:6px}.acs{font-size:13px;color:#54656f;margin-bottom:6px}
.acb{background:#f6f7f8;border-radius:8px;padding:8px 10px;font-size:13.5px;white-space:pre-wrap;margin-bottom:8px;max-height:260px;overflow:auto}.acb.mono{font-family:monospace;font-size:12px}.aic .ok{color:#0b6b3a;font-weight:600}
.aiq{display:flex;gap:6px;overflow-x:auto;padding:8px 10px 0;scrollbar-width:none}.aiq::-webkit-scrollbar{display:none}.aiq .chip{flex:none;background:#fff}
.aip{display:flex;gap:6px;padding:0 10px}.aipi{position:relative;margin-top:8px}.aipi img{width:56px;height:56px;object-fit:cover;border-radius:8px}.aipi b{position:absolute;top:-6px;right:-6px;background:#000a;color:#fff;border-radius:50%;width:18px;height:18px;font-size:11px;display:grid;place-items:center;cursor:pointer}
.aic2{display:flex;align-items:flex-end;gap:6px;padding:8px 10px 10px}.aic2 textarea{flex:1;border:0;border-radius:22px;padding:10px 14px;font:inherit;font-size:15px;resize:none;max-height:160px;background:#fff;outline:none;min-width:0}.aic2 .ic{font-size:20px;padding:8px;cursor:pointer}.aic2 .send{width:44px;height:44px;border-radius:50%;border:0;background:#00a884;color:#fff;font-size:18px;cursor:pointer;flex:none}
.aiw{text-align:center;margin:auto;max-width:420px;padding:20px}.aiw h2{margin:6px 0}
.fix.ai{border-color:#00a884}.aic.auto{border-color:#10a37f;background:#f0fdf8}
@media(max-width:760px){.aiwrap{height:calc(100dvh - 128px);border-radius:0;border:0;margin:-14px -14px 0}.aim{max-width:94%}.aic{margin-left:0}}
.gpt{display:flex;height:calc(100vh - 76px);margin:-20px -24px -60px;background:#fff;overflow:hidden}
.gside{width:260px;flex:none;background:#f9f9f9;border-right:1px solid #ececec;display:flex;flex-direction:column;padding:10px 8px;gap:2px;overflow:hidden}
.gnew,.gside-b{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;padding:9px 10px;border-radius:10px;font:inherit;font-size:14px;cursor:pointer;color:#0d0d0d;text-align:left}
.gnew{font-weight:600}.gnew:hover,.gside-b:hover,.gth:hover{background:#ececec}.gside-b b.gcnt,.gcnt{margin-left:auto;background:#10a37f;color:#fff;border-radius:10px;font-size:11px;padding:1px 7px}
.gside-b b.on{color:#10a37f}.gside-b b{margin-left:auto;font-size:11px;color:#8e8ea0}
.gsec{font-size:11.5px;color:#8e8ea0;padding:12px 10px 4px;font-weight:600}.gthl{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:1px}
.gth{display:flex;gap:6px;align-items:center;padding:8px 10px;border-radius:10px;font-size:13.5px;color:#0d0d0d;text-decoration:none;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gth span{margin-left:auto;font-size:11px;color:#8e8ea0;flex:none}.gth.on{background:#ececec}
.gfoot{border-top:1px solid #ececec;padding-top:6px}
.gmain{flex:1;display:flex;flex-direction:column;min-width:0;position:relative}
.ghead{display:flex;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid #f0f0f0;min-height:52px}.ghead b{font-size:17px}.gmenu{display:none;border:0;background:none;font-size:19px;cursor:pointer;padding:4px 8px}#gNew2{margin-left:auto}
.gscroll{flex:1;overflow-y:auto}.gcol{max-width:760px;margin:0 auto;padding:24px 18px 30px;display:flex;flex-direction:column;gap:18px}
.gm.usr{align-self:flex-end;max-width:80%}.gu{background:#f4f4f4;border-radius:20px;padding:10px 16px;font-size:15px;line-height:1.55;box-shadow:none}
.gm.bot{display:flex;gap:12px;align-items:flex-start}.gav,.glogo{width:30px;height:30px;border-radius:50%;background:#0d0d0d;color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;flex:none}
.gb{flex:1;min-width:0}.gtx{background:none!important;box-shadow:none!important;padding:3px 0!important;font-size:15.5px;line-height:1.65;color:#0d0d0d}
.gtx p{margin:0 0 .45em}.gtx h3,.gtx h4,.gtx h5{margin:.7em 0 .3em}.gtx ul,.gtx ol{margin:.2em 0 .6em;padding-left:1.4em}.gtx li{margin:.2em 0}.gsp{height:.4em}.gtx a{color:#10a37f}
.gtx code{background:#f4f4f4;border-radius:5px;padding:1px 5px;font-size:13.5px}.gcode{position:relative;background:#0d0d0d;color:#f8f8f2;border-radius:12px;padding:14px;overflow-x:auto;font-size:13px}.gcode code{background:none;color:inherit}.gcp{position:absolute;top:6px;right:8px;border:0;background:#333;color:#ddd;border-radius:6px;font-size:11px;padding:2px 8px;cursor:pointer}
.gtw{overflow-x:auto;margin:.4em 0}.gtab{border-collapse:collapse;font-size:14px}.gtab th,.gtab td{border:1px solid #e5e5e5;padding:6px 10px;text-align:left}.gtab th{background:#f7f7f8}
.gtools{display:flex;gap:2px;margin-top:4px;opacity:.55}.gm.bot:hover .gtools{opacity:1}.gtools button{border:0;background:none;cursor:pointer;font-size:14px;padding:4px 6px;border-radius:6px}.gtools button:hover,.gtools button.on{background:#f0f0f0}
.gev{align-self:center;background:#f7f7f8!important;box-shadow:none!important;border-radius:12px;font-size:13px;color:#5d5d5d}.gerr{background:#fef2f2!important;color:#b91c1c}.gm.event,.gm.error{display:flex;justify-content:center}
.gm.bot .aic,.gcol>.aic{margin-left:42px}.gcol>.aim.bot{margin-left:0}
.gin{padding:0 16px 14px}.gbox{max-width:760px;margin:0 auto;display:flex;align-items:flex-end;gap:8px;background:#f4f4f4;border-radius:28px;padding:8px 8px 8px 12px;box-shadow:0 0 0 1px #ececec}
.gbox textarea{flex:1;border:0;background:transparent;resize:none;font:inherit;font-size:16px;line-height:1.5;max-height:200px;outline:none;padding:6px 4px;min-width:0}
.gat{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:22px;cursor:pointer;color:#5d5d5d;flex:none}.gsend{width:36px;height:36px;border-radius:50%;border:0;background:#0d0d0d;color:#fff;font-size:18px;font-weight:700;cursor:pointer;flex:none}
.gdis{text-align:center;font-size:11.5px;color:#8e8ea0;margin-top:6px}.aip{max-width:760px;margin:0 auto}
.gempty{text-align:center;margin:8vh auto 0;max-width:640px;display:flex;flex-direction:column;align-items:center;gap:14px}.gempty h1{font-size:28px;font-weight:600;margin:4px 0}.glogo{width:52px;height:52px;font-size:24px}
.gsug{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;margin-top:6px}.gsug button{border:1px solid #e5e5e5;background:#fff;border-radius:16px;padding:12px 14px;text-align:left;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:3px}.gsug button:hover{background:#f9f9f9}.gsug b{font-size:14px}.gsug span{font-size:12.5px;color:#8e8ea0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gqbig{border:0;background:#10a37f;color:#fff;border-radius:24px;padding:10px 18px;font:inherit;font-weight:600;cursor:pointer}.gnote{background:#f7f7f8;border-radius:14px;padding:10px 14px;font-size:13.5px;text-align:left;max-width:560px}
.gold{text-align:center;font-size:12.5px;color:#8e8ea0;background:#f7f7f8;border-radius:10px;padding:6px}
.gqh{display:flex;flex-direction:column;gap:6px}.gqh h2{margin:0}.gq .gqt{width:100%;border:1px solid #e5e5e5;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;margin-bottom:8px;resize:vertical}.gq .gwhy{flex:1 1 140px;min-width:0;border:1px solid #e5e5e5;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px}.gcol>.gq{margin-left:0}
.gshade{display:none}
@media(max-width:760px){.gpt{position:fixed;inset:56px 0 62px 0;margin:0;height:auto;z-index:5}
 .gside{position:fixed;left:0;top:56px;bottom:62px;z-index:41;transform:translateX(-105%);transition:transform .2s;box-shadow:4px 0 20px rgba(0,0,0,.15);width:min(300px,84vw)}.gside.open{transform:none}
 .gside.open~.gshade{display:block;position:fixed;inset:56px 0 62px 0;background:rgba(0,0,0,.3);z-index:40}.gmenu{display:block}
 .gcol{padding:16px 12px 24px}.gempty{margin-top:3vh}.gempty h1{font-size:22px}.gsug{grid-template-columns:minmax(0,1fr)}.gsug span{display:none}.gm.usr{max-width:88%}.gm.bot .aic,.gcol>.aic{margin-left:0}.gin{padding:0 8px 8px}.gdis{display:none}}
.sctabs{display:flex;gap:4px;margin:10px 0}.sctabs button{flex:none;padding:7px 14px;border:0;background:#f0f2f5;border-radius:10px;font:inherit;font-size:13.5px;cursor:pointer}.sctabs button.on{background:#111b21;color:#fff}
.card.bar{display:flex!important;height:auto!important;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 14px;overflow:visible}.card.bar label{display:flex;align-items:center;gap:5px;font-size:13px}
.stats3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}.stat{display:flex;align-items:center;gap:10px;padding:14px}.stat .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:18px;flex:none}.stat .v{font-size:22px;font-weight:700}.stat .l{font-size:12px;color:#667781}
.b-blue{background:#e7f0ff;color:#1a56db}.b-red{background:#fde2e2;color:#c81e1e}.b-green{background:#d9fdd3;color:#0b6b3a}
.cols2{display:grid;grid-template-columns:1fr 1fr;gap:12px}.list-head h3{margin:0}.badge{border-radius:10px;padding:1px 8px;font-size:12px}.badge.b-red{background:#fde2e2;color:#c81e1e}.badge.b-green{background:#d9fdd3;color:#0b6b3a}
.tools{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0}.tools input[type=search]{flex:1;min-width:100px;border:1px solid #e5e7eb;border-radius:8px;padding:5px 9px;font:inherit;font-size:13px}
.rows{max-height:52vh;overflow:auto}.erow{display:flex;align-items:center;gap:8px;padding:5px 2px;border-bottom:1px solid #f0f2f5;font-size:13px}.erow .em{cursor:pointer;color:#111b21;text-decoration:underline;text-decoration-color:#ccc;overflow-wrap:anywhere}.erow .muted{margin-left:auto;text-align:right;flex:none}
.bulkin{display:flex;gap:12px}.bulkin textarea{flex:1;border:1px solid #e5e7eb;border-radius:10px;padding:10px;font:inherit;font-size:13px;resize:vertical}.bulkside{width:150px;flex:none;display:flex;flex-direction:column;gap:8px;text-align:center}.bign{font-size:34px;font-weight:800;color:#00a884}
.em{cursor:pointer}
@media(max-width:760px){.cols2{grid-template-columns:1fr}.stats3{grid-template-columns:1fr}.bulkin{flex-direction:column}.bulkside{width:100%;flex-direction:row;flex-wrap:wrap;align-items:center}.bign{font-size:24px}.erow .muted{margin-left:0;width:100%;text-align:left}}
.nfc{background:#fff;border:1px solid #e9edef;border-radius:12px;padding:12px 14px;margin-bottom:8px}.nfc.un{border-left:3px solid #00a884;background:#f6fffb}.nfh{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}.nfb{font-size:13.5px;white-space:pre-wrap;overflow-wrap:anywhere;color:#2a2f32}.nfc .ok{color:#0b6b3a;font-weight:600}.nvb{background:#e53935;color:#fff;border-radius:9px;font-size:10px;padding:0 5px;margin-left:4px}
.scp h4{margin:14px 0 6px}.sch{display:flex;gap:10px;align-items:center;margin-bottom:8px}.sch b{font-size:15px;word-break:break-all}.scsec{margin:4px 0;font-size:13.5px}.scr{background:#f6f7f8;border-radius:8px;padding:7px 10px;margin-bottom:5px;font-size:13.5px;overflow-wrap:anywhere}.scr.warn{background:#fff4e5}.scr.small{font-size:12.5px}.sctl{max-height:300px;overflow:auto}.btn.mini{padding:1px 7px;font-size:11px}.pill.p-amber{background:#fff4e5;color:#b26a00}
@media(max-width:1250px){.ib.info{grid-template-columns:340px 1fr}.ib.info .ibi{display:none}}
@media(max-width:760px){
 main{padding:12px 12px 80px}.top{position:sticky;top:0;z-index:25}
 .tabbar{display:flex;position:fixed;left:0;right:0;bottom:0;height:62px;background:#fff;border-top:1px solid #e9edef;z-index:30;padding-bottom:env(safe-area-inset-bottom)}
 .tabbar a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;color:#54656f;text-decoration:none;gap:2px}.tabbar a span{font-size:20px;position:relative;padding:2px 14px;border-radius:14px}
 .tabbar a.on{color:#111b21;font-weight:700}.tabbar a.on span{background:#d9fdd3}.tabbar b{position:absolute;top:-4px;right:2px;background:#25d366;color:#fff;font-size:10px;border-radius:9px;padding:0 5px;line-height:16px}
 .ib{height:calc(100vh - 140px);border-radius:12px;grid-template-columns:1fr!important}.ib .ibi{display:none!important}
 .ib.open .ibl{display:none}.ib:not(.open) .ibt{display:none}.back{display:inline-flex}
 body.chat-open .top,body.chat-open .tabbar{display:none}body.chat-open main{padding:0}
 body.chat-open .ib{position:fixed;inset:0;height:100%;border:0;border-radius:0;z-index:40}
 .ibm{padding:10px 3%}.bub{max-width:85%}.drawer{width:100%;right:-100%}.drawer .in{padding-bottom:90px}
 .ibl-b{padding-bottom:10px}}

.chart svg{width:100%;height:220px;display:block}.legend{display:flex;gap:16px;font-size:12px;color:var(--ink2);margin-top:6px}
.empty{padding:28px;text-align:center;color:var(--muted)}
.skel{background:linear-gradient(90deg,#eee,#f6f6f6,#eee);background-size:200% 100%;animation:s 1.2s infinite;border-radius:8px;height:120px}@keyframes s{to{background-position:-200% 0}}
@media(max-width:1100px){.g6{grid-template-columns:repeat(3,1fr)}.g3,.g2{grid-template-columns:1fr}}
@media(max-width:760px){nav{position:fixed;left:-260px;z-index:35;transition:left .2s;top:56px}nav.on{left:0}.burger{display:block}.g6{grid-template-columns:repeat(2,1fr)}main{padding:14px}.me span{display:none}}




/* ===== V168.23 — professional refinement (keeps the light look, elevates it) ===== */
body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;font-size:13.5px;color:#1f2733}
h1{font-size:22px;font-weight:700;letter-spacing:-.02em;color:#141b26}
h2{font-size:16px;font-weight:650;letter-spacing:-.01em;color:#1a2230}
h3{font-weight:650;color:#1a2230}
.card{border-radius:16px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 2px 8px -4px rgba(16,24,40,.12);border:1px solid #edeef2;padding:18px}
.btn{border-radius:10px;padding:8px 14px;font-weight:600;border:1px solid #d9dce3;background:#fff;box-shadow:0 1px 1px rgba(16,24,40,.03);transition:background .15s,border-color .15s,box-shadow .15s,transform .04s}
.btn:hover{background:#f6f7f9;border-color:#c6ccd6}.btn:active{transform:translateY(1px)}
.btn.pri{background:#111827;border-color:#111827;color:#fff;box-shadow:0 2px 6px rgba(16,24,40,.18)}.btn.pri:hover{background:#1f2937}
nav a{border-radius:10px;font-weight:550;color:#444d5e;padding:9px 12px;transition:background .12s,color .12s}
nav a:hover{background:#eef0f3}
nav a.on{background:#fff;color:#111827;font-weight:650;box-shadow:0 1px 2px rgba(16,24,40,.08),inset 0 0 0 1px #e8eaef}
nav a.on::before{content:"";position:absolute;inset-inline-start:0;top:8px;bottom:8px;width:3px;border-radius:3px;background:#111827}
nav a{position:relative}
th{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#8a93a3;background:#fafbfc;font-weight:600;padding:11px 12px;border-bottom:1px solid #edeef2}
td{padding:12px;border-color:#f1f2f5}
tr.click:hover td{background:#fafbfc}
.badge{border-radius:999px;padding:2px 10px;font-weight:600;font-size:11.5px}
.search input{border-radius:10px;height:36px}
input,select,textarea{border-radius:10px}
.pill{border-radius:999px;font-weight:600}
.tabs{border-radius:12px}
.chip{border-radius:999px}
.muted{color:#8a93a3}
.kpi .v,.stat b{letter-spacing:-.02em}
.toast{border-radius:12px}

</style></head><body>
<div id="lockS" class="on"><img src="/admin/icon/admin-192.png" alt=""><h2>${name}</h2><p>Enter your code</p>
<div class="lockbox"><input id="lockI" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" name="dash-k-nosave" data-lpignore="true" data-1p-ignore data-form-type="other" aria-label="Code"><div id="lockD"></div></div>
<button id="lockB" type="button">Unlock</button><button id="lockK" type="button">123</button><div id="lockE"></div></div>
<div class="top"><button class="burger" onclick="nav.classList.toggle('on')">☰</button><div class="logo"><i>${name.slice(0, 1)}</i>${name}</div>
<div class="search"><input id="gs" placeholder="Search orders, customers, products" autocomplete="off"></div>
<div class="me"><span id="who">Admin</span><button onclick="logout()">Log out</button></div></div>
<div class="wrap"><nav id="nav"></nav><main id="main"><div class="skel"></div></main></div>
<div class="shade" id="shade" onclick="closeDrawer()"></div><aside class="drawer" id="drawer"><header><b id="dt"></b><button onclick="closeDrawer()">✕</button></header><div class="in" id="db"></div></aside>
<script>
const NAV=[['home','🏠','Home'],['agent','🛰️','Live Agent'],['orders','📥','Orders'],['products','🏷️','Products'],['customers','👤','Customers'],['payments','💳','Payments'],
['inbox','💬','Inbox'],['chatgpt','🤖','ChatGPT Business'],['sep'],['broadcast','📣','Broadcast'],['marketing','📺','Marketing'],['suppliers','🔌','Suppliers'],['scout','🔭','Market Scout'],['sep'],['settings','⚙️','Settings']];
const $=(s)=>document.querySelector(s);window.$=$;const main=$('#main');const nav=$('#nav');
const esc=(s)=>String(s==null?'':s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(v)=>'$'+Number(v||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=(v)=>Number(v||0).toLocaleString('en-US');
const when=(s)=>{if(!s)return'—';const d=new Date(String(s).includes('T')?s:String(s).replace(' ','T')+'Z');if(isNaN(d))return esc(s);
 const diff=(Date.now()-d)/1000;if(diff<60)return'just now';if(diff<3600)return Math.round(diff/60)+' min ago';if(diff<86400)return Math.round(diff/3600)+' h ago';
 return d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});};
const who=(r)=>r.username?'@'+esc(r.username):esc(r.first_name||r.user_id||r.id||'—');
const ST={delivered:'green',paid:'blue',pending:'amber',cancelled:'grey',refunded:'red',active:'green',expired:'grey',awaiting_payment:'amber',
 uploaded:'green',ready:'amber',failed:'red',skipped:'grey',ok:'green',partial:'amber',review:'amber',in_inbox:'blue',published:'green',processing:'blue'};
const badge=(s)=>'<span class="badge b-'+(ST[s]||'x')+'">'+esc(String(s||'—').replace(/_/g,' '))+'</span>';
// ═══ V167.85 — real premium emoji + product photos ═══
const EMO_RE=/\\[\\s*emoji\\s*:\\s*(\\d{5,25})\\s*\\]/gi;
const plainTitle=(s)=>String(s==null?'':s).replace(EMO_RE,'').replace(/<[^>]+>/g,'').replace(/\\s{2,}/g,' ').trim();
function rt(s){return esc(String(s==null?'':s).replace(/<[^>]+>/g,'')).replace(EMO_RE,(m,id)=>'<img class="emo" alt="" loading="lazy" src="/admin/api/emoji/'+id+'" onerror="this.remove()">');}
const pthumb=(r,size)=>'<span class="pth" style="width:'+(size||40)+'px;height:'+(size||40)+'px">'+(r.image_file_id||r.has_image?'<img loading="lazy" src="/admin/api/pimg/'+r.id+'" onerror="this.remove()">':'')+'<i>'+esc((plainTitle(r.title).match(/[\\p{L}\\p{N}]/u)||['?'])[0].toUpperCase())+'</i></span>';
async function api(p){const ac=new AbortController();const to=setTimeout(()=>ac.abort(),25000);let r;
 try{r=await fetch('/admin/api/'+p,{credentials:'same-origin',signal:ac.signal,headers:{'X-Idle':String(idleSec())}});}catch(e){throw new Error(e.name==='AbortError'?'the server took too long — tap Refresh or try again in a minute':'no connection');}finally{clearTimeout(to);}
if(r.status===401){location.href='/admin';throw new Error('logged out')}if(r.status===423){lockApp();throw new Error('locked');}if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
function route(){const h=(location.hash.slice(1)||'home');const [page,qs]=h.split('?');return{page,qs:new URLSearchParams(qs||'')};}
function go(h){location.hash=h;}
function toggleCustomRange(){var el=$('#customRange');if(!el)return;var show=el.style.display==='none';el.style.display=show?'flex':'none';if(show){var t=new Date();var iso=t.toISOString().slice(0,10);if(!$('#crFrom').value)$('#crFrom').value=iso;if(!$('#crTo').value)$('#crTo').value=iso;}}
function applyCustomRange(){var a=$('#crFrom')&&$('#crFrom').value,b=$('#crTo')&&$('#crTo').value;if(!a||!b){if(typeof toast==='function')toast('Pick both dates',1);return;}if(a>b){var t=a;a=b;b=t;}go('home?r=custom:'+a+':'+b);}
function renderNav(counts){const {page}=route();nav.innerHTML=NAV.map((n)=>n[0]==='sep'?'<div class="sep"></div>':
 '<a href="#'+n[0]+'" data-nav="'+n[0]+'" class="'+(page===n[0]?'on':'')+'"><span>'+n[1]+'</span>'+n[2]+(counts&&counts[n[0]]?'<b class="nvb">'+counts[n[0]]+'</b>':'')+'</a>').join('');}
let navCounts={};
window.addEventListener('hashchange',()=>{nav.classList.remove('on');closeDrawer();render();});
$('#gs').addEventListener('keydown',(e)=>{if(e.key==='Enter'){const v=e.target.value.trim();if(!v)return;go(/^#?\\d+$/.test(v)?'orders?q='+encodeURIComponent(v):'orders?q='+encodeURIComponent(v));}});
async function logout(){await fetch('/admin/logout',{method:'POST',credentials:'same-origin'});location.href='/admin';}
function drawer(title,html){$('#dt').textContent=title;$('#db').innerHTML=html;$('#drawer').classList.add('on');$('#shade').classList.add('on');}
function closeDrawer(){$('#drawer').classList.remove('on');$('#shade').classList.remove('on');}
function delta(a,b){if(!b&&!a)return'<span class="delta flat">—</span>';if(!b)return'<span class="delta up">new</span>';const p=(a-b)/Math.abs(b)*100;
 return'<span class="delta '+(p>0.5?'up':p<-0.5?'dn':'flat')+'">'+(p>0?'↑ ':p<0?'↓ ':'')+Math.abs(p).toFixed(0)+'%</span>';}
function chart(series){const W=760,H=220,P=28;const max=Math.max(1,...series.map((s)=>s.revenue));const n=series.length;
 if(n<2){const s=series[0]||{revenue:0,orders:0};return'<div style="padding:40px 0;text-align:center"><div style="font-size:28px;font-weight:700">'+money(s.revenue)+'</div><div class="muted">'+s.orders+' order(s) today</div></div>';}
 const x=(i)=>P+(W-2*P)*i/(n-1),y=(v)=>H-P-(H-2*P)*v/max;
 const pts=series.map((s,i)=>x(i).toFixed(1)+','+y(s.revenue).toFixed(1)).join(' ');
 const maxO=Math.max(1,...series.map((s)=>s.orders));const bw=Math.max(2,(W-2*P)/n*0.5);
 const bars=series.map((s,i)=>'<rect x="'+(x(i)-bw/2).toFixed(1)+'" y="'+(H-P-(H-2*P)*0.35*s.orders/maxO).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+((H-2*P)*0.35*s.orders/maxO).toFixed(1)+'" fill="#e3e3e3"><title>'+s.d+': '+s.orders+' orders</title></rect>').join('');
 const grid=[0,.25,.5,.75,1].map((f)=>'<line x1="'+P+'" x2="'+(W-P)+'" y1="'+y(max*f).toFixed(1)+'" y2="'+y(max*f).toFixed(1)+'" stroke="#f0f0f0"/><text x="2" y="'+(y(max*f)+4).toFixed(1)+'" font-size="10" fill="#8a8a8a">'+(max*f>=1000?(max*f/1000).toFixed(1)+'k':Math.round(max*f))+'</text>').join('');
 const step=Math.ceil(n/8);const labels=series.map((s,i)=>(i%step===0&&n-1-i>=step/2)||i===n-1?'<text x="'+x(i).toFixed(1)+'" y="'+(H-8)+'" font-size="10" fill="#8a8a8a" text-anchor="middle">'+s.d.slice(5)+'</text>':'').join('');
 const dots=series.map((s,i)=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(s.revenue).toFixed(1)+'" r="3" fill="#2c6ecb"><title>'+s.d+': '+money(s.revenue)+'</title></circle>').join('');
 return'<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+grid+bars+'<polygon points="'+P+','+(H-P)+' '+pts+' '+(W-P)+','+(H-P)+'" fill="#2c6ecb" opacity=".08"/><polyline points="'+pts+'" fill="none" stroke="#2c6ecb" stroke-width="2"/>'+dots+labels+'</svg>'+
 '<div class="legend"><span><b style="color:#2c6ecb">━</b> Sales</span><span><b style="color:#c9c9c9">▮</b> Orders</span></div>';}
function table(cols,rows,onclick){if(!rows.length)return'<div class="empty">Nothing here yet.</div>';
 return'<div class="tbl"><table><thead><tr>'+cols.map((c)=>'<th class="'+(c.num?'num':'')+'">'+c.t+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map((r,i)=>'<tr class="'+(onclick?'click':'')+'" '+(onclick?'data-i="'+i+'"':'')+'>'+cols.map((c)=>'<td class="'+(c.num?'num':'')+'" data-l="'+esc(String(c.t||'').replace(/<[^>]+>/g,''))+'">'+c.f(r)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function bindRows(sel,rows,fn){main.querySelectorAll(sel+' tr.click').forEach((tr)=>tr.onclick=()=>fn(rows[tr.dataset.i]));}

const ORDER_COLS=[{t:'Order',f:(r)=>'<b>#'+r.id+'</b>'},{t:'Date',f:(r)=>when(r.created_at)},{t:'Customer',f:who},{t:'Product',f:(r)=>rt(r.title||'—')+(r.quantity>1?' <span class="muted">×'+r.quantity+'</span>':'')},
 {t:'Payment',f:(r)=>esc(r.payment_method||'—')},{t:'Status',f:(r)=>badge(r.status)},{t:'Total',num:1,f:(r)=>money(r.total_price)}];
async function orderDrawer(id){const o=await api('order/'+id);const profit=o.cost&&o.cost.c!=null?o.total_price-o.cost.c:null;
 drawer('Order #'+o.id,'<dl class="kv"><dt>Status</dt><dd>'+badge(o.status)+'</dd><dt>Date</dt><dd>'+when(o.created_at)+'</dd><dt>Paid</dt><dd>'+when(o.paid_at)+'</dd>'+
 '<dt>Customer</dt><dd><a href="#customers?id='+o.user_id+'">'+who(o)+'</a> <span class="muted">'+o.user_id+'</span></dd><dt>Product</dt><dd>'+rt(o.title)+' ×'+o.quantity+'</dd>'+
 (o.email?'<dt>Email</dt><dd>'+esc(o.email)+'</dd>':'')+'<dt>Total</dt><dd>'+money(o.total_price)+'</dd>'+
 (o.cost&&o.cost.c!=null?'<dt>Cost</dt><dd>'+money(o.cost.c)+(o.cost.s?' <span class="muted">('+esc(o.cost.s)+')</span>':'')+'</dd><dt>Profit</dt><dd class="'+(profit>=0?'up':'dn')+'">'+money(profit)+'</dd>':'')+
 '<dt>Payment</dt><dd>'+esc(o.payment_method||'—')+'</dd><dt>Source</dt><dd>'+esc(o.source||'bot')+'</dd><dt>Delivery</dt><dd>'+(o.delivered?'✅ delivered <span class="muted">(content hidden here)</span>':'—')+'</dd></dl>'+
 (o.seat?'<h3>ChatGPT seat</h3><dl class="kv"><dt>Email</dt><dd>'+esc(o.seat.email)+'</dd><dt>Dates</dt><dd>'+esc(o.seat.start_date)+' → '+esc(o.seat.end_date)+'</dd><dt>Status</dt><dd>'+badge(o.seat.status)+'</dd></dl>':'')+
 (o.transactions.length?'<h3>Wallet</h3><div class="list">'+o.transactions.map((t)=>'<div><span>'+esc(t.type)+' · '+esc(t.description||'')+'</span><b>'+money(t.amount)+'</b></div>').join('')+'</div>':''));}

const PAGES={
async home(qs){const r=qs.get('r')||'30d';const d=await api('overview?r='+r);const k=d.kpis,p=d.prev;
 navCounts={orders:(d.alerts.find((a)=>a.go.startsWith('orders'))||{}).text?.match(/\\d+/)?.[0],chatgpt:(d.alerts.find((a)=>a.go==='chatgpt')||{}).text?.match(/\\d+/)?.[0],support:(d.alerts.find((a)=>a.go==='support')||{}).text?.match(/\\d+/)?.[0]};renderNav(navCounts);
 const margin=k.revenue?(k.profit/k.revenue*100).toFixed(0)+'% margin':'';
 const K=[['Total sales',money(k.revenue),delta(k.revenue,p.revenue)],['Orders',num(k.orders),delta(k.orders,p.orders)],['Profit',money(k.profit),'<span class="delta flat">'+margin+'</span>'],
  ['Average order',money(k.aov),delta(k.aov,p.aov)],['New customers',num(k.newCustomers),delta(k.newCustomers,p.newCustomers)],['Deposits',money(k.deposits),delta(k.deposits,p.deposits)]];
 const maxTop=Math.max(1,...d.top.map((t)=>t.rev));const sumM=d.methods.reduce((a,m)=>a+m.rev,0)||1;
 var cust=(String(d.range).indexOf('custom:')===0)?String(d.range).split(':'):null;
 var lblTxt=cust?(cust[1]+' → '+cust[2]):(({today:'Today',yesterday:'Yesterday','7d':'Last 7 days','30d':'Last 30 days','90d':'Last 90 days'})[d.range]||'Last 30 days');
 var cmp=(d.range==='today')?' · vs yesterday':(d.range==='yesterday'?' · vs the day before':' · compared with the period before');
 main.innerHTML='<h1>Home <small>'+lblTxt+cmp+'</small></h1>'+
 '<div class="filters"><div class="tabs">'+['today','yesterday','7d','30d','90d'].map((x)=>'<button class="'+(x===d.range?'on':'')+'" onclick="go(\\'home?r='+x+'\\')">'+({today:'Today',yesterday:'Yesterday','7d':'7 days','30d':'30 days','90d':'90 days'})[x]+'</button>').join('')+'<button class="'+(cust?'on':'')+'" onclick="toggleCustomRange()">📅 Custom</button></div>'+
 '<div id="customRange" style="display:'+(cust?'flex':'none')+';gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap"><input type="date" id="crFrom" value="'+(cust?cust[1]:'')+'"><span class="muted">→</span><input type="date" id="crTo" value="'+(cust?cust[2]:'')+'"><button class="btn pri" onclick="applyCustomRange()">Apply</button></div></div>'+
 '<div class="grid g6">'+K.map((x)=>'<div class="card kpi"><span class="l">'+x[0]+'</span><div class="v">'+x[1]+'</div>'+x[2]+'</div>').join('')+'</div>'+
 '<div class="grid g3"><div class="card chart"><h2>Sales over time <span class="muted small">'+money(k.revenue)+' · '+k.orders+' orders · '+k.buyers+' buyers</span></h2>'+chart(d.series)+'</div>'+
 '<div class="card todo"><h2>To do</h2>'+(d.alerts.length?d.alerts.map((a)=>'<div><span class="dot" style="background:'+(a.level==='warn'?'#e51c00':'#2c6ecb')+'"></span><a href="#'+a.go+'">'+esc(a.text)+'</a></div>').join(''):'<div class="muted">✅ Nothing waiting. All good.</div>')+
 (k.refundCount?'<div><span class="dot" style="background:#8a8a8a"></span><span class="muted">'+k.refundCount+' refund(s) · '+money(k.refunds)+'</span></div>':'')+'</div></div>'+
 '<div class="grid g2"><div class="card"><h2>Top products</h2>'+(d.top.length?d.top.map((t)=>'<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><span>'+rt(t.title)+'</span><b>'+money(t.rev)+'</b></div><div class="bar"><i style="width:'+(t.rev/maxTop*100).toFixed(0)+'%"></i></div><span class="muted small">'+t.n+' order(s)</span></div>').join(''):'<div class="empty">No sales in this period.</div>')+'</div>'+
 '<div class="card"><h2>Sales by payment method</h2>'+(d.methods.length?'<div class="list">'+d.methods.map((m)=>'<div><span>'+esc(m.m)+' <span class="muted small">· '+m.n+' order(s)</span></span><span><b>'+money(m.rev)+'</b> <span class="muted small">'+(m.rev/sumM*100).toFixed(0)+'%</span></span></div>').join('')+'</div>':'<div class="empty">—</div>')+'</div></div>'+
 '<div class="card" id="rec"><h2>Recent orders <a href="#orders">View all</a></h2>'+table(ORDER_COLS,d.recent,true)+'</div>';
 bindRows('#rec',d.recent,(o)=>orderDrawer(o.id));},

async orders(qs){const st=qs.get('status')||'',q=qs.get('q')||'',pg=+(qs.get('p')||0);const d=await api('orders?status='+encodeURIComponent(st)+'&q='+encodeURIComponent(q)+'&p='+pg);
 const cnt=Object.fromEntries(d.counts.map((c)=>[c.status,c.n]));const all=d.counts.reduce((a,c)=>a+c.n,0);
 const pills=[['','All',all],['paid','Paid'],['delivered','Delivered'],['pending','Pending'],['cancelled','Cancelled'],['refunded','Refunded']];
 main.innerHTML='<h1>Orders <small>'+num(d.total)+' found</small></h1><div class="card" id="ot"><div class="filters">'+pills.map((x)=>'<button class="pill '+(st===x[0]?'on':'')+'" onclick="go(\\'orders?status='+x[0]+'&q='+encodeURIComponent(q)+'\\')">'+x[1]+' '+(x[2]!=null?x[2]:(cnt[x[0]]||0))+'</button>').join('')+
 '<input id="oq" placeholder="Order #, customer, product, email" value="'+esc(q)+'"></div>'+table(ORDER_COLS,d.rows,true)+
 '<div class="pager">'+(pg>0?'<button onclick="go(\\'orders?status='+st+'&q='+encodeURIComponent(q)+'&p='+(pg-1)+'\\')">← Newer</button>':'')+((pg+1)*d.limit<d.total?'<button onclick="go(\\'orders?status='+st+'&q='+encodeURIComponent(q)+'&p='+(pg+1)+'\\')">Older →</button>':'')+'</div></div>';
 $('#oq').onkeydown=(e)=>{if(e.key==='Enter')go('orders?status='+st+'&q='+encodeURIComponent(e.target.value.trim()));};bindRows('#ot',d.rows,(o)=>orderDrawer(o.id));
 const id=q.match(/^#?(\\d+)$/);if(id&&d.rows.length===1)orderDrawer(d.rows[0].id);},

async products(qs){const f=qs.get('filter')||'',q=qs.get('q')||'';const rows=await api('products?filter='+f+'&q='+encodeURIComponent(q));
 const stock=(r)=>r.unlimited_stock?'<span class="badge b-blue">unlimited</span>':r.stock_quantity<=0?'<span class="badge b-red">0 · out</span>':r.stock_quantity<=r.low_at?'<span class="badge b-amber">'+r.stock_quantity+' · low</span>':'<span class="badge b-green">'+r.stock_quantity+'</span>';
 const status=(r)=>!r.is_active?badge('archived'):r.sales_paused?'<span class="badge b-amber">paused</span>':'<span class="badge b-green">active</span>';
 main.innerHTML='<h1>Products <small>'+rows.length+'</small></h1><div class="card"><div class="filters">'+[['','All'],['active','Active'],['low','Low stock'],['paused','Paused / archived']].map((x)=>'<button class="pill '+(f===x[0]?'on':'')+'" onclick="go(\\'products?filter='+x[0]+'\\')">'+x[1]+'</button>').join('')+
 '<input id="pq" placeholder="Search products" value="'+esc(q)+'"></div>'+table([{t:'Product',f:(r)=>'<b>'+esc(r.title)+'</b><div class="muted small">'+esc(r.category||'')+' · #'+r.id+'</div>'},{t:'Status',f:status},{t:'Stock',f:stock},
 {t:'Price',num:1,f:(r)=>money(r.price)},{t:'Cost',num:1,f:(r)=>r.cost_price?money(r.cost_price):'<span class="muted">—</span>'},{t:'Margin',num:1,f:(r)=>r.cost_price&&r.price?((r.price-r.cost_price)/r.price*100).toFixed(0)+'%':'<span class="muted">—</span>'},
 {t:'Sold 30 d',num:1,f:(r)=>num(r.sold30)},{t:'Sales 30 d',num:1,f:(r)=>money(r.rev30)},{t:'Last sale',f:(r)=>when(r.last_sold_at)}],rows)+'</div>';
 $('#pq').onkeydown=(e)=>{if(e.key==='Enter')go('products?filter='+f+'&q='+encodeURIComponent(e.target.value.trim()));};},

async customers(qs){if(qs.get('id'))return customerDrawer(qs.get('id'),true);const q=qs.get('q')||'',pg=+(qs.get('p')||0);const d=await api('customers?q='+encodeURIComponent(q)+'&p='+pg);
 main.innerHTML='<h1>Customers <small>'+num(d.total)+'</small></h1><div class="card" id="ct"><div class="filters"><input id="cq" placeholder="@username, name or Telegram ID" value="'+esc(q)+'"></div>'+
 table([{t:'Customer',f:(r)=>'<b>'+who(r)+'</b>'+(r.is_vip?' <span class="badge b-blue">VIP</span>':'')+(r.is_banned?' <span class="badge b-red">banned</span>':'')+'<div class="muted small">'+r.id+'</div>'},{t:'Orders',num:1,f:(r)=>num(r.orders)},{t:'Spent',num:1,f:(r)=>money(r.spent)},
 {t:'Wallet',num:1,f:(r)=>money(r.balance)},{t:'Last order',f:(r)=>when(r.last_order)},{t:'Joined',f:(r)=>when(r.created_at)}],d.rows,true)+
 '<div class="pager">'+(pg>0?'<button onclick="go(\\'customers?q='+encodeURIComponent(q)+'&p='+(pg-1)+'\\')">← Previous</button>':'')+((pg+1)*d.limit<d.total?'<button onclick="go(\\'customers?q='+encodeURIComponent(q)+'&p='+(pg+1)+'\\')">Next →</button>':'')+'</div></div>';
 $('#cq').onkeydown=(e)=>{if(e.key==='Enter')go('customers?q='+encodeURIComponent(e.target.value.trim()));};bindRows('#ct',d.rows,(c)=>customerDrawer(c.id));},

async payments(){const d=await api('payments');
 main.innerHTML='<h1>Payments</h1><div class="grid g6">'+[['In customer wallets',money(d.wallets.s),num(d.wallets.n)+' wallet(s)'],['Deposits waiting',num(d.pendingDeposits),'seen on the chain, not credited'],['Deposits to review',num(d.reviews),'need your decision']].map((x)=>'<div class="card kpi"><span class="l">'+x[0]+'</span><div class="v">'+x[1]+'</div><span class="muted small">'+x[2]+'</span></div>').join('')+'</div>'+
 '<div class="grid g3"><div class="card"><h2>Latest wallet movements</h2>'+table([{t:'Date',f:(r)=>when(r.created_at)},{t:'Customer',f:(r)=>who(r)},{t:'Type',f:(r)=>esc(r.type)},{t:'Details',f:(r)=>'<span class="small">'+esc(String(r.description||'').slice(0,60))+'</span>'},{t:'Amount',num:1,f:(r)=>money(r.amount)}],d.recent)+'</div>'+
 '<div class="card"><h2>Last 30 days by type</h2><div class="list">'+d.byType.map((t)=>'<div><span>'+esc(t.type)+' <span class="muted small">· '+t.n+'</span></span><b>'+money(t.s)+'</b></div>').join('')+'</div></div></div>';},

async chatgpt(){const d=await api('chatgpt');if(!d.enabled){main.innerHTML='<h1>ChatGPT seats</h1><div class="card empty">Not used.</div>';return;}
 main.innerHTML='<h1>ChatGPT seats</h1><div class="filters">'+d.counts.map((c)=>badge(c.status)+' <b>'+c.n+'</b>').join(' &nbsp; ')+'</div>'+
 '<div class="card"><h2>Paid, waiting for activation <span class="muted small">'+d.pending.length+'</span></h2>'+table([{t:'Order',f:(r)=>'<b>#'+r.order_id+'</b>'+(r.renewed_from?' <span class="badge b-blue">renewal</span>':'')},{t:'Email',f:(r)=>esc(r.email)},{t:'Customer',f:who},{t:'Start',f:(r)=>esc(r.start_date)},{t:'End',f:(r)=>esc(r.end_date)}],d.pending)+'</div>'+
 '<div class="card"><h2>Ending in the next 7 days <span class="muted small">'+d.ending.length+'</span></h2>'+table([{t:'Order',f:(r)=>'#'+r.order_id},{t:'Email',f:(r)=>esc(r.email)},{t:'Customer',f:who},{t:'Ends',f:(r)=>esc(r.end_date)},{t:'Renew?',f:(r)=>r.renew_intent==='yes'?'<span class="badge b-green">yes</span>':r.renew_intent==='no'?'<span class="badge b-red">no</span>':'<span class="muted">—</span>'}],d.ending)+'</div>';},

async support(){const d=await api('support');
 main.innerHTML='<h1>Support <small>'+d.threads.filter((t)=>t.unread).length+' unread</small></h1><div class="card">'+table([{t:'Customer',f:(r)=>(r.unread?'<b>':'')+who(r)+(r.unread?'</b> <span class="badge b-red">'+r.unread+'</span>':'')},
 {t:'Last message',f:(r)=>'<span class="small">'+(r.last_dir==='out'?'↩ ':'')+esc(String(r.last_text||'(media)').slice(0,90))+'</span>'},{t:'When',f:(r)=>when(r.last_at)}],d.threads)+'<p class="muted small" style="margin:12px 0 0">Answer from the support bot or Yamen\\'s app — this page only shows the queue.</p></div>';},

async marketing(){const d=await api('marketing');if(!d.enabled){main.innerHTML='<h1>Marketing</h1><div class="card empty">YouTube Shorts not set up.</div>';return;}
 main.innerHTML='<h1>Marketing</h1><div class="grid g6">'+[['YouTube',esc(d.channel||'not connected'),d.auto==='1'?'daily at '+esc(d.times||''):'daily off'],['TikTok',esc(d.tiktok||'not connected'),''],
 ['Started the bot from videos',num(d.visits.total),num(d.visits.week||0)+' this week'],['Bought after a video',num(d.buyers.n),money(d.buyers.s)]].map((x)=>'<div class="card kpi"><span class="l">'+x[0]+'</span><div class="v" style="font-size:16px">'+x[1]+'</div><span class="muted small">'+x[2]+'</span></div>').join('')+'</div>'+
 '<div class="card"><h2>Shorts</h2>'+table([{t:'#',f:(r)=>r.id},{t:'Title',f:(r)=>esc(String(r.title||'—').slice(0,70))+(r.error?'<div class="small" style="color:#c70a24">'+esc(String(r.error).slice(0,90))+'</div>':'')},{t:'YouTube',f:(r)=>badge(r.status)+(r.video_id?' <a target="_blank" rel="noopener" href="https://youtube.com/shorts/'+esc(r.video_id)+'">open</a> <span class="muted small">'+esc(r.privacy||'')+'</span>':'')},
 {t:'TikTok',f:(r)=>r.tt_status?badge(r.tt_status):'<span class="muted">—</span>'},{t:'Made',f:(r)=>when(r.created_at)}],d.videos)+'</div>';},

async suppliers(){const d=await api('suppliers');if(!d.enabled){main.innerHTML='<h1>Suppliers</h1><div class="card empty">No supplier yet — add one in the bot: /admin → 🔌 Suppliers.</div>';return;}
 main.innerHTML='<h1>Suppliers</h1><div class="grid g6">'+d.links.map((l)=>'<div class="card kpi"><span class="l">'+esc(l.name)+'</span><div class="v">'+(l.balance==null?'?':money(l.balance))+'</div>'+
 (!l.enabled?badge('paused'):l.last_error&&(!l.last_ok_at||l.last_error_at>l.last_ok_at)?'<span class="badge b-red">'+esc(String(l.last_error).slice(0,40))+'</span>':'<span class="badge b-green">ok</span>')+
 '<div class="muted small" style="margin-top:6px">'+l.maps+' linked · 24 h: +'+l.items24+' items · '+money(l.spent24)+'</div></div>').join('')+'</div>'+
 '<div class="card"><h2>Purchases</h2>'+table([{t:'#',f:(r)=>r.id},{t:'When',f:(r)=>when(r.created_at)},{t:'Supplier',f:(r)=>esc(r.link)},{t:'Into',f:(r)=>rt(r.title||'—')},{t:'Asked → added',num:1,f:(r)=>r.qty+' → '+r.added},{t:'Cost',num:1,f:(r)=>r.cost==null?'—':money(r.cost)},{t:'Status',f:(r)=>badge(r.status)+(r.trigger==='auto'?' <span class="muted small">auto</span>':'')}],d.buys)+'</div>';},

async settings(){const d=await api('sessions');
 main.innerHTML='<h1>Settings</h1><div class="card"><h2>Signed-in browsers</h2>'+table([{t:'Since',f:(r)=>when(new Date(r.created_at).toISOString())},{t:'Last seen',f:(r)=>when(new Date(r.last_seen).toISOString())},{t:'IP',f:(r)=>esc(r.ip)},{t:'Browser',f:(r)=>'<span class="small">'+esc(String(r.agent).slice(0,70))+'</span>'}],d.sessions)+
 '<p><button class="pill" onclick="logoutAll()">Log out everywhere</button></p><p class="muted small">To sign in again, ask the bot: /admin → 🖥 Dashboard. Links work once and expire after 10 minutes.</p></div>';},
};
async function logoutAll(){if(!confirm('Log out every browser, including this one?'))return;await fetch('/admin/logout-all',{method:'POST',credentials:'same-origin'});location.href='/admin';}
async function customerDrawer(id,fromRoute){const c=await api('customer/'+id);if(fromRoute&&!main.querySelector('#ct'))await PAGES.customers(new URLSearchParams());
 drawer(c.username?'@'+c.username:String(c.id),'<dl class="kv"><dt>Telegram ID</dt><dd>'+c.id+'</dd><dt>Name</dt><dd>'+esc([c.first_name,c.last_name].filter(Boolean).join(' ')||'—')+'</dd><dt>Wallet</dt><dd>'+money(c.balance)+'</dd><dt>Spent (rank)</dt><dd>'+money(c.rank_spend)+'</dd>'+
 '<dt>Joined</dt><dd>'+when(c.created_at)+'</dd><dt>Last seen</dt><dd>'+when(c.last_seen)+'</dd><dt>Language</dt><dd>'+esc(c.language||'—')+'</dd><dt>Flags</dt><dd>'+(c.is_vip?'VIP ':'')+(c.is_banned?'banned ':'')+(c.not_counted?'<span class="badge b-amber">not counted</span>':'')+'</dd>'+
 '<dt>Profit stats</dt><dd>'+(c.not_counted?'<span class="muted">excluded (your own buys) </span>':'<span>counted </span>')+'<button class="btn sm" onclick="toggleNotCounted('+c.id+','+(c.not_counted?0:1)+')">'+(c.not_counted?'Count again':'Don\\'t count (my own buys)')+'</button></dd></dl>'+
 '<h3>Orders</h3><div class="list">'+(c.orders.map((o)=>'<div><span><a href="#orders?q='+o.id+'">#'+o.id+'</a> '+rt(o.title||'')+' <span class="muted small">'+when(o.created_at)+'</span></span><span>'+badge(o.status)+' <b>'+money(o.total_price)+'</b></span></div>').join('')||'<div class="muted">none</div>')+'</div>'+
 '<h3>Wallet</h3><div class="list">'+(c.transactions.map((t)=>'<div><span>'+esc(t.type)+' <span class="muted small">'+when(t.created_at)+'</span></span><b>'+money(t.amount)+'</b></div>').join('')||'<div class="muted">none</div>')+'</div>');}
// V168.08: exclude / re-include a buyer in sales & profit stats (the owner's own purchases).
window.toggleNotCounted=async function(id,on){try{await apiPost('customer/'+id+'/notcounted',{on:on});toast(on?'✅ Excluded from profit & sales':'✅ Counted again');customerDrawer(id);}catch(e){toast('❌ '+(e.message||'failed'));}};
let timer=null;
async function apiPost(p,b){const r=await fetch('/admin/api/'+p,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Idle':String(idleSec())},body:JSON.stringify(b||{})});
 if(r.status===401){location.href='/admin';throw new Error('logged out')}if(r.status===423){lockApp();throw new Error('locked');}const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j;}
const SC_T={channel:'📢 channel',group:'👥 group',bot:'🤖 bot',private:'💬 private',other:'•'};
const scDate=(t)=>when(new Date(t*1000).toISOString());
const scSrc=(m)=>'<span class="muted small">'+(SC_T[m.type]||'')+' · '+(m.link?'<a target="_blank" rel="noopener" href="'+esc(m.link)+'">'+esc(m.title||m.chat||'?')+'</a>':esc(m.title||m.chat||'?'))+' · '+scDate(m.date)+'</span>';
const scHi=(s)=>esc(s).replace(/\\[\\[/g,'<mark>').replace(/\\]\\]/g,'</mark>');
function scMd(t,src){let h=esc(t||'');h=h.replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/^#{1,4}\\s*(.+)$/gm,'<b>$1</b>').replace(/^\\s*[-*•]\\s+/gm,'• ');
 h=h.replace(/\\[(\\d{1,3})\\]/g,(m,n)=>{const s=src[n-1];return s&&s.link?'<a class="cite" target="_blank" rel="noopener" href="'+esc(s.link)+'" title="'+esc(s.title||'')+'">['+n+']</a>':'<span class="cite">['+n+']</span>';});
 return h.replace(/\\n/g,'<br>');}
let scTab='ask';
const SC_SUG=['Where is the cheapest ChatGPT Plus right now?','وين نلقى أرخص Gemini Pro؟','What new products appeared this week that I could resell?','Which sellers dropped their prices on Canva or CapCut?','شنية الطرق الجديدة اللي نزلت هالجمعة؟','What do my private chats say about suppliers and prices?','Cheapest Netflix / Spotify / YouTube Premium offers this month','Which AI tools are people suddenly talking about?'];
PAGES.scout=async function(qs){scTab=qs.get('t')||scTab;const st=await api('scout/status');const s=st.stats,y=st.sync;
 const head='<h1>🔭 Market Scout <small>'+num(s.messages)+' messages · '+num(s.chats)+' chats</small></h1>'+
 (!st.linked?'<div class="card" style="border-left:4px solid #e51c00"><b>Your Telegram account is not linked.</b><div class="muted">Scout reads your account with the Auto-Poster login: set <code>API_ID</code>, <code>API_HASH</code> and <code>GRAM_SESSION</code> in Railway (the same ones the Auto-Poster uses).</div></div>':'')+
 '<div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between"><div>'+
 (y.running?'⏳ <b>Reading your Telegram…</b> '+y.done+'/'+y.total+' chats · +'+num(y.added)+' new <span class="muted small">'+esc(y.current||'')+'</span>':
  y.state==='error'?'⚠️ <b>Last sync failed:</b> '+esc(y.error):'✅ Last sync: '+(s.lastSync?when(s.lastSync):'never')+(y.added?' · +'+num(y.added)+' new':''))+
 ' <span class="muted small">· every '+esc(st.settings.every_min)+' min · '+num(s.priced)+' messages with a price'+(st.ai?'':' · ⚠️ no AI key — add a free GEMINI_API_KEY')+'</span></div>'+
 '<div><button class="btn" id="scSync"'+(y.running||!st.linked?' disabled':'')+'>🔄 Sync now</button></div></div>'+
 '<div class="filters" style="margin-top:10px">'+[['channels','📢 Channels'],['groups','👥 Groups'],['bots','🤖 Bots'],['private','💬 Private chats']].map((k)=>'<label class="chk"><input type="checkbox" data-k="'+k[0]+'"'+(st.settings[k[0]]==='1'?' checked':'')+'> '+k[1]+'</label>').join('')+'</div></div>'+
 '<div class="tabs" style="margin-bottom:14px">'+[['ask','✨ Ask'],['cheap','💸 Cheapest'],['ideas','💡 Ideas'],['search','🔎 Search'],['chats','📚 Chats']].map((t)=>'<button class="'+(t[0]===scTab?'on':'')+'" data-t="'+t[0]+'">'+t[1]+'</button>').join('')+'</div><div id="scBody"></div>';
 main.innerHTML=head;
 main.querySelectorAll('.tabs button[data-t]').forEach((b)=>b.onclick=()=>go('scout?t='+b.dataset.t));
 const sb=$('#scSync');if(sb)sb.onclick=async()=>{sb.disabled=true;await apiPost('scout/sync');setTimeout(()=>PAGES.scout(route().qs),1500);};
 main.querySelectorAll('input[data-k]').forEach((c)=>c.onchange=async()=>{const b={};b[c.dataset.k]=c.checked;await apiPost('scout/settings',b);});
 if(y.running){clearInterval(timer);timer=setInterval(()=>{if(route().page==='scout'&&!document.hidden)api('scout/status').then((x)=>{if(!x.sync.running){clearInterval(timer);PAGES.scout(route().qs);}}).catch(()=>{});},5000);}
 await (SC[scTab]||SC.ask)(qs);};
const SC={
 async ask(qs){const b=$('#scBody');b.innerHTML='<div class="card"><h2>Ask Scout <span class="muted small">it searches your chats + Telegram live, then answers with sources</span></h2>'+
  '<div style="display:flex;gap:8px"><input id="scQ" style="flex:1;height:40px;font-size:14px" placeholder="e.g. Where is the cheapest ChatGPT Plus? · شنية المنتوجات الجديدة الرخيصة؟" value="'+esc(qs.get('q')||'')+'"><button class="btn pri" id="scGo">Ask</button></div>'+
  '<label class="chk" style="margin-top:8px"><input type="checkbox" id="scLive" checked> also search Telegram live</label>'+
  '<div class="chips" style="margin-top:10px">'+SC_SUG.map((x)=>'<button class="chip">'+esc(x)+'</button>').join('')+'</div></div><div id="scA"></div>';
  const run=async()=>{const q=$('#scQ').value.trim();if(!q)return;const a=$('#scA');a.innerHTML='<div class="card"><div class="skel"></div><div class="muted small">Scout is reading your chats…</div></div>';
   try{const r=await apiPost('scout/ask',{q,live:$('#scLive').checked});
    a.innerHTML='<div class="card"><h2>Answer <span class="muted small">'+esc(r.provider||'no AI')+' · '+r.sources.length+' messages read</span></h2>'+
    (r.answer?'<div class="answer">'+scMd(r.answer,r.sources)+'</div>':'<div class="muted">'+(r.aiError?'⚠️ AI not available ('+esc(r.aiError)+'). Here is what Scout found:':r.sources.length?'':'Nothing found in your chats for this. Try other words, or press 🔄 Sync now.')+'</div>')+'</div>'+
    (r.offers&&r.offers.length?'<div class="card"><h2>💸 Cheapest offers found</h2>'+scOffers(r.offers,r.mine)+'</div>':'')+
    (r.sources.length?'<div class="card"><h2>Sources</h2>'+r.sources.map((s)=>'<div class="msg"><b>['+s.n+']</b> '+scSrc(s)+(s.price!=null?' <span class="badge b-green">$'+s.price+'</span>':'')+'<div class="small">'+esc(s.text.slice(0,280))+'</div></div>').join('')+'</div>':'');
   }catch(e){a.innerHTML='<div class="card empty">'+esc(e.message)+'</div>';}};
  $('#scGo').onclick=run;$('#scQ').onkeydown=(e)=>{if(e.key==='Enter')run();};
  main.querySelectorAll('.chip').forEach((c)=>c.onclick=()=>{$('#scQ').value=c.textContent;run();});
  if(qs.get('q'))run();},
 async cheap(qs){const q=qs.get('q')||'';const b=$('#scBody');
  b.innerHTML='<div class="card"><h2>Cheapest price finder</h2><div class="filters"><input id="scC" placeholder="Product, e.g. chatgpt plus · gemini pro · canva" value="'+esc(q)+'"><select id="scD">'+[[7,'7 days'],[30,'30 days'],[90,'90 days']].map((d)=>'<option value="'+d[0]+'"'+(String(d[0])===(qs.get('d')||'30')?' selected':'')+'>'+d[1]+'</option>').join('')+'</select><button class="btn pri" id="scCg">Find</button></div>'+
  '<div class="chips">'+['chatgpt plus','chatgpt business','gemini pro','claude pro','perplexity','canva pro','capcut pro','netflix','spotify','youtube premium','grok','cursor'].map((x)=>'<button class="chip">'+x+'</button>').join('')+'</div><div id="scCr"></div></div>';
  const run=()=>go('scout?t=cheap&q='+encodeURIComponent($('#scC').value.trim())+'&d='+$('#scD').value);
  $('#scCg').onclick=run;$('#scC').onkeydown=(e)=>{if(e.key==='Enter')run();};main.querySelectorAll('.chip').forEach((c)=>c.onclick=()=>{$('#scC').value=c.textContent;run();});
  if(!q)return;$('#scCr').innerHTML='<div class="skel"></div>';const r=await api('scout/cheapest?q='+encodeURIComponent(q)+'&days='+(qs.get('d')||'30'));
  $('#scCr').innerHTML=r.offers.length?scOffers(r.offers,r.mine):'<div class="empty">No price found for “'+esc(q)+'” ('+r.scanned+' messages matched). Try fewer words.</div>';},
 async ideas(){const b=$('#scBody');b.innerHTML='<div class="skel"></div>';const d=await api('scout/insights');
  b.innerHTML='<div class="grid g2"><div class="card"><h2>💰 Opportunities</h2>'+(d.opportunities.length?d.opportunities.map((o)=>'<div class="msg">'+(o.kind==='missing'?'🆕 ':'💸 ')+esc(o.text)+' <a href="#scout?t=cheap&q='+encodeURIComponent(o.term)+'">see offers</a></div>').join(''):'<div class="muted">Nothing clear yet — more data after a few syncs.</div>')+'</div>'+
  '<div class="card"><h2>🆕 New names this week <span class="muted small">never seen before 3 days ago</span></h2>'+(d.fresh.length?d.fresh.map((w)=>'<div class="msg"><a href="#scout?t=ask&q='+encodeURIComponent('What is '+w.word+' and what price is it sold for?')+'"><b>'+esc(w.word)+'</b></a> <span class="muted small">'+w.n+' posts · '+w.chats+' chats</span></div>').join(''):'<div class="muted">—</div>')+'</div></div>'+
  '<div class="card"><h2>📈 Trending products <span class="muted small">last 3 days vs the 2 weeks before</span></h2>'+table([{t:'Product',f:(r)=>'<a href="#scout?t=cheap&q='+encodeURIComponent(r.term)+'"><b>'+esc(r.term)+'</b></a>'},{t:'Posts (3 d)',num:1,f:(r)=>num(r.recent)},{t:'Trend',num:1,f:(r)=>'<span class="'+(r.growth>0?'up':r.growth<0?'dn':'flat')+'">'+(r.growth>0?'+':'')+r.growth+'%</span>'},
   {t:'Cheapest seen',num:1,f:(r)=>r.from==null?'—':money(r.from)},{t:'You sell',num:1,f:(r)=>r.mine.length?money(Math.min(...r.mine.map((m)=>m.price))):'<span class="muted">not sold</span>'}],d.trending)+'</div>'+
  '<div class="card"><h2>🧭 New methods & ideas posted this week</h2>'+(d.methods.length?d.methods.map((m)=>'<div class="msg">'+scSrc(m)+'<div class="small">'+scHi(m.snip||String(m.text).slice(0,260))+'</div></div>').join(''):'<div class="muted">—</div>')+'</div>';},
 async search(qs){const b=$('#scBody');const q=qs.get('q')||'';const p=+qs.get('p')||0;
  b.innerHTML='<div class="card"><div class="filters"><input id="scS" placeholder="Search every message (any language)" value="'+esc(q)+'">'+
  '<select id="scTy"><option value="">All chats</option>'+['channel','group','bot','private'].map((t)=>'<option value="'+t+'"'+(qs.get('type')===t?' selected':'')+'>'+SC_T[t]+'</option>').join('')+'</select>'+
  '<select id="scDy">'+[[0,'Any time'],[1,'24 h'],[7,'7 days'],[30,'30 days']].map((d)=>'<option value="'+d[0]+'"'+(String(d[0])===(qs.get('days')||'0')?' selected':'')+'>'+d[1]+'</option>').join('')+'</select>'+
  '<select id="scSo">'+[['best','Best match'],['new','Newest'],['cheap','Cheapest']].map((d)=>'<option value="'+d[0]+'"'+(d[0]===(qs.get('sort')||'best')?' selected':'')+'>'+d[1]+'</option>').join('')+'</select>'+
  '<label class="chk"><input type="checkbox" id="scPr"'+(qs.get('priced')==='1'?' checked':'')+'> with a price</label><button class="btn pri" id="scSg">Search</button></div><div id="scSr"><div class="skel"></div></div></div>';
  const run=()=>go('scout?t=search&q='+encodeURIComponent($('#scS').value.trim())+'&type='+$('#scTy').value+'&days='+$('#scDy').value+'&sort='+$('#scSo').value+'&priced='+($('#scPr').checked?'1':'0'));
  $('#scSg').onclick=run;$('#scS').onkeydown=(e)=>{if(e.key==='Enter')run();};
  const r=await api('scout/search?q='+encodeURIComponent(q)+'&type='+(qs.get('type')||'')+'&days='+(qs.get('days')||'0')+'&sort='+(qs.get('sort')||'best')+'&priced='+(qs.get('priced')||'0')+'&p='+p);
  $('#scSr').innerHTML='<div class="muted small" style="margin:6px 0">'+num(r.total)+' message(s)</div>'+(r.rows.map((m)=>'<div class="msg">'+scSrc(m)+(m.price!=null?' <span class="badge b-green">$'+m.price+'</span>':'')+'<div class="small">'+scHi(m.snip||String(m.text).slice(0,300))+'</div></div>').join('')||'<div class="empty">Nothing found.</div>')+
  (r.total>(p+1)*40?'<button class="btn" onclick="go(location.hash.slice(1).replace(/&p=\\\\d+/,\\'\\')+\\'&p='+(p+1)+'\\')">More</button>':'');},
 async chats(){const b=$('#scBody');const d=await api('scout/chats');
  b.innerHTML='<div class="card"><h2>Chats Scout reads <span class="muted small">untick a chat to leave it out</span></h2>'+table([{t:'On',f:(r)=>'<input type="checkbox" class="scOn" data-id="'+esc(r.id)+'"'+(r.enabled?' checked':'')+'>'},{t:'Chat',f:(r)=>'<b>'+esc(r.title)+'</b>'+(r.username?' <span class="muted small">@'+esc(r.username)+'</span>':'')},{t:'Type',f:(r)=>SC_T[r.type]||esc(r.type)},
   {t:'Messages',num:1,f:(r)=>'<a href="#scout?t=search&chat='+encodeURIComponent(r.id)+'">'+num(r.msgs)+'</a>'},{t:'Last read',f:(r)=>when(r.last_sync)+(r.error?' <span class="badge b-red">'+esc(String(r.error).slice(0,30))+'</span>':'')}],d.chats)+'</div>';
  main.querySelectorAll('.scOn').forEach((c)=>c.onchange=()=>apiPost('scout/chat',{id:c.dataset.id,enabled:c.checked}));}};
function scOffers(list,mine){const myMin=(mine||[]).filter((m)=>m.price>0).reduce((a,m)=>a==null||m.price<a?m.price:a,null);
 return (mine&&mine.length?'<div class="muted small" style="margin-bottom:8px">Your shop: '+mine.map((m)=>esc(m.title)+' <b>'+money(m.price)+'</b>').join(' · ')+'</div>':'')+
 table([{t:'Price',num:1,f:(o)=>'<b>'+money(o.price)+'</b>'+(myMin!=null?'<div class="small '+(o.price<myMin?'up':'dn')+'">'+(o.price<myMin?'margin '+money(myMin-o.price):'above yours')+'</div>':'')},{t:'Offer',f:(o)=>'<span class="small">'+esc(o.line)+(o.next?' — '+esc(o.next):'')+'</span>'},{t:'Where',f:(o)=>scSrc(o)}],list);}
// ═══ V167.82 — the app (WhatsApp-style inbox, seats, orders, wallets, products, deposits, broadcast, settings) ═══
const IB={src:'support',list:[],tid:null,tlen:-1,poll:null,counts:{},filter:'all',q:'',quick:null,info:true};
const IB_T={support:['🎫','Support'],business:['💼','Private'],tg:['✈️','Telegram']};
const isPhone=()=>matchMedia('(max-width:760px)').matches;
function toast(t,bad){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';document.body.appendChild(el);}
 el.textContent=t;el.className='toast on'+(bad?' bad':'');clearTimeout(el._t);el._t=setTimeout(()=>el.className='toast',3200);}
async function act(btn,fn){const old=btn&&btn.innerHTML;if(btn){btn.disabled=true;btn.innerHTML='…';}
 try{return await fn();}catch(e){toast('⚠️ '+e.message,true);throw e;}finally{if(btn){btn.disabled=false;btn.innerHTML=old;}}}
const HUES=[211,145,25,280,340,190,48,0,260,160];
function avatar(name,size){const n=String(name||'?').replace(/^@/,'');const init=(n.match(/[\\p{L}\\p{N}]/gu)||['?']).slice(0,2).join('').toUpperCase();let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;
 return '<span class="av" style="width:'+(size||44)+'px;height:'+(size||44)+'px;font-size:'+Math.round((size||44)*0.38)+'px;background:hsl('+HUES[h%HUES.length]+',55%,52%)">'+esc(init)+'</span>';}
const tm=(s)=>{if(!s)return'';const d=new Date(s);if(isNaN(d))return'';const t=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});const n=new Date();
 if(d.toDateString()===n.toDateString())return t;const y=new Date(n-86400000);if(d.toDateString()===y.toDateString())return'Yesterday';
 return (n-d<6*86400000)?d.toLocaleDateString('en-GB',{weekday:'short'}):d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'2-digit'});};
const dayLabel=(d)=>{const n=new Date();if(d.toDateString()===n.toDateString())return'Today';if(d.toDateString()===new Date(n-86400000).toDateString())return'Yesterday';return d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});};
function linkify(s){return esc(s).replace(/(https?:\\/\\/[^\\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>').replace(/\\n/g,'<br>');}

PAGES.agent=async function(){
  main.innerHTML=''+
  '<div class="ph agph"><h1>🛰️ Live Agent</h1><div class="agctrl"><span class="agmode" id="agMode"></span><button class="btn agrun" id="agRun">▶ Run now</button></div></div>'+
  '<div class="agstats" id="agStats"></div>'+
  '<div class="agwrap">'+
    '<div id="agx"><canvas id="agCanvas"></canvas>'+
      '<div class="agleg"><span><i style="background:#4da3ff"></i>channel</span><span><i style="background:#36d39a"></i>group</span><span><i style="background:#c084fc"></i>bot</span><span><i style="background:#ff8a5b"></i>rival</span></div>'+
      '<div class="agtick" id="agTick"></div>'+
      '<div class="agmsg" id="agMsg" hidden></div>'+
      '<div class="agsel" id="agSel" hidden></div>'+
    '</div>'+
    '<aside class="agside">'+
      '<div class="agtabs"><button class="agtab on" data-t="posts">📣 Posts</button><button class="agtab" data-t="ideas">💡 Ideas</button><button class="agtab" data-t="feed">🕒 Activity</button></div>'+
      '<div class="agpanel" id="agPanel"></div>'+
    '</aside>'+
  '</div>'+
  '<style>'+
  '.agph{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.agctrl{display:flex;align-items:center;gap:10px}'+
  '.agmode{font-size:11.5px;padding:4px 10px;border-radius:20px;border:1px solid rgba(120,180,255,.3);color:#9cc8ff;background:rgba(20,40,70,.4)}'+
  '.btn.agrun{background:linear-gradient(135deg,#1da1ff,#7b5cff);border:none;color:#fff;box-shadow:0 4px 18px rgba(80,120,255,.45);font-weight:600}'+
  '.btn.agrun:hover{filter:brightness(1.1)}'+
  '.agstats{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-bottom:12px}'+
  '.agcard{position:relative;overflow:hidden;background:linear-gradient(160deg,rgba(18,32,58,.85),rgba(10,16,32,.85));border:1px solid rgba(120,180,255,.18);border-radius:16px;padding:12px 13px}'+
  '.agcard::after{content:"";position:absolute;inset:0;background:radial-gradient(80% 60% at 20% 0%,rgba(90,160,255,.14),transparent)}'+
  '.agcard b{display:block;font-size:24px;font-weight:700;color:#aee0ff;line-height:1.05;text-shadow:0 0 16px rgba(80,170,255,.55);position:relative}'+
  '.agcard span{font-size:10.5px;letter-spacing:.4px;text-transform:uppercase;opacity:.7;position:relative}'+
  '.agcard em{font-style:normal;font-size:11px;color:#6fe0a8;position:relative}'+
  '.agwrap{display:grid;grid-template-columns:1fr 330px;gap:12px;align-items:stretch}'+
  '#agx{position:relative;height:min(68vh,660px);border-radius:20px;overflow:hidden;background:radial-gradient(120% 90% at 50% 6%,#13244a 0%,#0a1328 45%,#05070f 100%);box-shadow:inset 0 0 140px rgba(0,0,0,.7),0 0 0 1px rgba(120,180,255,.12)}'+
  '#agCanvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:pointer}'+
  '.agleg{position:absolute;top:12px;inset-inline-end:12px;display:flex;gap:11px;flex-wrap:wrap;background:rgba(10,20,40,.5);border:1px solid rgba(120,180,255,.18);border-radius:12px;padding:7px 11px;font-size:11px;backdrop-filter:blur(7px)}'+
  '.agleg span{display:inline-flex;align-items:center;gap:5px;opacity:.85}.agleg i{width:9px;height:9px;border-radius:50%;box-shadow:0 0 8px currentColor}'+
  '.agtick{position:absolute;bottom:12px;inset-inline-start:14px;inset-inline-end:14px;font-size:13px;color:#cfe6ff;text-shadow:0 1px 5px #000;pointer-events:none}'+
  '.agmsg{position:absolute;inset-inline:0;bottom:46px;text-align:center;color:#ffd98a;font-size:13px;text-shadow:0 1px 4px #000}'+
  '.agsel{position:absolute;background:rgba(10,22,44,.95);border:1px solid rgba(120,180,255,.4);border-radius:12px;padding:9px 12px;font-size:12.5px;max-width:240px;pointer-events:none;transform:translate(-50%,-120%);box-shadow:0 8px 30px rgba(0,0,0,.5)}'+
  '.agsel b{color:#aee0ff}'+
  '.agside{display:flex;flex-direction:column;background:linear-gradient(160deg,rgba(14,26,50,.7),rgba(8,14,28,.7));border:1px solid rgba(120,180,255,.16);border-radius:20px;overflow:hidden}'+
  '.agtabs{display:flex;border-bottom:1px solid rgba(120,180,255,.14)}'+
  '.agtab{flex:1;background:none;border:none;color:#9fb6d8;padding:11px 6px;font-size:12.5px;cursor:pointer;border-bottom:2px solid transparent}'+
  '.agtab.on{color:#aee0ff;border-bottom-color:#1da1ff;background:rgba(29,161,255,.08)}'+
  '.agpanel{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:9px}'+
  '.agrow{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:9px 11px;font-size:12.5px;line-height:1.5}'+
  '.agrow .t{opacity:.55;font-size:11px}.agrow b{color:#bfe0ff}'+
  '.agnext{background:linear-gradient(135deg,rgba(29,161,255,.18),rgba(123,92,255,.14));border-color:rgba(120,180,255,.35)}'+'.agwarn{background:linear-gradient(135deg,rgba(255,180,60,.15),rgba(255,120,60,.1));border-color:rgba(255,190,90,.42)}'+
  '.agempty{opacity:.6;text-align:center;padding:24px 10px;font-size:12.5px}'+
  '@media(max-width:900px){.agwrap{grid-template-columns:1fr}.agside{height:300px}.agstats{grid-template-columns:repeat(3,1fr)}#agx{height:52vh}}'+
  '@media(max-width:560px){.agstats{grid-template-columns:repeat(2,1fr)}.agleg{display:none}}'+
  '</style>';
  var cv=$('#agCanvas'), ctx=cv.getContext('2d'), DPR=1, W=0, H=0;
  var nodes=[], stars=[], neb=[], scout=null, raf=null, data={}, tab='posts', sel=-1;
  var COL={channel:'#4da3ff',group:'#36d39a',bot:'#c084fc',competitor:'#ff8a5b'};
  function tick(s){var e=$('#agTick');if(e)e.textContent=s;}
  function fmtWhen(s){ if(!s) return '—'; var d=new Date(String(s).includes('T')?s:String(s).replace(' ','T')+'Z'); if(isNaN(d)) return esc(s); var diff=(d-Date.now())/1000; var ab=Math.abs(diff); var u=ab<3600?Math.round(ab/60)+'m':ab<86400?Math.round(ab/3600)+'h':Math.round(ab/86400)+'d'; return diff>=0?('in '+u):(u+' ago'); }
  function renderStats(){
    var s=data.stats||{}, r=data.results||{};
    var nx=r.next; var past=nx&&(new Date(String(nx.at).indexOf('T')>=0?nx.at:String(nx.at).replace(' ','T')+'Z')<Date.now()); var nextTxt=nx?(past?'⚠ overdue':fmtWhen(nx.at)):'—';
    var cards=[
      ['🛰️',s.chats||0,'Places explored',''],
      ['📣',(r.posts_total||0),'Posts published',(r.posts_7d?('+'+r.posts_7d+' this week'):'')],
      ['⏱️',nextTxt,'Next post',(r.next?esc(String(r.next.group||'').slice(0,16)):'')],
      ['💡',s.ideas||0,'Ideas found',''],
      ['💰',s.prices||0,'Prices tracked',''],
      ['🧠',s.memories||0,'Info stored','']
    ];
    $('#agStats').innerHTML=cards.map(function(c){return '<div class="agcard"><b>'+c[0]+' '+c[1]+'</b><span>'+c[2]+'</span>'+(c[3]?'<br><em>'+c[3]+'</em>':'')+'</div>';}).join('');
    var m=$('#agMode'); if(m){ var a=data.agent||{}; m.textContent=a.on?('🟢 autopilot'+(a.promo?' · posting':'')+(a.research?' · researching':'')):'⚪ autopilot off'; }
  }
  function renderPanel(){
    var el=$('#agPanel'); if(!el) return; var r=data.results||{};
    if(tab==='posts'){
      var h='';
      if((r.queued||0)>0&&(r.groups_auto||0)<(r.groups_total||0)) h+='<div class="agrow agwarn"><b>⚡ '+(r.overdue||r.queued||0)+' posts waiting for your OK.</b><br>Dodo will send them <b>safely — about one every few minutes</b>, never all at once.<br><button class="btn agrun" id="agAuto" style="margin-top:8px">Enable auto-posting</button></div>';
      if(r.next) h+='<div class="agrow agnext"><div class="t">⏭ NEXT POST · '+fmtWhen(r.next.at)+(r.next.group?(' · '+esc(r.next.group)):'')+'</div>'+esc(r.next.preview||'')+'</div>';
      h+='<div class="agrow"><b>'+(r.posts_total||0)+'</b> posts published · <b>'+(r.queued||0)+'</b> queued</div>';
      var rec=r.recent||[];
      h+=rec.length?rec.map(function(p){return '<div class="agrow"><div class="t">'+esc(p.group||'')+' · '+fmtWhen(p.at)+'</div>'+esc(p.text||'')+'</div>';}).join(''):'<div class="agempty">No posts sent yet. Turn on auto-posting.</div>';
      el.innerHTML=h; var ab=document.getElementById('agAuto'); if(ab) ab.onclick=async function(){ ab.disabled=true; ab.textContent='…'; try{ var rr=await apiPost('agent/autopost'); if(typeof toast==='function') toast('✅ Scheduled '+(rr.scheduled||0)+' posts · ~1 every '+(rr.gap_min||8)+' min'+(rr.dropped?(' · '+rr.dropped+' old skipped'):'')); }catch(_){}
        setTimeout(function(){ api('agent/map').then(applyData).catch(function(){}); },1600); };
    } else if(tab==='ideas'){
      var ideas=data.ideas||[];
      el.innerHTML=ideas.length?ideas.map(function(i){return '<div class="agrow"><b>'+esc(i.title||'')+'</b>'+(i.area?('<div class="t">'+esc(i.area)+(i.status?(' · '+esc(i.status)):'')+'</div>'):'')+'</div>';}).join(''):'<div class="agempty">No ideas yet — the research shift gathers these.</div>';
    } else {
      var ev=data.events||[];
      el.innerHTML=ev.length?ev.map(function(e){return '<div class="agrow"><div class="t">'+esc(String(e.at||'').replace('T',' ').slice(5,16))+'</div>'+esc(e.text||'')+'</div>';}).join(''):'<div class="agempty">No activity logged yet.</div>';
    }
  }
  function applyData(d){
    if(d) data=d; renderStats(); renderPanel();
    var msg=$('#agMsg');
    if(!((data.places||[]).length)){ if(msg){ msg.hidden=false; msg.textContent=(data.agent&&data.agent.linked)?'No groups discovered yet — turn on the research shift.':'Link Telegram (Dodo AI → Live work) so the agent can explore.'; } }
    else if(msg){ msg.hidden=true; }
    layout();
  }
  function layout(){
    if(!W) return; var cx=W/2, cy=H/2, mn=Math.min(W,H);
    var places=((data&&data.places)||[]).concat(((data&&data.watch)||[]).map(function(x){return {name:x.name,type:'competitor',msgs:0};}));
    var ghost=false;
    if(!places.length){ ghost=true; places=[{type:'channel'},{type:'group'},{type:'bot'},{type:'channel'},{type:'competitor'},{type:'group'},{type:'channel'},{type:'bot'}]; }
    places=places.slice(0,44);
    var rings=[[0.15,5],[0.26,9],[0.37,14],[0.47,18],[0.56,22]], idx=0; nodes=[];
    for(var ri=0;ri<rings.length;ri++){ var rr=rings[ri][0], cap=rings[ri][1], take=Math.min(cap, places.length-idx); if(take<=0) break;
      for(var k=0;k<take;k++){ var ang=(k/take)*Math.PI*2 + ri*0.7; nodes.push({name:places[idx].name||'',type:places[idx].type||'channel',msgs:places[idx].msgs||0,ghost:ghost,ang:ang,spd:(0.02+ri*0.005)*(ri%2?1:-1),orb:rr*mn*0.95,pulse:0,hit:0,x:cx,y:cy}); idx++; }
      if(idx>=places.length) break; }
    stars=[]; var ns=Math.round((W*H)/8000);
    for(var i=0;i<ns;i++) stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.3+0.2,tw:Math.random()*6.28,sp:0.4+Math.random()*1.6});
    neb=[]; for(var b=0;b<4;b++) neb.push({x:Math.random()*W,y:Math.random()*H,r:mn*(0.25+Math.random()*0.3),h:['#1b3a6b','#2a1f5c','#13405a','#3a1f52'][b]});
  }
  function resize(){ var rc=cv.parentElement.getBoundingClientRect(); W=rc.width; H=rc.height; DPR=Math.min(2,window.devicePixelRatio||1); cv.width=W*DPR; cv.height=H*DPR; ctx.setTransform(DPR,0,0,DPR,0,0); layout(); }
  var ease=function(t){return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;};
  function pickNext(){ if(!nodes.length) return; var i=Math.floor(Math.random()*nodes.length); scout={i:i,t:0}; var nn=nodes[i]; if(nn&&!nn.ghost) tick('🔎 Scanning: '+String(nn.name||'').slice(0,46)); }
  function draw(ts){
    if(route().page!=='agent'){ raf=null; return; }
    var cx=W/2, cy=H/2, T=ts/1000;
    ctx.clearRect(0,0,W,H);
    // nebula
    for(var b=0;b<neb.length;b++){ var nb=neb[b]; var dx=Math.sin(T*0.1+b)*20, dy=Math.cos(T*0.08+b)*20; var g=ctx.createRadialGradient(nb.x+dx,nb.y+dy,0,nb.x+dx,nb.y+dy,nb.r); g.addColorStop(0,nb.h+'55'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
    // stars
    for(var i=0;i<stars.length;i++){ var st=stars[i]; ctx.globalAlpha=0.3+0.5*Math.sin(st.tw+T*st.sp); ctx.fillStyle='#d6e8ff'; ctx.beginPath(); ctx.arc(st.x,st.y,st.r,0,7); ctx.fill(); }
    ctx.globalAlpha=1;
    // orbit rings
    var seen={}; for(var j=0;j<nodes.length;j++){ var o=Math.round(nodes[j].orb); if(seen[o])continue; seen[o]=1; ctx.strokeStyle='rgba(120,170,230,0.06)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(cx,cy,nodes[j].orb,0,7); ctx.stroke(); }
    // planets
    for(var p=0;p<nodes.length;p++){ var nd=nodes[p]; nd.ang+=nd.spd*0.01; nd.x=cx+Math.cos(nd.ang)*nd.orb; nd.y=cy+Math.sin(nd.ang)*nd.orb; if(nd.pulse>0) nd.pulse-=0.012;
      var c=nd.ghost?'#2b3a52':(COL[nd.type]||'#4da3ff'); var rad=nd.ghost?3:(5+Math.min(7,(nd.msgs||0)/35));
      if(nd.pulse>0){ ctx.fillStyle='rgba(150,210,255,'+(0.22*nd.pulse)+')'; ctx.beginPath(); ctx.arc(nd.x,nd.y,rad+6+13*nd.pulse,0,7); ctx.fill(); }
      if(p===sel){ ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(nd.x,nd.y,rad+6,0,7); ctx.stroke(); }
      var gg=ctx.createRadialGradient(nd.x,nd.y,0,nd.x,nd.y,rad+5); gg.addColorStop(0,c); gg.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(nd.x,nd.y,rad+5,0,7); ctx.fill();
      ctx.fillStyle=c; ctx.beginPath(); ctx.arc(nd.x,nd.y,rad,0,7); ctx.fill();
      if(!nd.ghost&&rad>=6){ ctx.fillStyle='rgba(224,238,255,.8)'; ctx.font='11px system-ui,sans-serif'; ctx.textAlign='center'; ctx.fillText(String(nd.name||'').slice(0,15),nd.x,nd.y-rad-6); }
    }
    // probe
    if(!scout) pickNext();
    var ax=cx, ay=cy;
    if(scout){ var n2=nodes[scout.i]; if(n2){ scout.t+=0.02; var go=Math.min(1,scout.t), back=Math.max(0,scout.t-1);
      if(scout.t<1){ ax=cx+(n2.x-cx)*ease(go); ay=cy+(n2.y-cy)*ease(go); }
      else { if(!n2.hit){ n2.hit=1; n2.pulse=1; } ax=n2.x+(cx-n2.x)*ease(back); ay=n2.y+(cy-n2.y)*ease(back); }
      if(scout.t>=2){ if(nodes[scout.i]) nodes[scout.i].hit=0; scout=null; }
    } }
    ctx.strokeStyle='rgba(150,220,255,.5)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(ax,ay); ctx.stroke();
    // rotating halo
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(T*0.5); ctx.strokeStyle='rgba(120,190,255,.35)'; ctx.lineWidth=2; ctx.setLineDash([6,10]); ctx.beginPath(); ctx.arc(0,0,30,0,7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    // core
    var pulse=1+0.09*Math.sin(T*2.1);
    var cg=ctx.createRadialGradient(cx,cy,0,cx,cy,44*pulse); cg.addColorStop(0,'rgba(90,185,255,.55)'); cg.addColorStop(1,'rgba(90,185,255,0)'); ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(cx,cy,44*pulse,0,7); ctx.fill();
    ctx.fillStyle='#1da1ff'; ctx.beginPath(); ctx.arc(cx,cy,16,0,7); ctx.fill();
    ctx.fillStyle='#eaf6ff'; ctx.font='bold 12px system-ui'; ctx.textAlign='center'; ctx.fillText('Dodo',cx,cy+4);
    ctx.fillStyle='#9fe6ff'; ctx.beginPath(); ctx.arc(ax,ay,5,0,7); ctx.fill();
    raf=requestAnimationFrame(draw);
  }
  cv.onclick=function(ev){ var rc=cv.getBoundingClientRect(); var mx=ev.clientX-rc.left, my=ev.clientY-rc.top; var best=-1,bd=1e9;
    for(var i=0;i<nodes.length;i++){ if(nodes[i].ghost)continue; var dx=nodes[i].x-mx,dy=nodes[i].y-my,d=dx*dx+dy*dy; if(d<bd){bd=d;best=i;} }
    var se=$('#agSel');
    if(best>=0&&bd<900){ sel=best; var n=nodes[best]; if(se){ se.hidden=false; se.style.left=n.x+'px'; se.style.top=n.y+'px'; se.innerHTML='<b>'+esc(n.name||'')+'</b><br>'+esc(n.type)+' · '+(n.msgs||0)+' msgs indexed'; } }
    else { sel=-1; if(se) se.hidden=true; }
  };
  document.querySelectorAll('.agtab').forEach(function(b){ b.onclick=function(){ document.querySelectorAll('.agtab').forEach(function(x){x.classList.remove('on');}); b.classList.add('on'); tab=b.dataset.t; renderPanel(); }; });
  var rb=$('#agRun'); if(rb) rb.onclick=async function(){ rb.disabled=true; var o=rb.textContent; rb.textContent='⏳ running…'; try{ await apiPost('agent/run'); }catch(_){}
    setTimeout(function(){ rb.disabled=false; rb.textContent=o; api('agent/map').then(applyData).catch(function(){}); },3500); };
  try{ applyData(await api('agent/map')); }catch(e){ applyData({}); }
  resize(); window.addEventListener('resize',resize);
  if(raf) cancelAnimationFrame(raf); raf=requestAnimationFrame(draw);
  var poll=setInterval(function(){ if(route().page!=='agent'){ clearInterval(poll); return; } api('agent/map').then(applyData).catch(function(){}); },15000);
};

PAGES.support=async()=>go('inbox?src=support');
PAGES.inbox=async function(qs){const src=qs.get('src')||IB.src;IB.src=src;const id=qs.get('id')||'';
 if(!id)document.body.classList.remove('chat-open');
 main.innerHTML='<div class="ib'+(id?' open':'')+(IB.info&&!isPhone()?' info':'')+'"><div class="ibl"><div class="ibl-h"><div class="ibl-t"><b>Chats</b>'+
  ('Notification' in window&&Notification.permission==='default'?'<button class="ic" id="ibNotif" title="Alerts on this device">🔔</button>':'')+'<button class="ic" onclick="go(\\'settings#quick\\')" title="Quick replies">⚡</button></div>'+
  '<div class="seg">'+Object.keys(IB_T).map((k)=>'<button class="'+(k===src?'on':'')+'" onclick="IB.tid=null;go(\\'inbox?src='+k+'\\')">'+IB_T[k][0]+' '+IB_T[k][1]+(IB.counts[k]?' <b>'+IB.counts[k]+'</b>':'')+'</button>').join('')+'</div>'+
  '<div class="srch"><input id="ibs" placeholder="Search or start a chat" value="'+esc(IB.q)+'"></div>'+
  '<div class="flt">'+[['all','All'],['unread','Unread'],['waiting','Waiting']].map((f)=>'<button class="'+(IB.filter===f[0]?'on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>').join('')+'</div></div>'+
  '<div class="ibl-b" id="ibl"><div class="skel" style="margin:12px;height:60px"></div><div class="skel" style="margin:12px;height:60px"></div></div></div>'+
  '<div class="ibt" id="ibt">'+(id?'':'<div class="ib-empty"><div style="font-size:54px">💬</div><b>Dodo Inbox</b><span>Support, private chats and your Telegram — all in one place.<br>Pick a conversation.</span></div>')+'</div>'+
  '<aside class="ibi" id="ibi"></aside></div>';
 const nb=$('#ibNotif');if(nb)nb.onclick=()=>Notification.requestPermission().then(()=>nb.remove());
 $('#ibs').oninput=(e)=>{IB.q=e.target.value;ibRender();};
 main.querySelectorAll('.flt button').forEach((b)=>b.onclick=()=>{IB.filter=b.dataset.f;main.querySelectorAll('.flt button').forEach((x)=>x.classList.toggle('on',x===b));ibRender();});
 await ibList();if(id)await ibOpen(id);
 clearInterval(IB.poll);IB.poll=setInterval(()=>{if(route().page!=='inbox'){clearInterval(IB.poll);document.body.classList.remove('chat-open');return;}if(document.hidden)return;ibList(true).catch(()=>{});if(IB.tid)ibOpen(IB.tid,true).catch(()=>{});},6000);};
async function ibList(){let d;try{d=await api('inbox/list?src='+IB.src);}catch(e){const el=$('#ibl');if(el)el.innerHTML='<div class="empty">'+esc(e.message)+'</div>';return;}
 IB.list=d.chats;IB.avail=d;ibRender();}
function ibRender(){const el=$('#ibl');if(!el)return;const d=IB.avail||{chats:[]};
 if(d.available===false&&IB.src!=='tg'){el.innerHTML='<div class="empty">'+(IB.src==='business'?'Telegram Business is not connected to the private-chats bot.':'The support bot is not running.')+'</div>';return;}
 const q=IB.q.toLowerCase();
 const rows=IB.list.filter((c)=>(!q||String(c.who).toLowerCase().includes(q)||String(c.last_message||'').toLowerCase().includes(q))&&(IB.filter==='all'||(IB.filter==='unread'?c.unread>0:(c.unread>0||c.state==='waiting'||c.state==='new'))));
 el.innerHTML=(d.note&&!IB.list.length?'<div class="muted small" style="padding:14px">'+esc(d.note)+'</div>':'')+(rows.map((c)=>'<div class="ci'+(String(c.id)===String(IB.tid)?' on':'')+(c.unread?' un':'')+'" data-id="'+esc(c.id)+'">'+avatar(c.who)+
  '<div class="cb"><div class="ci1"><b>'+esc(c.who)+'</b><span class="tm">'+tm(c.last_at)+'</span></div>'+
  '<div class="ci2"><span>'+(c.last_out?'<i class="tk">✓✓</i> ':'')+esc(String(c.last_message||'').slice(0,90))+'</span>'+(c.unread?'<em>'+c.unread+'</em>':c.state==='waiting'?'<em class="w" title="waiting for your answer">!</em>':'')+'</div></div></div>').join('')||'<div class="empty">'+(IB.list.length?'Nothing matches.':'No conversation yet.')+'</div>');
 el.querySelectorAll('.ci').forEach((c)=>c.onclick=()=>go('inbox?src='+IB.src+'&id='+encodeURIComponent(c.dataset.id)));}
async function copyImg(url,btn){try{const r=await fetch(url);let b=await r.blob();try{if(b.type!=='image/png'&&window.createImageBitmap){const im=await createImageBitmap(b);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);b=await new Promise((ok)=>c.toBlob(ok,'image/png'));}}catch(_){}
 await navigator.clipboard.write([new ClipboardItem({[b.type]:b})]);if(btn){const o=btn.textContent;btn.textContent='✓';setTimeout(()=>btn.textContent=o,1200);}toast('🖼 Image copied');}
 catch(e){try{await navigator.clipboard.writeText(location.origin+url);toast('Link copied (image copy not supported here)');}catch(_){toast('Could not copy — use ⬇',true);}}}
function imgOpen(src){const o=document.createElement('div');o.className='imgov';const im=document.createElement('img');im.src=src;const bar=document.createElement('div');bar.className='imgb';const cp=document.createElement('button');cp.textContent='⧉ Copy';cp.onclick=()=>copyImg(src,cp);const dl=document.createElement('a');dl.href=src;dl.download='';dl.textContent='⬇ Download';const cl=document.createElement('button');cl.textContent='✕';cl.onclick=()=>o.remove();bar.append(cp,dl,cl);o.append(im,bar);o.onclick=(e)=>{if(e.target===o)o.remove();};document.body.appendChild(o);}
if(!window.__imgDeleg){window.__imgDeleg=1;document.addEventListener('click',(e)=>{const c=e.target.closest&&e.target.closest('[data-cpy]');if(c){e.preventDefault();copyImg(c.getAttribute('data-cpy'),c);return;}const p=e.target.closest&&e.target.closest('img.pic[data-full]');if(p){imgOpen(p.getAttribute('data-full'));}});}
var PICFAIL='<div class="doc">📷 Photo<span class="muted small"> · could not be loaded — open it in Telegram</span></div>';
function mediaHtml(m,id){if(!m.media)return'';if(m.media==='old'||m.old)return'<div class="doc">'+({photo:'📷 Photo',video:'🎬 Video',voice:'🎤 Voice message',audio:'🎵 Audio',file:'📎 File',document:'📎 File',sticker:'🙂 Sticker'}[m.kind]||'📎 Attachment')+'<span class="muted small"> · from before the update — open it in Telegram</span></div>';
 const u='/admin/api/inbox/media?src='+IB.src+'&id='+encodeURIComponent(id)+'&mid='+m.mid;
 if(m.media==='photo')return'<div class="picw"><img class="pic" loading="lazy" src="'+u+'" alt="photo" data-full="'+u+'" onerror="this.parentNode.outerHTML=PICFAIL"><div class="picbar"><button title="Copy image" data-cpy="'+u+'">⧉</button><a title="Download" href="'+u+'" download>⬇</a><a title="Open" href="'+u+'" target="_blank" rel="noopener">↗</a></div></div>';
 if(m.media==='sticker')return'<img class="stk" loading="lazy" src="'+u+'" alt="sticker">';
 if(m.media==='voice'||m.media==='audio')return'<audio class="aud" controls preload="none" src="'+u+'"></audio>'+(m.media==='audio'&&m.fname?'<div class="muted small">🎵 '+esc(m.fname)+'</div>':'');
 if(m.media==='video')return'<video class="vid" controls playsinline preload="metadata" src="'+u+'"></video>';
 return'<a class="doc" href="'+u+'" target="_blank" rel="noopener">📎 '+esc(m.fname||'file')+' <span class="muted small">download</span></a>';}
async function ibOpen(id,quiet){IB.tid=id;const el=$('#ibt');if(!el)return;let t;
 try{t=await api('inbox/thread?src='+IB.src+'&id='+encodeURIComponent(id));}catch(e){if(!quiet)el.innerHTML='<div class="ib-empty">'+esc(e.message)+'</div>';return;}
 if(quiet&&t.messages.length===IB.tlen)return;
 const m0=$('#ibm');const atBottom=!m0||m0.scrollHeight-m0.scrollTop-m0.clientHeight<80;
 const keep=$('#ibTx')?$('#ibTx').value:'';IB.tlen=t.messages.length;
 if(IB.src==='tg'&&!quiet)apiPost('inbox/read',{src:'tg',id}).catch(()=>{});
 document.body.classList.add('chat-open');$('.ib')&&$('.ib').classList.add('open');
 const chat=IB.list.find((c)=>String(c.id)===String(id))||{};const p=t.person;
 let day='';const msgs=t.messages.map((m)=>{const d=new Date(m.at);const k=d.toDateString();const sep=k!==day?'<div class="day"><span>'+dayLabel(d)+'</span></div>':'';day=k;
  return sep+'<div class="bub '+(m.mine?'mine':'them')+(m.media==='photo'&&!m.text?' ph':'')+(m.media==='sticker'?' st':'')+'">'+(m.from?'<div class="fr">'+esc(m.from)+'</div>':'')+mediaHtml(m,id)+(m.text?'<div class="tx">'+linkify(m.text)+'</div>':'')+
  '<span class="mt">'+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})+(m.mine?' <i class="tk">✓✓</i>':'')+'</span></div>';}).join('');
 const canFiles=true;
 el.innerHTML='<div class="ibh"><button class="ic back" onclick="IB.tid=null;go(\\'inbox?src='+IB.src+'\\')">←</button>'+avatar(t.who,40)+'<div class="hn" id="ibHn"><b>'+esc(t.who)+'</b><span>'+
  (p?'💼 '+money(p.balance!=null?p.balance:p.wallet)+(p.orders_count!=null?' · '+p.orders_count+' orders':''):IB_T[IB.src][0]+' '+IB_T[IB.src][1])+'</span></div>'+
  '<button class="ic" id="ibInfoB" title="Customer info">ⓘ</button></div>'+
  '<div class="ibm" id="ibm">'+msgs+'</div>'+
  (IB.src==='business'&&chat.can_reply===false?'<div class="warn">⏳ Telegram allows answering this private chat only within 24 h of their last message.</div>':'')+
  '<div id="ibFix"></div><div id="ibQ" class="qr"></div>'+
  '<div class="ibc">'+(canFiles?'<label class="ic att" title="Photo or file">📎<input type="file" id="ibFile" hidden></label>':'')+
  '<button class="ic" id="ibQB" title="Quick replies (or type /)">⚡</button><textarea id="ibTx" rows="1" placeholder="Message"></textarea>'+
  (IB.src!=='tg'?'<button class="ic" id="ibAI" title="Dodo AI: read the chat, check the customer, draft the answer">🧠</button>':'')+'<button class="ic" id="ibImp" title="Smart reply">✍️</button><button class="send" id="ibSend" title="Send (Enter on PC)">➤</button></div>';
 const m=$('#ibm');if(atBottom||!quiet)m.scrollTop=m.scrollHeight;m.querySelectorAll('img.pic').forEach((i)=>i.onload=()=>{if(atBottom||!quiet)m.scrollTop=m.scrollHeight;});
 const tx=$('#ibTx');tx.value=keep;const grow=()=>{tx.style.height='auto';tx.style.height=Math.min(140,tx.scrollHeight)+'px';};grow();
 const last=[...t.messages].reverse().find((x)=>!x.mine&&x.text);
 const send=async(text)=>{const v=(text!=null?text:tx.value).trim();if(!v)return;await act($('#ibSend'),()=>apiPost('inbox/send',{src:IB.src,id,text:v}));tx.value='';grow();$('#ibFix').innerHTML='';IB.tlen=-1;await ibOpen(id,true);ibList();};
 $('#ibSend').onclick=()=>send();
 tx.onkeydown=(e)=>{if(e.key==='Enter'&&!e.shiftKey&&!isPhone()){e.preventDefault();send();}};
 tx.oninput=()=>{grow();const v=tx.value;if(v.startsWith('/'))showQuick(v.slice(1));else $('#ibQ').innerHTML='';};
 $('#ibQB').onclick=()=>$('#ibQ').innerHTML?($('#ibQ').innerHTML=''):showQuick('');
 const f=$('#ibFile');if(f)f.onchange=async()=>{const file=f.files[0];if(!file)return;if(file.size>20*1024*1024)return toast('Max 20 MB',true);
  const cap=tx.value.trim();if(!confirm('Send '+file.name+(cap?' with the text as caption':'')+'?'))return;
  await act($('#ibSend'),async()=>{const r=await fetch('/admin/api/inbox/file?src='+IB.src+'&id='+encodeURIComponent(id)+'&name='+encodeURIComponent(file.name)+'&caption='+encodeURIComponent(cap),{method:'POST',credentials:'same-origin',headers:{'Content-Type':file.type||'application/octet-stream','X-Idle':'0'},body:file});
   const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('HTTP '+r.status));});tx.value='';f.value='';toast('✅ Sent');IB.tlen=-1;ibOpen(id,true);};
 $('#ibImp').onclick=async()=>{const v=tx.value.trim();if(!v)return toast('Write your reply first, then ✍️ makes it better');const r=await act($('#ibImp'),()=>apiPost('inbox/improve',{text:v,context:last?last.text:''}));
  $('#ibFix').innerHTML='<div class="fix"><div class="fh">✍️ '+(r.ai?'Smart reply · '+esc(r.provider):r.grammar?'Grammar check':'Spelling fix')+(r.note&&!r.ai?' <span class="muted">· '+esc(r.note)+'</span>':'')+'<button class="x" id="fxX">✕</button></div>'+
  '<div class="fx" data-t="1">'+esc(r.fixed)+'</div>'+(r.alt?'<div class="fx alt" data-t="2">'+esc(r.alt)+'</div>':'')+'<div class="muted small">Tap a version to send it · long-press / right-click to edit</div></div>';
  $('#fxX').onclick=()=>$('#ibFix').innerHTML='';
  $('#ibFix').querySelectorAll('.fx').forEach((x)=>{const val=x.dataset.t==='1'?r.fixed:r.alt;x.onclick=()=>send(val);x.oncontextmenu=(e)=>{e.preventDefault();tx.value=val;grow();$('#ibFix').innerHTML='';tx.focus();};});};
 const aiB=$('#ibAI');if(aiB)aiB.onclick=async()=>{$('#ibFix').innerHTML='<div class="fix"><div class="fh">🧠 Dodo AI is reading the chat and checking the customer…</div></div>';
  let r;try{r=await act(aiB,()=>apiPost(IB.src==='business'?'ai/business/suggest':'ai/support/suggest',IB.src==='business'?{chat:id}:{user:id}));}catch(e){$('#ibFix').innerHTML='';return;}
  const txt=String(r.text||'').trim();if(!txt){$('#ibFix').innerHTML='';return toast('No suggestion',true);}
  $('#ibFix').innerHTML='<div class="fix ai"><div class="fh">🧠 Dodo AI suggests'+(r.suspicious?' <span class="pill p-red">⚠️ suspicious</span>':'')+'<button class="x" id="fxX">✕</button></div><div class="fx" id="aiT">'+esc(txt)+'</div>'+
   '<div class="row"><button class="btn pri" id="aiOk">✅ Send</button><button class="btn" id="aiEd">✏️ Edit</button><button class="btn" id="aiNo">✕ Reject</button></div></div>';
  $('#fxX').onclick=$('#aiNo').onclick=()=>{$('#ibFix').innerHTML='';toast('Rejected — tell Dodo AI why in the AI page so it learns');};
  $('#aiOk').onclick=()=>send(txt);$('#aiEd').onclick=()=>{tx.value=txt;grow();$('#ibFix').innerHTML='';tx.focus();};};
 $('#ibInfoB').onclick=()=>{if(isPhone())return infoSheet(id);IB.info=!IB.info;$('.ib').classList.toggle('info',IB.info);if(IB.info)ibInfo(id);};
 $('#ibHn').onclick=()=>{if(isPhone())infoSheet(id);};
 if(!quiet&&!isPhone())tx.focus();
 document.querySelectorAll('.ci').forEach((c)=>c.classList.toggle('on',c.dataset.id===String(id)));
 if(!quiet&&IB.info&&!isPhone())ibInfo(id);}
async function showQuick(f){if(!IB.quick){try{IB.quick=(await api('quick')).list;}catch(_){IB.quick=[];}}
 const box=$('#ibQ');if(!box)return;const k=f.toLowerCase();const list=IB.quick.filter((x)=>!k||x.k.toLowerCase().includes(k)||x.t.toLowerCase().includes(k)).slice(0,8);
 box.innerHTML=list.length?list.map((x,i)=>'<div class="qi" data-i="'+IB.quick.indexOf(x)+'"><b>/'+esc(x.k||('reply'+(i+1)))+'</b><span>'+esc(x.t.slice(0,120))+'</span></div>').join(''):'<div class="qi"><span class="muted">No quick reply yet — add them in ⚙️ Settings → Quick replies.</span></div>';
 box.querySelectorAll('.qi[data-i]').forEach((q)=>q.onclick=()=>{const tx=$('#ibTx');tx.value=IB.quick[q.dataset.i].t;tx.dispatchEvent(new Event('input'));box.innerHTML='';tx.focus();});}
function personHtml(p,id){if(!p||!p.known)return'<div class="muted" style="padding:16px">Not a shop customer (no account in the bot).</div>';
 return '<div class="pi-h">'+avatar(p.username||p.first_name,72)+'<b>'+(p.username?'@'+esc(p.username):esc(p.first_name||p.id))+'</b><span class="muted small">'+p.id+(p.language?' · '+esc(p.language):'')+'</span></div>'+
 '<div class="pi-k"><div><span>Wallet</span><b>'+money(p.balance)+'</b></div><div><span>Orders</span><b>'+p.orders_count+'</b></div><div><span>Spent</span><b>'+money(p.spent)+'</b></div></div>'+
 '<div class="pi-a"><button class="btn" onclick="customerDrawer('+p.id+')">💰 Wallet</button><button class="btn" onclick="customerDrawer('+p.id+').then(()=>$(\\'#cwMs\\')&&$(\\'#cwMs\\').click())">🔎 Money</button></div>'+
 (p.seats.length?'<h4>🤖 ChatGPT seats</h4>'+p.seats.map((s)=>'<div class="pi-r" onclick="seatDrawer('+s.order_id+')"><span><b>#'+s.order_id+'</b> '+esc(s.email)+'</span><span>'+badge(s.status)+' <span class="muted small">→ '+esc(s.end_date)+'</span></span></div>').join(''):'')+
 '<h4>📦 Last orders</h4>'+(p.orders.map((o)=>'<div class="pi-r" onclick="orderDrawer('+o.id+')"><span><b>#'+o.id+'</b> '+esc(String(o.title||'').slice(0,34))+'</span><span>'+badge(o.status)+' '+money(o.total_price)+'</span></div>').join('')||'<div class="muted small">none</div>');}
async function ibInfo(id){const el=$('#ibi');if(!el)return;if(IB.src==='tg'){el.innerHTML='<div class="muted" style="padding:16px">Telegram chat — open Customers to look someone up.</div>';return;}
 el.innerHTML='<div class="skel" style="margin:16px"></div>';try{const p=await api('inbox/person?id='+encodeURIComponent(id));el.innerHTML='<div class="ibi-h"><b>Info</b><button class="ic" onclick="IB.info=false;$(\\'.ib\\').classList.remove(\\'info\\')">✕</button></div>'+personHtml(p,id);}catch(e){el.innerHTML='<div class="empty">'+esc(e.message)+'</div>';}}
async function infoSheet(id){if(IB.src==='tg')return toast('Telegram chat — no shop account linked');const p=await api('inbox/person?id='+encodeURIComponent(id));drawer('Info',personHtml(p,id));}

// ── counts, menu badges, alerts ──
let lastTotal=null;
async function pollCounts(){try{const c=await api('inbox/counts');IB.counts=c;const total=(c.support||0)+(c.business||0)+(c.tg||0);
 navCounts=Object.assign({},navCounts,{inbox:total||'',chatgpt:c.seats||''});renderNav(navCounts);renderTabbar();
 document.title=(total?'('+total+') ':'')+document.title.replace(/^\\(\\d+\\)\\s*/,'');
 if(lastTotal!=null&&total>lastTotal&&'Notification' in window&&Notification.permission==='granted'&&(document.hidden||route().page!=='inbox')){try{new Notification('💬 New message',{body:'Support '+(c.support||0)+' · Private '+(c.business||0)+' · Telegram '+(c.tg||0),tag:'inbox',renotify:true,icon:'/admin/icon/admin-192.png'});}catch(_){}}
 lastTotal=total;}catch(_){}}
setInterval(pollCounts,15000);setTimeout(pollCounts,1200);
const TABS=[['inbox','💬','Chats'],['ai','🧠','AI'],['chatgpt','🤖','Seats'],['orders','📥','Orders'],['more','☰','More']];
function renderTabbar(){let tb=$('#tabbar');if(!tb){tb=document.createElement('div');tb.id='tabbar';tb.className='tabbar';document.body.appendChild(tb);}
 const {page}=route();tb.innerHTML=TABS.map((t)=>'<a href="'+(t[0]==='more'?'javascript:void 0':'#'+t[0])+'" data-t="'+t[0]+'" class="'+(page===t[0]?'on':'')+'"><span>'+t[1]+(navCounts[t[0]]?'<b>'+navCounts[t[0]]+'</b>':'')+'</span>'+t[2]+'</a>').join('');
 tb.querySelector('[data-t=more]').onclick=()=>moreSheet();}
window.addEventListener('hashchange',()=>{renderTabbar();if(route().page!=='inbox')document.body.classList.remove('chat-open');});

// ── 🤖 seats ──
async function seatDrawer(orderId){let s;try{s=await api('seat/'+orderId);}catch(e){return toast('⚠️ '+e.message,true);}
 drawer('🤖 Seat · #'+s.orderId,'<div class="hero">'+avatar(s.email,52)+'<div><b>'+esc(s.email)+'</b><div>'+badge(s.status)+(s.held?' <span class="badge b-amber">'+s.held+' · no invite bot</span>':'')+'</div></div></div>'+
 '<dl class="kv"><dt>Customer</dt><dd><a href="javascript:void 0" onclick="customerDrawer('+s.user_id+')">'+s.who+'</a></dd><dt>Dates</dt><dd>'+esc(s.start)+' → <b>'+esc(s.end)+'</b></dd><dt>Panel</dt><dd>'+(s.panel||'—')+(s.cycle?' · '+s.cycle:'')+'</dd>'+
 '<dt>Kind</dt><dd>'+esc(s.kind||'—')+'</dd><dt>Paid</dt><dd>$'+esc(s.paid)+' · '+esc(s.method)+'</dd>'+(s.renew_intent?'<dt>Renew?</dt><dd>'+esc(s.renew_intent)+'</dd>':'')+'</dl>'+
 (s.status==='pending'?'<div class="act"><button class="btn pri big" id="saAct">✅ Activate & tell the customer</button><p class="muted small">Once the email is in the workspace.</p></div>':'')+
 (['pending','active'].includes(s.status)?'<div class="act"><h3>📧 Email</h3><div class="row"><input id="saEm" type="email" placeholder="new@email.com" style="flex:1"><button class="btn" id="saEmB">Change</button></div><label class="chk"><input type="checkbox" id="saInv"> also send it to the invite bot</label></div>'+
 '<div class="act"><h3>📅 Dates</h3><div class="row"><input id="saS" type="date" value="'+esc(s.start)+'"><span>→</span><input id="saE" type="date" value="'+esc(s.end)+'"></div>'+
 '<div class="row">'+[['+30','30'],['+7','7'],['+1','1'],['−1','-1']].map((x)=>'<button class="chip" data-add="'+x[1]+'">'+x[0]+' d</button>').join('')+'</div>'+(s.status==='active'?'<label class="chk"><input type="checkbox" id="saN" checked> tell the customer</label>':'')+'<div class="row"><button class="btn" id="saDB">Save dates</button></div></div>':'')+
 (s.status==='pending'?'<div class="act"><h3>❌ Cancel</h3><label class="chk"><input type="checkbox" id="saR" checked> refund to the wallet</label><div class="row"><button class="btn danger" id="saC">Cancel the order</button></div></div>':'')+
 '<div class="act"><a class="btn" href="#inbox?src=support&id='+s.user_id+'">💬 Chat with the customer</a></div><div id="saOut"></div>');
 const a=$('#saAct');if(a)a.onclick=async()=>{if(!confirm('Activate #'+s.orderId+' and tell the customer?'))return;await act(a,()=>apiPost('seat/'+s.orderId+'/activate'));toast('✅ Activated');seatDrawer(s.orderId);};
 const eb=$('#saEmB');if(eb)eb.onclick=async()=>{const e=$('#saEm').value.trim();if(!e)return;if(!confirm(s.email+'  →  '+e+' ?'))return;const r=await act(eb,()=>apiPost('seat/'+s.orderId+'/email',{email:e,invite:$('#saInv').checked}));toast('✅ Email changed');await seatDrawer(s.orderId);$('#saOut').innerHTML='<pre class="rep">'+esc(r.report)+'</pre>';};
 document.querySelectorAll('[data-add]').forEach((b)=>b.onclick=()=>{const e=$('#saE');const d=new Date(e.value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+Number(b.dataset.add));e.value=d.toISOString().slice(0,10);});
 const db_=$('#saDB');if(db_)db_.onclick=async()=>{const n=$('#saN');await act(db_,()=>apiPost('seat/'+s.orderId+'/dates',{start:$('#saS').value,end:$('#saE').value,notify:n?n.checked:false}));toast('✅ Dates saved');seatDrawer(s.orderId);};
 const c=$('#saC');if(c)c.onclick=async()=>{const rf=$('#saR').checked;if(!confirm('Cancel #'+s.orderId+(rf?' and refund':'')+'?'))return;const r=await act(c,()=>apiPost('seat/'+s.orderId+'/cancel',{refund:rf}));toast('✅ Cancelled'+(r.refunded?' · '+money(r.amount)+' refunded':''));seatDrawer(s.orderId);};}
const _cgbPage=PAGES.chatgpt;
PAGES.chatgpt=async function(qs){await _cgbPage(qs);
 const f=document.createElement('div');f.className='srch big';f.innerHTML='<input id="sfq" placeholder="🔎  Order #, email or @username">';main.querySelector('h1').after(f);
 const res=document.createElement('div');f.after(res);
 const run=async(v)=>{if(!v)return res.innerHTML='';if(/^#?\\d{3,}$/.test(v))return seatDrawer(v.replace('#',''));
  const r=await api('seats/find?q='+encodeURIComponent(v));res.innerHTML='<div class="card">'+table([{t:'Order',f:(x)=>'<b>#'+x.order_id+'</b>'},{t:'Email',f:(x)=>esc(x.email)},{t:'Customer',f:who},{t:'Status',f:(x)=>badge(x.status)},{t:'End',f:(x)=>esc(x.end_date)}],r.rows,true)+'</div>';
  res.querySelectorAll('tr.click').forEach((tr)=>tr.onclick=()=>seatDrawer(r.rows[tr.dataset.i].order_id));};
 let tmo;$('#sfq').oninput=(e)=>{clearTimeout(tmo);const v=e.target.value.trim();if(/^#?\\d+$/.test(v))return;tmo=setTimeout(()=>run(v),350);};
 $('#sfq').onkeydown=(e)=>{if(e.key==='Enter')run(e.target.value.trim());};
 main.querySelectorAll('.card .tbl tbody tr').forEach((tr)=>{const m=tr.textContent.match(/#(\\d+)/);if(m){tr.classList.add('click');tr.onclick=()=>seatDrawer(m[1]);}});};

// ── 📦 order actions ──
const _orderDrawer=orderDrawer;
orderDrawer=async function(id){await _orderDrawer(id);const o=await api('order/'+id);const box=document.createElement('div');box.className='act';
 if(o.seat){box.innerHTML='<button class="btn pri big" id="odSeat">🤖 Open the seat</button>';$('#db').appendChild(box);$('#odSeat').onclick=()=>seatDrawer(id);return;}
 if(['cancelled','refunded'].includes(o.status))return;
 box.innerHTML='<h3>Actions</h3><label class="chk"><input type="checkbox" id="odN" checked> tell the customer</label><div class="row"><button class="btn" id="odR">↩️ Refund '+money(o.total_price)+' to wallet</button><button class="btn danger" id="odC">❌ Cancel, no refund</button></div><div class="row"><a class="btn" href="#inbox?src=support&id='+o.user_id+'">💬 Chat</a></div>';
 $('#db').appendChild(box);
 const run=async(btn,refund)=>{if(!confirm((refund?'Refund ':'Cancel ')+'order #'+id+'?'))return;const r=await act(btn,()=>apiPost('order/'+id+'/cancel',{refund,notify:$('#odN').checked}));toast(refund?'✅ Refunded '+money(r.refunded||r.amount):'✅ Cancelled');orderDrawer(id);};
 $('#odR').onclick=(e)=>run(e.currentTarget,true);$('#odC').onclick=(e)=>run(e.currentTarget,false);};

// ── 💰 customer: wallet, money source, chat ──
const _custDrawer=customerDrawer;
customerDrawer=async function(id,fromRoute){await _custDrawer(id,fromRoute);const box=document.createElement('div');box.className='act';
 box.innerHTML='<h3>💰 Wallet</h3><div class="row"><input id="cwA" type="number" inputmode="decimal" step="0.01" placeholder="Amount" style="width:120px"><input id="cwR" placeholder="Reason (the customer sees it)" style="flex:1"></div>'+
 '<label class="chk"><input type="checkbox" id="cwN" checked> tell the customer</label><div class="row"><button class="btn pri" id="cwAdd">➕ Add</button><button class="btn" id="cwSub">➖ Remove</button><button class="btn" id="cwMs">🔎 Money source</button><a class="btn" href="#inbox?src=support&id='+id+'">💬 Chat</a></div><div id="cwOut"></div>';
 $('#db').appendChild(box);
 const go_=async(btn,sign)=>{const a=Math.abs(Number($('#cwA').value));if(!a)return toast('Type an amount');if(!confirm((sign>0?'Add ':'Remove ')+money(a)+'?'))return;
  const r=await act(btn,()=>apiPost('customer/'+id+'/wallet',{amount:sign*a,reason:$('#cwR').value,notify:$('#cwN').checked}));toast('✅ '+money(r.before)+' → '+money(r.after)+(r.told?' · customer told':''));customerDrawer(id);};
 $('#cwAdd').onclick=(e)=>go_(e.currentTarget,1);$('#cwSub').onclick=(e)=>go_(e.currentTarget,-1);
 $('#cwMs').onclick=async(e)=>{const r=await act(e.currentTarget,()=>api('customer/'+id+'/money'));$('#cwOut').innerHTML='<div class="rep">'+r.html+'</div>';};};

// ── 🏷 products: edit, add stock, new product ──
const _prodPage=PAGES.products;
PAGES.products=async function(qs){await _prodPage(qs);const rows=await api('products?filter='+(qs.get('filter')||'')+'&q='+encodeURIComponent(qs.get('q')||''));
 const b=document.createElement('button');b.className='btn pri';b.textContent='+ New product';b.onclick=newProduct;main.querySelector('h1').appendChild(b);
 main.querySelectorAll('.tbl tbody tr').forEach((tr,i)=>{tr.classList.add('click');tr.onclick=()=>productDrawer(rows[i]);});};
function productDrawer(p){drawer('🏷 '+p.title,'<dl class="kv"><dt>Stock</dt><dd>'+(p.unlimited_stock?'unlimited':p.stock_quantity)+'</dd><dt>Sold 30 d</dt><dd>'+num(p.sold30)+' · '+money(p.rev30)+'</dd></dl>'+
 '<div class="act"><h3>➕ Add stock</h3><textarea id="pdI" rows="5" placeholder="One account / key per line"></textarea><div class="row"><input id="pdSu" placeholder="Supplier (optional)" style="flex:1"><input id="pdUc" type="number" step="0.01" placeholder="Cost each" style="width:110px"></div>'+
 '<label class="chk"><input type="checkbox" id="pdAn" checked> announce in the channel & group</label><div class="row"><button class="btn pri" id="pdAdd">Add to stock</button></div></div>'+
 '<div class="act"><h3>Price & name</h3><div class="row"><label>Price $ <input id="pdP" type="number" step="0.01" value="'+p.price+'" style="width:100px"></label><label>Cost $ <input id="pdC" type="number" step="0.01" value="'+(p.cost_price||'')+'" style="width:100px"></label></div>'+ '<div class="muted small" id="pdPr" style="margin:4px 0"></div>'+
 '<input id="pdT" value="'+esc(p.title)+'" style="width:100%"><div class="row"><label class="chk"><input type="checkbox" id="pdA"'+(p.is_active?' checked':'')+'> visible in the shop</label><label class="chk"><input type="checkbox" id="pdPa"'+(p.sales_paused?' checked':'')+'> sales paused</label></div><div class="row"><button class="btn" id="pdS">Save</button></div></div>');
 $('#pdS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('product/'+p.id,{price:$('#pdP').value,cost_price:$('#pdC').value,title:$('#pdT').value,is_active:$('#pdA').checked,sales_paused:$('#pdPa').checked}));toast('✅ Saved');PAGES.products(route().qs);};
 $('#pdAdd').onclick=async(e)=>{const t=$('#pdI').value;const n=t.split(/\\n/).filter((l)=>l.trim()).length;if(!n)return toast('Paste the items first');if(!confirm('Add '+n+' item(s)?'))return;
  const r=await act(e.currentTarget,()=>apiPost('product/'+p.id+'/stock',{text:t,supplier:$('#pdSu').value,unit_cost:$('#pdUc').value,announce:$('#pdAn').checked}));toast('✅ +'+r.added+' · stock '+r.before+' → '+r.after);$('#pdI').value='';};
 const pdRe=()=>{const pr=parseFloat($('#pdP').value)||0,c=parseFloat($('#pdC').value);const m=pr>0&&c>=0?((pr-c)/pr*100).toFixed(0)+'%':'—';const per=c>=0?(pr-c):null;const p30=per!=null?per*(p.sold30||0):null;$('#pdPr').innerHTML='Margin <b>'+m+'</b>'+(per!=null?' · profit/sale <b>'+money(per)+'</b>':'')+(p30!=null?' · 30-day profit <b>'+money(p30)+'</b>':'');};
 $('#pdP').oninput=pdRe;$('#pdC').oninput=pdRe;pdRe();}
async function newProduct(){const cats=(await api('categories').catch(()=>({list:[]}))).list;
 drawer('+ New product','<div class="act" style="border:0;margin:0;padding:0"><label class="ph-pick" id="npPh"><input type="file" accept="image/*" id="npF" hidden><span>📷<br>Add a photo</span></label>'+
 '<input id="npT" placeholder="Name, e.g. Canva Pro 1 Year" style="width:100%"><div class="row"><label>Price $ <input id="npP" type="number" step="0.01" style="width:100px"></label><label>Cost $ <input id="npC" type="number" step="0.01" style="width:100px"></label>'+
 '<select id="npCat"><option value="">Category…</option>'+cats.map((c)=>'<option value="'+c.id+'">'+esc((c.emoji||'')+' '+c.name)+'</option>').join('')+'</select></div>'+
 '<textarea id="npD" rows="4" placeholder="Description (what the customer gets)"></textarea><input id="npW" placeholder="Warranty, e.g. 30 days" style="width:100%;margin-top:8px">'+
 '<label class="chk"><input type="checkbox" id="npE"> ask the customer for an email</label><h3 style="margin-top:14px">Stock (optional)</h3><textarea id="npS" rows="4" placeholder="One account / key per line"></textarea>'+
 '<label class="chk"><input type="checkbox" id="npAn" checked> announce in the channel & group</label><div class="row"><button class="btn pri big" id="npGo">Create product</button></div></div>');
 let photo=null,ptype='';$('#npF').onchange=()=>{const f=$('#npF').files[0];if(!f)return;if(f.size>8*1024*1024)return toast('Photo max 8 MB',true);const r=new FileReader();r.onload=()=>{photo=r.result;ptype=f.type;$('#npPh').style.backgroundImage='url('+photo+')';$('#npPh').classList.add('has');};r.readAsDataURL(f);};
 $('#npGo').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('products/new',{title:$('#npT').value,price:$('#npP').value,cost_price:$('#npC').value,category_id:$('#npCat').value,description:$('#npD').value,warranty:$('#npW').value,
  requires_email:$('#npE').checked,stock:$('#npS').value,announce:$('#npAn').checked,photo_b64:photo,photo_type:ptype}));toast('✅ Product #'+r.id+' created'+(r.added?' · '+r.added+' in stock':''));closeDrawer();PAGES.products(route().qs);};}

// ── 💳 deposits to review (on Payments) ──
const _payPage=PAGES.payments;
PAGES.payments=async function(qs){await _payPage(qs);const d=await api('deposits');const card=document.createElement('div');card.className='card';
 card.innerHTML='<h2>💵 Deposits to review <span class="muted small">'+d.pending.length+'</span></h2>'+(d.pending.length?d.pending.map((r)=>'<div class="dep" data-id="'+r.id+'">'+avatar(r.username||r.first_name||r.user_id,40)+
  '<div style="flex:1;min-width:0"><b>'+money(r.amount)+'</b> <span class="muted small">'+esc(r.network||'')+'</span><div class="small">'+(r.username?'@'+esc(r.username):esc(r.first_name||r.user_id))+' · '+when(r.created_at)+'</div>'+
  '<div class="small muted" style="word-break:break-all">TxID '+esc(r.txid)+'</div>'+(r.reason?'<div class="small" style="color:#8e5d00">'+esc(r.reason)+'</div>':'')+'</div>'+
  '<div class="row" style="margin:0"><button class="btn pri" data-ok="1">✅ Credit</button><button class="btn danger" data-ok="0">Reject</button></div></div>').join(''):'<div class="muted">✅ Nothing to review.</div>');
 main.querySelector('.grid').after(card);
 card.querySelectorAll('.dep').forEach((row)=>row.querySelectorAll('button').forEach((b)=>b.onclick=async()=>{const ok=b.dataset.ok==='1';if(!confirm(ok?'Credit this deposit to the customer?':'Reject this deposit?'))return;
  await act(b,()=>apiPost('deposit/'+row.dataset.id,{approve:ok}));toast(ok?'✅ Credited':'Rejected');PAGES.payments(route().qs);}));};

// ── 📣 broadcast ──
PAGES.broadcast=async function(){const st=await api('broadcast');
 main.innerHTML='<h1>📣 Broadcast</h1><div class="grid g2"><div class="card"><h2>Message</h2><textarea id="bcT" rows="8" style="width:100%" placeholder="Write the announcement… **bold** works"></textarea>'+
 '<div class="row"><label class="chk"><input type="radio" name="bcW" value="channel" checked> 📢 Channel + group</label><label class="chk"><input type="radio" name="bcW" value="users"> 👥 Every customer of the bot (private message)</label></div>'+
 '<div class="row"><button class="btn pri big" id="bcGo">Send</button></div></div><div class="card"><h2>Preview</h2><div class="bub them" id="bcPv" style="max-width:100%;min-height:60px"></div><div id="bcSt" style="margin-top:14px"></div></div></div>';
 const pv=()=>$('#bcPv').innerHTML=esc($('#bcT').value).replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/\\n/g,'<br>')||'<span class="muted">…</span>';$('#bcT').oninput=pv;pv();
 const show=(s)=>{$('#bcSt').innerHTML=s&&s.total?'<b>'+(s.running?'⏳ Sending…':'✅ Last broadcast')+'</b> '+num(s.sent)+' / '+num(s.total)+' sent'+(s.failed?' · '+num(s.failed)+' failed (blocked the bot)':'')+'<div class="bar" style="margin-top:6px"><i style="width:'+Math.round((s.sent+s.failed)/s.total*100)+'%"></i></div>':'';};show(st);
 const poll=()=>{const t=setInterval(async()=>{if(route().page!=='broadcast')return clearInterval(t);const s=await api('broadcast');show(s);if(!s.running)clearInterval(t);},2000);};if(st.running)poll();
 $('#bcGo').onclick=async(e)=>{const target=document.querySelector('input[name=bcW]:checked').value;if(!$('#bcT').value.trim())return toast('Write the message');
  if(!confirm(target==='users'?'Send this to EVERY customer of the bot?':'Post this in the channel and the group?'))return;const r=await act(e.currentTarget,()=>apiPost('broadcast',{text:$('#bcT').value,target}));
  toast(target==='users'?'⏳ Sending to '+num(r.total)+' customers…':'✅ Posted');if(target==='users'){show(r);poll();}};};

// ── ⚙️ settings ──
const _setPage=PAGES.settings;
PAGES.settings=async function(qs){await _setPage(qs);const s=await api('settings');const wrap=document.createElement('div');
 wrap.innerHTML=(s.night?'<div class="card"><h2>🌙 Support night mode</h2><label class="chk"><input type="checkbox" id="stNo"'+(s.night.on?' checked':'')+'> automatic answer at night</label><div class="row"><label>Hours (GMT+1) <input id="stNh" value="'+esc(s.night.hours)+'" style="width:130px"></label></div>'+
  '<textarea id="stNm" rows="5" style="width:100%" placeholder="Default message">'+esc(s.night.message)+'</textarea><div class="muted small">Empty = the default friendly message.</div><div class="row"><button class="btn pri" id="stNs">Save</button></div></div>':'')+
 '<div class="card" id="quick"><h2>⚡ Quick replies <span class="muted small">type / in a chat</span></h2><div id="stQ"></div><div class="row"><button class="btn" id="stQa">+ Add</button><button class="btn pri" id="stQs">Save</button></div></div>'+
 (s.yt?'<div class="card"><h2>📺 Shorts</h2><label class="chk"><input type="checkbox" id="stYa"'+(s.yt.auto==='1'?' checked':'')+'> YouTube Shorts every day ('+esc(s.yt.times||'')+')</label><br><label class="chk"><input type="checkbox" id="stYt"'+(s.yt.tt_on==='1'?' checked':'')+'> also on TikTok</label></div>':'')+
 (s.suppliers.length?'<div class="card"><h2>🔌 Suppliers</h2>'+s.suppliers.map((x)=>'<label class="chk" style="display:flex;margin:6px 0"><input type="checkbox" data-sup="'+x.id+'"'+(x.enabled?' checked':'')+'> '+esc(x.name)+' <span class="muted small">'+esc(x.kind||'')+(x.last_error?' · ⚠️ '+esc(String(x.last_error).slice(0,50)):'')+'</span></label>').join('')+'</div>':'')+
 '<div class="card"><h2>✍️ Smart reply</h2><div class="small">'+(s.smart.gemini?'✅ Free Gemini AI is on':'⚠️ Add a free <b>GEMINI_API_KEY</b> in Railway (aistudio.google.com → Get API key) for AI rewrites')+(s.smart.openai?' · OpenAI as backup':'')+'</div></div>';
 main.querySelector('h1').after(wrap);
 let Q=s.quick.slice();const drawQ=()=>{$('#stQ').innerHTML=Q.map((x,i)=>'<div class="row qe"><input data-i="'+i+'" data-k="k" value="'+esc(x.k)+'" placeholder="shortcut" style="width:120px"><textarea data-i="'+i+'" data-k="t" rows="2" style="flex:1">'+esc(x.t)+'</textarea><button class="btn" data-del="'+i+'">✕</button></div>').join('')||'<div class="muted small">No quick reply yet.</div>';
  $('#stQ').querySelectorAll('[data-k]').forEach((el)=>el.oninput=()=>{Q[el.dataset.i][el.dataset.k]=el.value;});$('#stQ').querySelectorAll('[data-del]').forEach((b)=>b.onclick=()=>{Q.splice(b.dataset.del,1);drawQ();});};drawQ();
 $('#stQa').onclick=()=>{Q.push({k:'',t:''});drawQ();};$('#stQs').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('settings',{quick:Q}));IB.quick=null;toast('✅ Quick replies saved');};
 const ns=$('#stNs');if(ns)ns.onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('settings',{night:{on:$('#stNo').checked,hours:$('#stNh').value,message:$('#stNm').value}}));toast('✅ Night mode saved');};
 const ya=$('#stYa');if(ya)ya.onchange=()=>apiPost('settings',{yt:{auto:ya.checked}}).then(()=>toast('✅ Saved'));const yt=$('#stYt');if(yt)yt.onchange=()=>apiPost('settings',{yt:{tt_on:yt.checked}}).then(()=>toast('✅ Saved'));
 wrap.querySelectorAll('[data-sup]').forEach((c)=>c.onchange=()=>apiPost('settings',{supplier:{id:c.dataset.sup,enabled:c.checked}}).then(()=>toast(c.checked?'✅ Supplier on':'⏸ Supplier paused')));
 if(location.hash.includes('#quick'))$('#quick').scrollIntoView();};
// ═══ V167.83 — suppliers & Shorts in the app ═══
const sel=(id,opts,val,labels)=>'<select id="'+id+'">'+opts.map((o)=>'<option value="'+esc(o)+'"'+(String(o)===String(val)?' selected':'')+'>'+esc((labels&&labels[o])||o)+'</option>').join('')+'</select>';
const tog=(id,on,label)=>'<label class="sw"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i>'+label+'</label>';
PAGES.suppliers=async function(qs){const id=qs.get('id');if(id)return supPage(id,qs.get('t')||'products');const d=await api('sup');
 main.innerHTML='<h1>🔌 Suppliers <button class="btn pri" id="supAdd">+ Add supplier</button></h1>'+(d.links.length?'<div class="grid g3c">'+d.links.map((l)=>'<div class="card sup" data-id="'+l.id+'">'+
  '<div class="sup-h">'+avatar(l.name,44)+'<div style="flex:1;min-width:0"><b>'+esc(l.name)+'</b><div class="muted small">'+esc(l.kind_label)+'</div></div>'+tog('se'+l.id,!!l.enabled,'')+'</div>'+
  '<div class="sup-k"><div><span>Balance</span><b>'+(l.balance==null?'?':money(l.balance))+'</b></div><div><span>Linked</span><b>'+l.maps+'</b></div><div><span>24 h</span><b>'+(l.today?l.today.items:0)+' · '+money(l.today?l.today.spent:0)+'</b></div></div>'+
  (l.last_error&&(!l.last_ok_at||l.last_error_at>l.last_ok_at)?'<div class="warn" style="margin:10px 0 0">⚠️ '+esc(String(l.last_error).slice(0,120))+'</div>':'')+'</div>').join('')+'</div>':
  '<div class="card ib-empty" style="padding:40px"><div style="font-size:48px">🔌</div><b>No supplier yet</b><span>Connect a supplier with its API key: its products can then be sold in your shop and bought automatically when a customer orders.</span></div>');
 $('#supAdd').onclick=()=>supAddDrawer(d);
 main.querySelectorAll('.card.sup').forEach((c)=>c.onclick=(e)=>{if(e.target.closest('.sw'))return;go('suppliers?id='+c.dataset.id);});
 main.querySelectorAll('[id^=se]').forEach((x)=>x.onchange=()=>apiPost('sup/'+x.id.slice(2),{enabled:x.checked}).then(()=>toast(x.checked?'✅ Supplier on':'⏸ Supplier paused')).catch((e)=>toast(e.message,true)));};
function supAddDrawer(d){drawer('+ Add supplier','<div class="act" style="border:0;margin:0;padding:0"><h3>1 · Which site?</h3><div class="pick">'+
 Object.entries(d.presets).map(([k,p],i)=>'<label class="pk"><input type="radio" name="sp" value="'+k+'"'+(i===0?' checked':'')+'><span><b>'+esc(p.name)+'</b><small>'+esc(p.url.replace('https://',''))+'</small></span></label>').join('')+
 '<label class="pk"><input type="radio" name="sp" value="other"><span><b>Another site</b><small>detected automatically</small></span></label></div>'+
 '<div id="spOther" hidden><input id="spUrl" placeholder="https://example.com" style="width:100%"><div class="row">'+sel('spKind',['',...Object.keys(d.kinds)],'',Object.assign({'':'API type: detect it'},d.kinds))+'</div></div>'+
 '<h3>2 · API key</h3><input id="spKey" type="password" autocomplete="off" placeholder="Paste the key (it is stored on the server, never shown again)" style="width:100%">'+
 '<h3>3 · Name</h3><input id="spName" placeholder="Optional, e.g. Canboso" style="width:100%"><div class="row"><button class="btn pri big" id="spGo">Connect & test</button></div>'+
 '<p class="muted small">Tip: make a NEW key on the supplier\\'s site for the shop, and never paste keys in chats.</p></div>');
 document.querySelectorAll('input[name=sp]').forEach((r)=>r.onchange=()=>$('#spOther').hidden=r.value!=='other'||!r.checked);
 $('#spGo').onclick=async(e)=>{const preset=document.querySelector('input[name=sp]:checked').value;const r=await act(e.currentTarget,()=>apiPost('sup/add',{preset,url:$('#spUrl').value,kind:$('#spKind').value,key:$('#spKey').value,name:$('#spName').value}));
  toast(r.error?'⚠️ Added, but the test failed: '+r.error:'✅ Connected · balance '+money(r.balance),!!r.error);closeDrawer();go('suppliers?id='+r.id);};}
async function supPage(id,tab){const d=await api('sup/'+id);const l=d.link;
 main.innerHTML='<h1><a href="#suppliers" class="ic" style="text-decoration:none">←</a>'+avatar(l.name,36)+esc(l.name)+' <small>'+esc(l.kind_label)+'</small><span style="margin-left:auto" class="badge b-'+(l.enabled?'green':'grey')+'">'+(l.enabled?'on':'paused')+'</span></h1>'+
 '<div class="grid g6">'+[['Balance',l.balance==null?'?':money(l.balance),l.balance_at?when(l.balance_at):''],['Linked products',d.maps.length,''],['Key',esc(l.key),'']].map((x)=>'<div class="card kpi"><span class="l">'+x[0]+'</span><div class="v" style="font-size:18px">'+x[1]+'</div><span class="muted small">'+x[2]+'</span></div>').join('')+'</div>'+
 '<div class="filters"><div class="tabs">'+[['products','📦 Their products'],['linked','🔗 Linked ('+d.maps.length+')'],['buys','🧾 Purchases'],['set','⚙️ Settings']].map((t)=>'<button class="'+(t[0]===tab?'on':'')+'" onclick="go(\\'suppliers?id='+id+'&t='+t[0]+'\\')">'+t[1]+'</button>').join('')+'</div></div><div id="spB"></div>';
 const B=$('#spB');
 if(tab==='products'){B.innerHTML='<div class="card"><div class="filters"><input id="tpQ" placeholder="Search their products"><label class="chk"><input type="checkbox" id="tpS"> in stock only</label><button class="btn" id="tpR">🔄 Refresh</button></div><div id="tpL"><div class="skel"></div></div></div>';
  const load=async(fresh)=>{$('#tpL').innerHTML='<div class="skel"></div>';try{const r=await api('sup/'+id+'/products?q='+encodeURIComponent($('#tpQ').value.trim())+'&stock='+($('#tpS').checked?'1':'0')+(fresh?'&fresh=1':''));
   $('#tpL').innerHTML='<div class="muted small" style="margin-bottom:6px">'+r.rows.length+' of '+r.total+'</div>'+table([{t:'Product',f:(p)=>'<b>'+esc(p.name)+'</b><div class="muted small">#'+esc(p.id)+(p.image?' · 🖼':'')+(p.has_desc?' · 📝':'')+'</div>'},{t:'Their price',num:1,f:(p)=>p.price==null?'—':money(p.price)},
    {t:'Stock',num:1,f:(p)=>p.stock==null?'?':p.stock>0?'<span class="badge b-green">'+p.stock+'</span>':'<span class="badge b-red">0</span>'},{t:'',f:(p)=>p.linked?'<a href="#products?q='+encodeURIComponent(p.linked.title||'')+'" class="badge b-blue">linked · #'+p.linked.product_id+'</a>':'<button class="btn pri" data-imp="'+esc(p.id)+'">Import</button> <button class="btn" data-lnk="'+esc(p.id)+'">Link</button>'}],r.rows);
   $('#tpL').querySelectorAll('[data-imp]').forEach((b)=>b.onclick=()=>supImport(id,r.rows.find((p)=>p.id===b.dataset.imp)));
   $('#tpL').querySelectorAll('[data-lnk]').forEach((b)=>b.onclick=()=>supLink(id,r.rows.find((p)=>p.id===b.dataset.lnk)));}catch(e){$('#tpL').innerHTML='<div class="empty">⚠️ '+esc(e.message)+'</div>';}};
  let t;$('#tpQ').oninput=()=>{clearTimeout(t);t=setTimeout(()=>load(),350);};$('#tpS').onchange=()=>load();$('#tpR').onclick=()=>load(true);load();}
 if(tab==='linked'){B.innerHTML='<div class="card">'+(d.maps.length?d.maps.map((m)=>'<div class="mp" data-id="'+m.id+'"><div class="mp-h"><div style="flex:1;min-width:0"><b>'+esc(m.product_title||('#'+m.product_id))+'</b><div class="muted small">theirs: '+esc(m.remote_name||m.remote_id)+'</div></div>'+
  '<div class="mp-p"><span>their '+(m.remote_price==null?'?':money(m.remote_price))+'</span><b>you '+money(m.my_price)+'</b></div></div>'+
  '<div class="row">'+tog('md'+m.id,!!m.dropship,'🚚 Dropship (buy when a customer orders)')+tog('ma'+m.id,!!m.auto,'🔁 Auto refill')+'</div>'+
  '<div class="row"><label>Selling price <input id="mr'+m.id+'" value="'+esc(m.rule_label||'')+'" placeholder="+30% · +0.5 · 2.50" style="width:150px"></label><label>Min <input id="mn'+m.id+'" type="number" value="'+(m.min_stock??'')+'" style="width:70px"></label><label>Refill to <input id="mf'+m.id+'" type="number" value="'+(m.refill_to??'')+'" style="width:70px"></label><label>Max/day <input id="mx'+m.id+'" type="number" value="'+(m.max_per_day??'')+'" style="width:70px"></label><button class="btn" data-save="'+m.id+'">Save</button></div>'+
  '<div class="row"><input id="mq'+m.id+'" type="number" min="1" max="500" placeholder="Qty" style="width:80px"><button class="btn" data-buy="'+m.id+'">🛒 Buy now into stock</button><span class="muted small">bought 24 h: '+m.today+'</span><button class="btn danger" data-del="'+m.id+'" style="margin-left:auto">Unlink</button></div></div>').join(''):'<div class="empty">Nothing linked yet — open 📦 Their products → Import or Link.</div>')+'</div>';
  B.querySelectorAll('[id^=md],[id^=ma]').forEach((x)=>x.onchange=()=>{const mid=x.id.slice(2);const b={};b[x.id.startsWith('md')?'dropship':'auto']=x.checked;apiPost('supmap/'+mid,b).then(()=>toast('✅ Saved')).catch((e)=>toast(e.message,true));});
  B.querySelectorAll('[data-save]').forEach((b)=>b.onclick=async()=>{const m=b.dataset.save;await act(b,()=>apiPost('supmap/'+m,{price_rule:$('#mr'+m).value,min_stock:$('#mn'+m).value,refill_to:$('#mf'+m).value,max_per_day:$('#mx'+m).value}));toast('✅ Saved');supPage(id,'linked');});
  B.querySelectorAll('[data-buy]').forEach((b)=>b.onclick=async()=>{const m=b.dataset.buy;const n=$('#mq'+m).value;if(!n)return toast('Type a quantity');if(!confirm('Buy '+n+' from the supplier now?'))return;const r=await act(b,()=>apiPost('supmap/'+m+'/buy',{qty:n}));const x=r.result||{};toast(x.error?'⚠️ '+x.error:'✅ '+(x.added||0)+' added'+(x.cost?' · '+money(x.cost):''),!!x.error);supPage(id,'linked');});
  B.querySelectorAll('[data-del]').forEach((b)=>b.onclick=async()=>{if(!confirm('Unlink this product from the supplier? (your product stays)'))return;await act(b,()=>apiPost('supmap/'+b.dataset.del+'/delete'));supPage(id,'linked');});}
 if(tab==='buys')B.innerHTML='<div class="card">'+table([{t:'#',f:(r)=>r.id},{t:'When',f:(r)=>when(r.created_at)},{t:'Their product',f:(r)=>esc(r.remote_id||'')},{t:'Asked → added',num:1,f:(r)=>r.qty+' → '+r.added},{t:'Cost',num:1,f:(r)=>r.cost==null?'—':money(r.cost)},{t:'Status',f:(r)=>badge(r.status)+(r.trigger==='auto'?' <span class="muted small">auto</span>':'')+(r.error?'<div class="small" style="color:#b42318">'+esc(String(r.error).slice(0,90))+'</div>':'')}],d.buys)+'</div>';
 if(tab==='set'){B.innerHTML='<div class="card"><div class="row">'+tog('ssE',!!l.enabled,'Supplier on')+'<button class="btn" id="ssT">🧪 Test the connection</button></div>'+
  '<div class="row"><label>Name <input id="ssN" value="'+esc(l.name)+'"></label><label>Stock buffer <input id="ssR" type="number" value="'+(l.stock_reserve||0)+'" style="width:90px"></label></div><div class="muted small">Buffer: their shown stock is reduced by this number (stock they keep for themselves).</div>'+
  '<label style="display:block;margin-top:10px">🙈 Words to hide from customers (their name, @channel, site) — comma separated</label><textarea id="ssH" rows="2">'+esc((l.hide_words||[]).join(', '))+'</textarea>'+
  '<div class="row"><button class="btn pri" id="ssS">Save</button></div></div><div class="card"><h2>🔑 New API key</h2><div class="row"><input id="ssK" type="password" autocomplete="off" placeholder="Paste the new key" style="flex:1"><button class="btn" id="ssKB">Replace key</button></div></div>'+
  '<div class="card"><h2>Delete</h2><p class="muted small">Removes the supplier and its links (your products stay, without automatic buying).</p><button class="btn danger" id="ssD">Delete this supplier</button></div>';
  $('#ssT').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('sup/'+id+'/test'));toast(r.ok?'✅ Works · balance '+money(r.balance):'⚠️ '+r.error,!r.ok);};
  $('#ssS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('sup/'+id,{enabled:$('#ssE').checked,name:$('#ssN').value,stock_reserve:$('#ssR').value,hide_words:$('#ssH').value}));toast('✅ Saved');supPage(id,'set');};
  $('#ssKB').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('sup/'+id,{api_key:$('#ssK').value}));$('#ssK').value='';toast('🔑 Key replaced');};
  $('#ssD').onclick=async(e)=>{if(!confirm('Delete '+l.name+'?'))return;await act(e.currentTarget,()=>apiPost('sup/'+id+'/delete'));go('suppliers');};}}
async function supImport(id,p){const cats=(await api('categories').catch(()=>({list:[]}))).list;
 drawer('Import into my shop','<div class="hero">'+avatar(p.name,48)+'<div><b>'+esc(p.name)+'</b><div class="muted small">their price '+(p.price==null?'?':money(p.price))+' · stock '+(p.stock??'?')+'</div></div></div>'+
 '<div class="act"><h3>Your selling price</h3><div class="row">'+['+20%','+30%','+50%','+1'].map((x)=>'<button class="chip" data-r="'+x+'">'+x+'</button>').join('')+'</div><input id="imR" value="+30%" placeholder="+30% · +0.5 · 2.50" style="width:100%"><div id="imP" class="muted small" style="margin-top:6px"></div>'+
 '<div class="row">'+sel('imC',['',...cats.map((c)=>String(c.id))],'',Object.assign({'':'No category'},Object.fromEntries(cats.map((c)=>[String(c.id),(c.emoji||'')+' '+c.name]))))+'<label class="chk"><input type="checkbox" id="imPic" checked'+(p.image?'':' disabled')+'> use their picture</label></div>'+
 '<p class="muted small">Full name and description are copied — the supplier\\'s name / links are removed. 🚚 Dropship: bought from them the moment a customer orders. Announced in your channel when in stock.</p><div class="row"><button class="btn pri big" id="imGo">Import</button></div></div>');
 const pv=()=>{const r=$('#imR').value.trim();const base=Number(p.price);let v=null;const m=r.match(/^\\+?\\s*(\\d+(?:[.,]\\d+)?)\\s*%$/);
  if(m&&base)v=base*(1+parseFloat(m[1].replace(',','.'))/100);else if(/^\\+\\s*\\d/.test(r)&&base)v=base+parseFloat(r.slice(1).replace(',','.'));else if(/^\\d/.test(r))v=parseFloat(r.replace(',','.'));
  $('#imP').innerHTML=v?'Customers pay <b>'+money(v)+'</b>'+(base?' · your margin <b>'+money(v-base)+'</b>':''):'';};
 $('#imR').oninput=pv;pv();document.querySelectorAll('[data-r]').forEach((b)=>b.onclick=()=>{$('#imR').value=b.dataset.r;pv();});
 $('#imGo').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('sup/'+id+'/import',{remote_id:p.id,price_rule:$('#imR').value,category_id:$('#imC').value,picture:$('#imPic').checked}));
  toast('✅ Product #'+r.product_id+' · '+money(r.price)+' · '+(r.stock??0)+' in stock'+(r.announced?' · announced':''));closeDrawer();supPage(id,'products');};}
async function supLink(id,p){const prods=await api('products?filter=&q=');
 drawer('Link to my product','<div class="hero">'+avatar(p.name,48)+'<div><b>'+esc(p.name)+'</b><div class="muted small">their price '+(p.price==null?'?':money(p.price))+'</div></div></div>'+
 '<div class="act"><input id="lkQ" placeholder="Search my products" style="width:100%"><div id="lkL" class="lk"></div>'+tog('lkD',true,'🚚 Dropship (buy from them when a customer orders)')+'</div>');
 const draw=()=>{const q=$('#lkQ').value.toLowerCase();$('#lkL').innerHTML=prods.filter((x)=>!q||String(x.title).toLowerCase().includes(q)).slice(0,40).map((x)=>'<div class="pi-r" data-pid="'+x.id+'"><span><b>#'+x.id+'</b> '+esc(x.title)+'</span><span>'+money(x.price)+'</span></div>').join('')||'<div class="muted small">No product.</div>';
  $('#lkL').querySelectorAll('[data-pid]').forEach((r)=>r.onclick=async()=>{if(!confirm('Link to product #'+r.dataset.pid+'?'))return;await act(null,()=>apiPost('sup/'+id+'/link',{remote_id:p.id,product_id:r.dataset.pid,dropship:$('#lkD').checked}));toast('✅ Linked');closeDrawer();supPage(id,'linked');});};
 $('#lkQ').oninput=draw;draw();}

// ── 📺 Shorts ──
const _mkt=PAGES.marketing;
PAGES.marketing=async function(qs){await _mkt(qs);const d=await api('yt').catch(()=>null);if(!d)return;const s=d.settings,st=d.status||{},o=d.options;
 const L={auto:'Daily shorts',mode:'After making',lang:'Language',images:'AI images',quality:'Image quality',privacy:'YouTube privacy',per_video:'Products per short',thumb:'Thumbnail',tt_mode:'TikTok'};
 const LL={mode:{auto:'publish by itself',review:'wait for my ✅'},per_video:{'1':'1 product','3':'top 3 deals'},thumb:{poster:'AI poster',simple:'simple'},tt_mode:{inbox:'draft in the app',direct:'publish by itself'},lang:{en:'English',ar:'العربية',fr:'Français'}};
 const card=document.createElement('div');
 card.innerHTML='<div class="card"><h2>📺 Channel</h2><div class="row"><span>'+(st.yt&&st.yt.connected?'✅ YouTube: <b>'+esc(st.yt.channel||'connected')+'</b>':'⚪ YouTube not connected')+'</span>'+
  (st.yt&&st.yt.connected?'<button class="btn" id="ytDc">Disconnect</button>':'<button class="btn pri" id="ytCn">🔗 Connect YouTube</button>')+'<span>'+(st.tt&&st.tt.connected?'✅ TikTok connected':'⚪ TikTok: connect it from the bot')+'</span></div>'+
  '<div class="row"><button class="btn" id="ytT">🧪 Make a test short</button><button class="btn pri" id="ytN">🚀 Publish one now</button><button class="btn" id="ytG">🌟 Gemini spotlight (test)</button><button class="btn" id="ytK">🩺 Check</button></div><div id="ytO"></div>'+
  '<div class="muted small">'+esc(st.today||'')+'</div></div>'+
  '<div class="card"><h2>⚙️ Shorts settings</h2><div class="row">'+tog('y_auto',s.auto==='1','Daily shorts')+tog('y_voice',s.voice==='1','🎙 AI voice-over')+tog('y_logo',s.logo==='1','Product logo')+tog('y_spot_on',s.spot_on==='1','🌟 Daily Gemini spotlight')+tog('y_tt_on',s.tt_on==='1','Also TikTok')+'</div>'+
  '<div class="fg"><label>Times (GMT+1)<input id="y_times" value="'+esc(s.times)+'" placeholder="12:25 17:30"></label><label>Spotlight time<input id="y_spot_time" value="'+esc(s.spot_time)+'"></label>'+
  ['mode','privacy','lang','per_video','images','quality','thumb','tt_mode'].map((k)=>'<label>'+L[k]+sel('y_'+k,o[k],s[k],LL[k])+'</label>').join('')+
  '<label>Style'+sel('y_style',Object.keys(d.styles),s.style,d.styles)+'</label><label>Nasheed (voice only)'+sel('y_nasheed',['off','random',...d.nasheeds.map((n)=>String(n.id))],s.nasheed,Object.assign({off:'off',random:'random'},Object.fromEntries(d.nasheeds.map((n)=>[String(n.id),n.name]))))+'</label>'+
  '<label>Nasheed volume<input id="y_nasheed_vol" type="number" step="0.1" min="0.1" max="1.5" value="'+esc(s.nasheed_vol)+'"></label></div><div class="row"><button class="btn pri" id="ytS">Save settings</button></div></div>';
 main.querySelector('h1').after(card);
 $('#ytS').onclick=async(e)=>{const b={};for(const k of ['auto','voice','logo','spot_on','tt_on'])b[k]=$('#y_'+k).checked?'1':'0';for(const k of ['times','spot_time','mode','privacy','lang','per_video','images','quality','thumb','tt_mode','style','nasheed','nasheed_vol'])b[k]=$('#y_'+k).value;
  await act(e.currentTarget,()=>apiPost('yt',b));toast('✅ Shorts settings saved');};
 const out=(h)=>$('#ytO').innerHTML='<div class="rep">'+h+'</div>';
 const cn=$('#ytCn');if(cn)cn.onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('yt/connect'));window.open(r.url,'_blank');out('A Google window opened. Pick the channel the shorts must go to. The link works 15 minutes.<br><span class="muted small">Redirect URI in Google Cloud: '+esc(r.redirect)+'</span>');};
 const dc=$('#ytDc');if(dc)dc.onclick=async(e)=>{if(!confirm('Disconnect YouTube? Uploads stop until you connect again.'))return;await act(e.currentTarget,()=>apiPost('yt/disconnect'));PAGES.marketing(route().qs);};
 $('#ytT').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('yt/make',{how:'test'}));toast('⏳ Making a test short (1–3 min) — the bot sends it to you');};
 $('#ytN').onclick=async(e)=>{if(!confirm('Make and publish a short now?'))return;await act(e.currentTarget,()=>apiPost('yt/make',{how:'upload'}));toast('⏳ Making & publishing (1–3 min)');};
 $('#ytG').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('yt/make',{spot:true}));toast('⏳ Gemini spotlight test — the bot sends it to you');};
 $('#ytK').onclick=async(e)=>{out('⏳ Checking AI, YouTube, TikTok… (about 20 s)');const r=await act(e.currentTarget,()=>apiPost('yt/check'));
  out('🧠 AI text: '+esc(r.text)+'<br>🖼 AI images: '+esc(r.image)+'<br>📺 YouTube: '+esc(r.youtube)+'<br>🎵 TikTok: '+esc(r.tiktok)+'<br>🎞 Video engine: '+(r.video?'✅':'❌'));};};
// ── 🔒 security settings ──
const _setPage2=PAGES.settings;
PAGES.settings=async function(qs){await _setPage2(qs);const s=await api('security');const c=document.createElement('div');c.className='card';
 c.innerHTML='<h2>🔒 App lock</h2><p class="muted small">The code is asked every time the app is opened, when the phone/PC screen turns off or the app goes to the background, and after the idle time below. Any other code opens the Snake game. The code is never saved in the browser or the phone.</p>'+
 '<div class="row"><button class="btn" id="scScr">📱 Lock when the phone screen locks</button><span class="muted small" id="scScrS"></span></div>'+'<div class="row"><label>Also lock after no use: '+sel('scIdle',['0','1','2','5','10','15','30','60'],String(s.idle_min),{'0':'Never — only when the screen turns off','1':'1 minute','2':'2 minutes','5':'5 minutes','10':'10 minutes','15':'15 minutes','30':'30 minutes','60':'1 hour'})+'</label><button class="btn" id="scLockNow">🔒 Lock now</button></div>'+
 '<h3 style="margin-top:16px">Change the code</h3><div class="row"><input class="sec" id="scCur" placeholder="Current code" autocomplete="off" spellcheck="false"><input class="sec" id="scNew" placeholder="New code (6+)" autocomplete="off" spellcheck="false"><input class="sec" id="scNew2" placeholder="Repeat it" autocomplete="off" spellcheck="false"><button class="btn pri" id="scSave">Change code</button></div>'+
 '<p class="muted small">Changing the code signs out every other browser and phone.</p>';
 main.querySelector('h1').after(c);
 (function(){const st=$('#scScrS');const show=()=>{st.textContent=!('IdleDetector' in window)?'not supported by this browser — use Chrome':idleDet?'✅ on':'tap to allow';};show();$('#scScr').onclick=()=>{askScreenWatch();setTimeout(show,1500);};})();
 $('#scIdle').onchange=async()=>{await apiPost('security',{idle_min:$('#scIdle').value});idleMin=Number($('#scIdle').value);toast('✅ '+$('#scIdle').selectedOptions[0].text);};
 $('#scLockNow').onclick=()=>lockApp();
 $('#scSave').onclick=async(e)=>{const a=$('#scNew').value;if(a!==$('#scNew2').value)return toast('The two new codes are different',true);
  await act(e.currentTarget,()=>apiPost('security',{current:$('#scCur').value,new_code:a}));['scCur','scNew','scNew2'].forEach((i)=>$('#'+i).value='');toast('✅ Code changed');};};
// ── 🏷 products, Shopify style ──
PAGES.products=async function(qs){const f=qs.get('filter')||'',q=qs.get('q')||'';const all=await api('products?filter='+f+'&q='+encodeURIComponent(q));
 const out=(r)=>!r.unlimited_stock&&r.stock_quantity<=0;
 const inv=(r)=>r.unlimited_stock?'<span class="muted">Unlimited</span>':out(r)?'<span class="inv-out">Out of stock</span>':r.stock_quantity<=r.low_at?'<span class="inv-low">'+r.stock_quantity+' in stock</span>':'<span>'+r.stock_quantity+' in stock</span>';
 const st=(r)=>!r.is_active?'<span class="pill p-grey">Archived</span>':r.sales_paused?'<span class="pill p-amber">Paused</span>':'<span class="pill p-green">Active</span>';
 // V168.08: cost price is edited inline in the list; margin + 30-day profit update live.
 const cset=(r)=>Number(r.cost_price)>0;
 const mgCell=(r)=>cset(r)&&r.price?((r.price-r.cost_price)/r.price*100).toFixed(0)+'%':'<span class="muted">—</span>';
 const pfCell=(r)=>cset(r)?'<b class="'+((r.price-r.cost_price)>=0?'up':'dn')+'">'+money((r.price-r.cost_price)*(r.sold30||0))+'</b>':'<span class="muted">—</span>';
 const pfSummary=()=>{let tp=0,nc=0;all.forEach((r)=>{if(cset(r))tp+=(r.price-r.cost_price)*(r.sold30||0);else nc++;});return '<span>💰 Profit (last 30 days, from your costs): <b>'+money(tp)+'</b></span>'+(nc?'<span class="muted small">⚠️ '+nc+' product'+(nc===1?'':'s')+' with no cost price yet</span>':'<span class="muted small">every product has a cost ✅</span>');};
 main.innerHTML='<div class="ph"><h1>Products</h1><button class="btn pri" id="npB">Add product</button></div>'+
 '<div class="card flush"><div class="tabs2">'+[['','All'],['active','Active'],['low','Low stock'],['paused','Paused / archived']].map((x)=>'<button class="'+(f===x[0]?'on':'')+'" onclick="go(\\'products?filter='+x[0]+'\\')">'+x[1]+'</button>').join('')+'</div>'+
 '<div class="bar2"><input id="pq" placeholder="🔎  Search products" value="'+esc(q)+'"><span class="muted small">'+all.length+' product'+(all.length===1?'':'s')+'</span></div>'+
 (all.length?'<div class="bar2 pfbar" id="pfsum">'+pfSummary()+'</div><div class="tbl"><table class="pt"><thead><tr><th style="width:56px"></th><th>Product</th><th>Status</th><th>Inventory</th><th class="num">Price</th><th class="num">Cost</th><th class="num">Margin</th><th class="num">Profit 30 d</th><th class="num">Sold 30 d</th><th class="num">Sales 30 d</th></tr></thead><tbody>'+
  all.map((r,i)=>'<tr class="click" data-i="'+i+'"><td>'+pthumb(r)+'</td><td><div class="pn">'+rt(r.title)+'</div><div class="muted small">'+(r.category?rt(r.category)+' · ':'')+'#'+r.id+'</div></td><td>'+st(r)+'</td><td>'+inv(r)+'</td>'+
  '<td class="num"><b>'+money(r.price)+'</b></td><td class="num cost"><input class="costc" data-i="'+i+'" inputmode="decimal" placeholder="—" value="'+(cset(r)?r.cost_price:'')+'"></td><td class="num" id="mg'+i+'">'+mgCell(r)+'</td><td class="num" id="pf'+i+'">'+pfCell(r)+'</td>'+
  '<td class="num">'+num(r.sold30)+'</td><td class="num">'+money(r.rev30)+'</td></tr>').join('')+'</tbody></table></div>'+'<div class="plist">'+all.map((r,i)=>'<div class="pli" data-i="'+i+'">'+pthumb(r,48)+'<div class="pli-m"><div class="pn">'+rt(r.title)+'</div><div class="pli-s">'+st(r)+' '+inv(r)+'</div></div><b>'+money(r.price)+'</b></div>').join('')+'</div>':'<div class="empty">No product here.</div>')+'</div>';
 $('#npB').onclick=newProduct;
 $('#pq').onkeydown=(e)=>{if(e.key==='Enter')go('products?filter='+f+'&q='+encodeURIComponent(e.target.value.trim()));};
 const recalc=()=>{const e=$('#pfsum');if(e)e.innerHTML=pfSummary();};
 const saveCost=(inp)=>{const i=+inp.dataset.i,r=all[i];const raw=String(inp.value||'').trim();if(raw===''){inp.value=cset(r)?r.cost_price:'';return;}const c=parseFloat(raw);if(!(c>=0)){toast('❌ Bad cost');inp.value=cset(r)?r.cost_price:'';return;}if(c===(cset(r)?Number(r.cost_price):0)){return;}inp.disabled=true;apiPost('product/'+r.id,{cost_price:c}).then(()=>{r.cost_price=c;const m=$('#mg'+i);if(m)m.innerHTML=mgCell(r);const pf=$('#pf'+i);if(pf)pf.innerHTML=pfCell(r);inp.disabled=false;toast('✅ Cost saved');recalc();}).catch((e)=>{inp.disabled=false;toast('❌ '+(e.message||'failed'));});};
 main.querySelectorAll('.costc').forEach((inp)=>{inp.onclick=(e)=>e.stopPropagation();inp.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();inp.blur();}};inp.onchange=()=>saveCost(inp);});
 main.querySelectorAll('tr.click,.pli').forEach((tr)=>tr.onclick=(e)=>{if(e.target&&e.target.closest&&e.target.closest('.costc'))return;productDrawer(all[tr.dataset.i]);});};
const _pd=productDrawer;
productDrawer=function(p){_pd(p);$('#dt').textContent=plainTitle(p.title)||('#'+p.id);
 const h=document.createElement('div');h.className='hero';h.innerHTML=pthumb(p,64)+'<div><div class="pn" style="font-size:15px">'+rt(p.title)+'</div><div class="muted small">#'+p.id+(p.category?' · '+rt(p.category):'')+'</div></div>';$('#db').prepend(h);};

// ── 🤖 ChatGPT Business control panel ──
const CG_T=[['home','Overview'],['act','To activate'],['seats','Seats'],['renew','Renewals'],['req','Requests'],['price','Prices']];
PAGES.chatgpt=async function(qs){const t=qs.get('t')||'home';const o=await api('cgb');
 main.innerHTML='<div class="ph"><h1>🤖 ChatGPT Business</h1>'+(o.running?'<span class="pill p-green">bot running</span>':'<span class="pill p-red">bot not running</span>')+'</div>'+
 '<div class="tabs2 solo">'+CG_T.map((x)=>'<button class="'+(t===x[0]?'on':'')+'" onclick="go(\\'chatgpt?t='+x[0]+'\\')">'+x[1]+(x[0]==='act'&&o.to_activate?' <b class="cnt">'+o.to_activate+'</b>':x[0]==='req'&&(o.email_requests+o.late_requests)?' <b class="cnt">'+(o.email_requests+o.late_requests)+'</b>':'')+'</button>').join('')+'</div><div id="cgB"></div>';
 await (CG[t]||CG.home)(o,qs);};
const seatRow=(r)=>'<div class="sr" data-o="'+r.order_id+'">'+avatar(r.email,38)+'<div class="sr-m"><b>'+esc(r.email)+'</b><span>'+(r.username?'@'+esc(r.username):esc(r.first_name||r.user_id))+' · #'+r.order_id+(r.workspace?' · '+esc(r.workspace):'')+'</span></div>'+
 '<div class="sr-r">'+badge(r.status)+'<span>'+esc(r.start_date||'')+' → <b>'+esc(r.end_date||'')+'</b></span>'+(r.renew_intent==='yes'?'<span class="pill p-green">renews</span>':r.renew_intent==='no'?'<span class="pill p-red">won\\'t renew</span>':'')+'</div></div>';
const bindSeats=(el)=>el.querySelectorAll('.sr[data-o]').forEach((x)=>x.onclick=()=>seatDrawer(x.dataset.o));
const CG={
 async home(o){$('#cgB').innerHTML='<div class="grid g6">'+[['Active seats',num(o.active),'go(\\'chatgpt?t=seats\\')'],['To activate now',num(o.to_activate),'go(\\'chatgpt?t=act\\')'],['Paid early',num(o.paid_early),'go(\\'chatgpt?t=act\\')'],
  ['Ending today',num(o.ending_today),'go(\\'chatgpt?t=seats&tab=ending\\')'],['Ending tomorrow',num(o.ending_tomorrow),'go(\\'chatgpt?t=seats&tab=ending\\')'],['Ending in 7 days',num(o.ending_7),'go(\\'chatgpt?t=seats&tab=ending\\')']]
  .map((x)=>'<div class="card kpi click" onclick="'+x[2]+'"><span class="l">'+x[0]+'</span><div class="v">'+x[1]+'</div></div>').join('')+'</div>'+
  '<div class="grid g2"><div class="card"><h2>Price</h2><div class="list"><div><span>Shop price / month</span><b>'+money(o.monthly_price)+'</b></div>'+(o.cycle?'<div><span>A seat bought today</span><b>'+o.cycle.days+' days · '+money(o.cycle.price)+'</b></div>':'')+'<div><span>Sales 30 days</span><b>'+money(o.revenue_30)+'</b></div></div><p><a href="#chatgpt?t=price">Change prices →</a></p></div>'+
  '<div class="card"><h2>Waiting for you</h2><div class="list"><div><a href="#chatgpt?t=act">🔴 Seats to activate</a><b>'+o.to_activate+'</b></div><div><a href="#chatgpt?t=req">📩 Email change requests</a><b>'+o.email_requests+'</b></div><div><a href="#chatgpt?t=req">⏰ Late renewal requests</a><b>'+o.late_requests+'</b></div><div><a href="#chatgpt?t=renew">🔄 Renewals board</a><b>→</b></div></div></div></div>';},
 async act(o){const r=await api('cgb/seats?tab=pending');const now=r.rows.filter((x)=>x.start_date<=r.today),later=r.rows.filter((x)=>x.start_date>r.today);
  const row=(x)=>'<div class="sr">'+avatar(x.email,38)+'<div class="sr-m" data-o="'+x.order_id+'"><b>'+esc(x.email)+'</b><span>'+(x.username?'@'+esc(x.username):esc(x.first_name||x.user_id))+' · #'+x.order_id+(x.renewed_from?' · 🔄 renewal':' · 🆕 new')+' · '+esc(x.start_date)+' → '+esc(x.end_date)+(x.total_price?' · '+money(x.total_price)+' '+esc(x.payment_method||''):'')+'</span></div>'+
   '<div class="sr-r"><button class="btn pri" data-act="'+x.order_id+'">✅ Activate</button><button class="btn" data-open="'+x.order_id+'">Open</button></div></div>';
  $('#cgB').innerHTML='<div class="card"><h2>🔴 Activate now <span class="muted small">'+now.length+'</span></h2><p class="muted small">Put the email in the workspace, then tap ✅ — the customer gets the "activated" message.</p>'+(now.map(row).join('')||'<div class="muted">✅ Nothing to activate.</div>')+'</div>'+
  '<div class="card"><h2>🔵 Paid early <span class="muted small">'+later.length+' — activate on their start date</span></h2>'+(later.map(row).join('')||'<div class="muted">—</div>')+'</div>';
  $('#cgB').querySelectorAll('[data-act]').forEach((b)=>b.onclick=async()=>{if(!confirm('Activate #'+b.dataset.act+' and tell the customer?'))return;await act(b,()=>apiPost('seat/'+b.dataset.act+'/activate'));toast('✅ Activated');PAGES.chatgpt(route().qs);});
  $('#cgB').querySelectorAll('[data-open],.sr-m[data-o]').forEach((b)=>b.onclick=()=>seatDrawer(b.dataset.open||b.dataset.o));},
 async seats(o,qs){const tab=qs.get('tab')||'active',p=+(qs.get('p')||0),q=qs.get('q')||'';const r=await api('cgb/seats?tab='+tab+'&q='+encodeURIComponent(q)+'&p='+p);
  $('#cgB').innerHTML='<div class="card flush"><div class="tabs2">'+[['active','Active'],['ending','Ending ≤ 7 days'],['pending','Waiting'],['ended','Ended'],['all','All']].map((x)=>'<button class="'+(tab===x[0]?'on':'')+'" onclick="go(\\'chatgpt?t=seats&tab='+x[0]+'\\')">'+x[1]+'</button>').join('')+'</div>'+
  '<div class="bar2"><input id="cgq" placeholder="🔎  Email, @username, order # or Telegram id" value="'+esc(q)+'"><span class="muted small">'+num(r.total)+' seat(s)</span></div><div class="srl">'+(r.rows.map(seatRow).join('')||'<div class="empty">Nothing here.</div>')+'</div>'+
  '<div class="pager">'+(p>0?'<button onclick="go(\\'chatgpt?t=seats&tab='+tab+'&q='+encodeURIComponent(q)+'&p='+(p-1)+'\\')">← Previous</button>':'')+((p+1)*50<r.total?'<button onclick="go(\\'chatgpt?t=seats&tab='+tab+'&q='+encodeURIComponent(q)+'&p='+(p+1)+'\\')">Next →</button>':'')+'</div></div>';
  $('#cgq').onkeydown=(e)=>{if(e.key==='Enter')go('chatgpt?t=seats&tab='+tab+'&q='+encodeURIComponent(e.target.value.trim()));};bindSeats($('#cgB'));},
 async renew(){const b=await api('cgb/renewals');const sec=(t,list,note)=>'<div class="card"><h2>'+t+' <span class="muted small">'+list.length+'</span></h2>'+(note?'<p class="muted small">'+note+'</p>':'')+(list.map((x)=>'<div class="sr" data-o="'+x.order_id+'">'+avatar(x.email,36)+'<div class="sr-m"><b>'+esc(x.email)+'</b><span>'+(x.username?'@'+esc(x.username):esc(x.first_name||x.user_id))+' · ends '+esc(x.end_date)+'</span></div><div class="sr-r">'+
   (x.next?'<span class="pill p-green">paid · #'+x.next.order_id+'</span><span>'+esc(x.next.start_date)+' → '+esc(x.next.end_date)+'</span>':x.renew_intent==='yes'?'<span class="pill p-blue">said yes, not paid</span>':x.renew_intent==='no'?'<span class="pill p-red">won\\'t renew</span>':'<span class="pill p-grey">no answer</span>')+'</div></div>').join('')||'<div class="muted">—</div>')+'</div>';
  $('#cgB').innerHTML=sec('💙 Paid',b.paid,'Activate them when their new cycle opens (To activate tab).')+sec('🟡 Said yes, not paid yet',b.unpaid)+sec('⚪ No answer',b.silent)+sec('🔴 Won\\'t renew',b.declined);bindSeats($('#cgB'));},
 async req(){const r=await api('cgb/requests');
  $('#cgB').innerHTML='<div class="card"><h2>📩 Email change requests <span class="muted small">'+r.email.length+'</span></h2>'+(r.email.map((x)=>'<div class="sr">'+avatar(x.username||x.user_id,36)+'<div class="sr-m"><b>'+esc(x.old_email)+' → '+esc(x.new_email)+'</b><span>'+(x.username?'@'+esc(x.username):x.user_id)+' · #'+x.order_id+' · ends '+esc(x.end_date||'')+' · '+when(x.created_at)+'</span></div><div class="sr-r"><button class="btn pri" data-e="'+x.id+'" data-ok="1">✅ Approve</button><button class="btn danger" data-e="'+x.id+'" data-ok="0">Refuse</button></div></div>').join('')||'<div class="muted">✅ None.</div>')+'</div>'+
  '<div class="card"><h2>⏰ Late renewal requests <span class="muted small">'+r.late.length+'</span></h2><p class="muted small">The seat already ended; agreeing lets the customer pay the days left of its cycle.</p>'+(r.late.map((x)=>'<div class="sr">'+avatar(x.username||x.user_id,36)+'<div class="sr-m"><b>'+esc(x.email)+'</b><span>'+(x.username?'@'+esc(x.username):x.user_id)+' · ended '+esc(x.end_date||'')+(x.quote?' · would pay '+money(x.quote.price)+' for '+x.quote.days+' days':'')+'</span></div><div class="sr-r"><button class="btn pri" data-l="'+x.id+'" data-ok="1">✅ Agree</button><button class="btn danger" data-l="'+x.id+'" data-ok="0">Refuse</button></div></div>').join('')||'<div class="muted">✅ None.</div>')+'</div>';
  $('#cgB').querySelectorAll('[data-e],[data-l]').forEach((b)=>b.onclick=async()=>{const ok=b.dataset.ok==='1';if(!confirm(ok?'Approve?':'Refuse? The customer is told.'))return;
   const r2=await act(b,()=>apiPost('cgb/'+(b.dataset.e?'emailreq/'+b.dataset.e:'latereq/'+b.dataset.l),{approve:ok}));toast(ok?'✅ Done':'Refused');PAGES.chatgpt(route().qs);});},
 async price(){const p=await api('cgb/prices');
  $('#cgB').innerHTML='<div class="grid g2"><div class="card"><h2>Shop price</h2><p class="muted small">Monthly price of a seat for everyone (a seat bought mid-cycle pays only its days).</p><div class="row"><input id="cgM" type="number" step="0.01" value="'+p.monthly+'" style="width:140px"><span>$ / month</span><button class="btn pri" id="cgMs">Save</button></div></div>'+
  '<div class="card"><h2>Custom price for a customer</h2><div class="row"><input id="cgU" placeholder="Telegram id or @username" style="flex:1"><input id="cgP" type="number" step="0.01" placeholder="$ / month" style="width:110px"></div><div class="row"><input id="cgN" placeholder="Note (optional, e.g. reseller)" style="flex:1"><button class="btn pri" id="cgPs">Set</button></div></div></div>'+
  '<div class="card"><h2>Custom prices <span class="muted small">'+p.custom.length+'</span></h2>'+table([{t:'Customer',f:(r)=>(r.username?'@'+esc(r.username):esc(r.first_name||''))+' <span class="muted small">'+r.user_id+'</span>'},{t:'Price',num:1,f:(r)=>'<b>'+money(r.monthly_price)+'</b> / month'},{t:'Note',f:(r)=>esc(r.note||'')},{t:'',f:(r)=>'<button class="btn danger" data-rm="'+r.user_id+'">Remove</button>'}],p.custom)+'</div>';
  $('#cgMs').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('cgb/prices',{monthly:$('#cgM').value}));toast('✅ Shop price saved');};
  $('#cgPs').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('cgb/prices',{user:$('#cgU').value,price:$('#cgP').value,note:$('#cgN').value}));toast('✅ Custom price set');CG.price();};
  $('#cgB').querySelectorAll('[data-rm]').forEach((b)=>b.onclick=async()=>{if(!confirm('Remove this custom price?'))return;await act(b,()=>apiPost('cgb/prices',{remove:b.dataset.rm}));CG.price();});}};
// ═══ V167.89 — 🛠 ChatGPT Business admin, like the bot's /admin panel ═══
CG_T.splice(1,0,['tools','🛠 Admin'],['old','🧹 Old orders']);
const cgDay=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const cgWho=(x)=>x.username?'@'+esc(x.username):esc(x.first_name||x.user_id||'');
function askSeat(title,then){drawer(title,'<p class="muted">Order number or the seat\\'s email:</p><div class="row"><input id="asQ" placeholder="23586  or  sara@gmail.com" style="flex:1"><button class="btn pri" id="asGo">Open</button></div><div id="asR"></div>');
 const go=async()=>{const v=$('#asQ').value.trim().replace('#','');if(!v)return;if(/^\\d+$/.test(v))return then(v);
  const r=await api('seats/find?q='+encodeURIComponent(v));if(r.rows.length===1)return then(r.rows[0].order_id);
  $('#asR').innerHTML=(r.rows.map((x,i)=>'<div class="sr click" data-i="'+i+'">'+avatar(x.email,34)+'<div class="sr-m"><b>'+esc(x.email)+'</b><span>#'+x.order_id+' · '+esc(x.status)+' · ends '+esc(x.end_date)+'</span></div></div>').join('')||'<div class="muted">Nothing found.</div>');
  $('#asR').querySelectorAll('[data-i]').forEach((el)=>el.onclick=()=>then(r.rows[el.dataset.i].order_id));};
 $('#asGo').onclick=go;$('#asQ').onkeydown=(e)=>{if(e.key==='Enter')go();};setTimeout(()=>$('#asQ').focus(),100);}
async function endingDrawer(day){const r=await api('cgb/ending?day='+encodeURIComponent(day||cgDay(0)));const pn=(await api('cgb/panels')).panels;
 drawer('🗓 Ending on '+r.day,'<div class="row"><input type="date" id="edD" value="'+r.day+'">'+[['Today',0],['Tomorrow',1],['+3',3],['+7',7]].map((x)=>'<button class="chip" data-d="'+cgDay(x[1])+'">'+x[0]+'</button>').join('')+'</div>'+
 '<p class="muted small">'+r.rows.length+' seat(s)</p>'+(r.rows.map((x)=>'<div class="sr click" data-o="'+x.order_id+'">'+avatar(x.email,34)+'<div class="sr-m"><b>'+esc(x.email)+'</b><span>'+cgWho(x)+(x.order_id?' · #'+x.order_id:' · manual')+(x.workspace?' · '+esc(x.workspace):'')+'</span></div><div class="sr-r">'+badge(x.status)+(x.renew_intent==='yes'?'<span class="pill p-green">renews</span>':x.renew_intent==='no'?'<span class="pill p-red">won\\'t renew</span>':'')+'</div></div>').join('')||'<div class="empty">No seat ends that day.</div>')+
 (r.rows.length?'<div class="act"><h3>🔀 Move all of them to another day</h3><div class="row"><input type="date" id="edTo"><input id="edP" list="edPL" placeholder="Panel (keep theirs)"><datalist id="edPL">'+pn.map((p)=>'<option value="'+esc(p.name)+'">').join('')+'</datalist></div><label class="chk"><input type="checkbox" id="edT"> tell each customer</label><div class="row"><button class="btn pri" id="edGo">Move '+r.rows.length+' seat(s)</button></div></div>':''));
 $('#edD').onchange=()=>endingDrawer($('#edD').value);document.querySelectorAll('#db [data-d]').forEach((b)=>b.onclick=()=>endingDrawer(b.dataset.d));
 document.querySelectorAll('#db .sr[data-o]').forEach((el)=>el.onclick=()=>{if(+el.dataset.o)seatDrawer(el.dataset.o);});
 const g=$('#edGo');if(g)g.onclick=async()=>{const to=$('#edTo').value;if(!to)return toast('Choose the new day',true);if(!confirm(r.rows.length+' seat(s): '+r.day+' → '+to+' ?'))return;
  const x=await act(g,()=>apiPost('cgb/moveday',{from:r.day,to:to,panel:$('#edP').value.trim(),tell:$('#edT').checked}));toast('✅ '+x.moved+' moved'+(x.told?' · '+x.told+' told':''));endingDrawer(to);};}
async function addSeatDrawer(){const pn=(await api('cgb/panels')).panels;
 drawer('➕ Add a seat','<p class="muted small">For a seat with no order in the bot (given by hand, reseller, replacement). It is active straight away; the customer is not messaged.</p>'+
 '<div class="fg"><label>Customer<input id="adU" placeholder="Telegram id or @username"></label><label>Email<input id="adE" type="email" placeholder="name@gmail.com"></label><label>Ends on<input id="adD" type="date" value="'+cgDay(30)+'"></label><label>Panel<input id="adP" list="adPL" placeholder="workspace name"><datalist id="adPL">'+pn.map((p)=>'<option value="'+esc(p.name)+'">').join('')+'</datalist></label></div>'+
 '<div class="row">'+[['30 days',30],['60 days',60],['90 days',90]].map((x)=>'<button class="chip" data-n="'+x[1]+'">'+x[0]+'</button>').join('')+'</div><div class="row"><button class="btn pri big" id="adGo">➕ Add the seat</button></div>');
 document.querySelectorAll('#db [data-n]').forEach((b)=>b.onclick=()=>{$('#adD').value=cgDay(+b.dataset.n);});
 $('#adGo').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('cgb/addseat',{user:$('#adU').value,email:$('#adE').value,end:$('#adD').value,panel:$('#adP').value}));toast('✅ Seat added · '+r.days+' days');closeDrawer();};}
async function checkDrawer(){const r=await api('cgb/check');
 drawer('🔎 Renewals check','<div class="list"><div><span>Paid renewals waiting</span><b>'+r.checked+'</b></div><div><span>✅ Dates right</span><b>'+r.ok+'</b></div><div><span>⚠️ To look at</span><b>'+r.bad.length+'</b></div><div><span>🧩 Renewal on a different email</span><b>'+r.mismatched.length+'</b></div></div>'+
 (r.bad.length?'<h3>⚠️ Dates to look at</h3>'+r.bad.map((b)=>'<div class="sr click" data-o="'+b.order_id+'"><div class="sr-m"><b>#'+b.order_id+' · '+esc(b.who)+'</b><span>'+esc(b.email||'')+'<br>has '+esc(b.has.start)+' → '+esc(b.has.end)+' ('+b.has.days+' d) · paid '+money(b.has.paid)+(b.should?'<br>should be '+esc(b.should.start)+' → <b>'+esc(b.should.end)+'</b>':'')+'</span></div></div>').join(''):'')+
 (r.mismatched.length?'<h3>🧩 "Renewals" on another email</h3><p class="muted small">They were new seats linked to an old one by mistake.</p>'+r.mismatched.map((m)=>'<div class="sr"><div class="sr-m"><b>'+esc(m.email)+'</b><span>'+(m.order_id?'#'+m.order_id:'manual')+' · linked to '+esc(m.prev_email)+' · '+esc(m.start_date)+' → '+esc(m.end_date)+'</span></div><div class="sr-r"><button class="btn" data-ul="'+m.id+'">🆕 Treat as new</button></div></div>').join(''):'')+
 (!r.bad.length&&!r.mismatched.length?'<div class="empty">✅ Everything is right.</div>':''));
 document.querySelectorAll('#db .sr[data-o]').forEach((el)=>el.onclick=()=>seatDrawer(el.dataset.o));
 document.querySelectorAll('#db [data-ul]').forEach((b)=>b.onclick=async()=>{if(!confirm('Remove the wrong renewal link?'))return;await act(b,()=>apiPost('cgb/unlink/'+b.dataset.ul));toast('✅ Done');checkDrawer();});}
CG.tools=async function(o){const tile=(ic,t,n,fn,cls)=>'<button class="tile'+(cls?' '+cls:'')+'" onclick="'+fn+'"><span class="ti">'+ic+'</span><b>'+t+'</b>'+(n!=null?'<em>'+n+'</em>':'')+'</button>';
 $('#cgB').innerHTML='<div class="card"><h2>🛠 Admin</h2><div class="hint3"><span>🟢 Active <b>'+num(o.active)+'</b></span><span>⏳ Waiting <b>'+num(o.to_activate+o.paid_early)+'</b></span><span>🗓 Today <b>'+num(o.ending_today)+'</b> · tomorrow <b>'+num(o.ending_tomorrow)+'</b></span></div>'+
 '<div class="tiles">'+tile('🔴','To activate',o.to_activate,'go(\\'chatgpt?t=act\\')','red')+tile('🧹','Old orders',null,'go(\\'chatgpt?t=old\\')')+
 tile('🗓','Ending today',o.ending_today,'endingDrawer(cgDay(0))')+tile('🗓','Tomorrow',o.ending_tomorrow,'endingDrawer(cgDay(1))')+tile('🗓','In 3 days',null,'endingDrawer(cgDay(3))')+tile('🗓','In 7 days',null,'endingDrawer(cgDay(7))')+tile('📅','Other day',null,'endingDrawer()')+
 tile('💙','Paid renewals',null,'go(\\'chatgpt?t=renew\\')')+tile('📩','Email requests',o.email_requests,'go(\\'chatgpt?t=req\\')')+tile('⏰','Late renewals',o.late_requests,'go(\\'chatgpt?t=req\\')')+
 tile('➕','Add a seat',null,'addSeatDrawer()')+tile('📧','Change an email',null,'askSeat(\\'📧 Change an email\\',seatDrawer)')+tile('✏️','Change dates',null,'askSeat(\\'✏️ Change dates\\',seatDrawer)')+tile('🖥','Change a panel',null,'askSeat(\\'🖥 Change a panel\\',seatDrawer)')+
 tile('🔎','Check renewals',null,'checkDrawer()')+tile('🔀','Move a day',null,'endingDrawer()')+tile('🔄','Renewals board',null,'go(\\'chatgpt?t=renew\\')')+tile('💰','Prices',null,'go(\\'chatgpt?t=price\\')')+'</div></div>';};
CG.old=async function(o,qs){const days=qs.get('d')||'30';const r=await api('cgb/old?days='+days);
 $('#cgB').innerHTML='<div class="card"><h2>🧹 Old orders waiting for activation</h2><p class="muted small">Seats that were never activated. <b>Remove</b> takes them off every list (here and in the bot) — the customer is not told and nothing is refunded; they stay in history as cancelled.</p>'+
 '<div class="tabs2">'+[['7','> 7 days'],['14','> 14 days'],['30','> 30 days'],['60','> 60 days'],['90','> 90 days'],['0','All waiting']].map((x)=>'<button class="'+(days===x[0]?'on':'')+'" onclick="go(\\'chatgpt?t=old&d='+x[0]+'\\')">'+x[1]+'</button>').join('')+'</div>'+
 '<div class="bar2"><label class="chk"><input type="checkbox" id="olA"> Select all '+r.rows.length+'</label><span class="muted small" id="olN">0 selected</span></div>'+
 '<div class="srl">'+(r.rows.map((x)=>'<div class="sr"><input type="checkbox" class="olc" value="'+x.id+'"><div class="sr-m click" data-o="'+x.order_id+'"><b>'+esc(x.email||'—')+'</b><span>'+cgWho(x)+(x.order_id?' · #'+x.order_id:' · manual')+(x.renewed_from?' · 🔄 renewal':'')+' · '+esc(x.start_date||'')+' → '+esc(x.end_date||'')+(x.total_price?' · '+money(x.total_price)+' '+esc(x.payment_method||''):'')+'</span></div><div class="sr-r"><span class="muted small">'+when(x.order_at||x.created_at)+'</span></div></div>').join('')||'<div class="empty">✅ No old waiting order.</div>')+'</div>'+
 (r.rows.length?'<div class="stick"><button class="btn danger" id="olRm">🗑 Remove selected</button><button class="btn" id="olRf">❌ Cancel + refund (customer told)</button></div>':'')+'</div>';
 const cnt=()=>{const n=$('#cgB').querySelectorAll('.olc:checked').length;$('#olN').textContent=n+' selected';return n;};
 $('#olA').onchange=(e)=>{$('#cgB').querySelectorAll('.olc').forEach((c)=>c.checked=e.target.checked);cnt();};$('#cgB').querySelectorAll('.olc').forEach((c)=>c.onchange=cnt);
 $('#cgB').querySelectorAll('.sr-m[data-o]').forEach((el)=>el.onclick=()=>{if(+el.dataset.o)seatDrawer(el.dataset.o);});
 const run=async(b,refund)=>{const ids=[...$('#cgB').querySelectorAll('.olc:checked')].map((c)=>+c.value);if(!ids.length)return toast('Select orders first',true);
  if(!confirm(refund?'Cancel '+ids.length+' order(s), refund them to the wallet and tell each customer?':'Remove '+ids.length+' order(s)? The customers are not told, nothing is refunded.'))return;
  const x=await act(b,()=>apiPost('cgb/remove',{ids:ids,refund:refund,tell:refund}));toast('✅ '+x.removed+' removed'+(x.refunded?' · '+money(x.refunded)+' refunded':'')+(x.skipped?' · '+x.skipped+' skipped':''));PAGES.chatgpt(route().qs);};
 const a=$('#olRm');if(a){a.onclick=()=>run(a,false);$('#olRf').onclick=()=>run($('#olRf'),true);}};
// the "To activate" rows get a 🗑 too
const _cgAct=CG.act;CG.act=async function(o,qs){await _cgAct(o,qs);
 $('#cgB').querySelectorAll('[data-open]').forEach((b)=>{const rm=document.createElement('button');rm.className='btn';rm.title='Remove (not told, no refund)';rm.textContent='🗑';
  rm.onclick=async(e)=>{e.stopPropagation();if(!confirm('Remove order #'+b.dataset.open+'? The customer is not told, nothing is refunded.'))return;
   const sid=(await api('cgb/old?days=0')).rows.find((x)=>String(x.order_id)===String(b.dataset.open));if(!sid)return toast('Not waiting anymore',true);
   await act(rm,()=>apiPost('cgb/remove',{ids:[sid.id]}));toast('🗑 Removed');PAGES.chatgpt(route().qs);};b.after(rm);});
 const h=$('#cgB').querySelector('.card h2');if(h){const l=document.createElement('a');l.href='#chatgpt?t=old';l.className='small';l.style.marginLeft='auto';l.textContent='🧹 Old orders →';h.style.display='flex';h.style.gap='8px';h.appendChild(l);}};
// the seat drawer gets 🖥 Panel and 🗑 Remove
const _seatDrawer=seatDrawer;seatDrawer=async function(id){await _seatDrawer(id);let s;try{s=await api('seat/'+id);}catch(_){return;}const pn=(await api('cgb/panels').catch(()=>({panels:[]}))).panels;
 const box=document.createElement('div');box.innerHTML='<div class="act"><h3>🖥 Panel</h3><div class="row"><input id="saPn" list="saPL" placeholder="'+esc(s.workspace||s.panel||'workspace')+'" style="flex:1"><datalist id="saPL">'+pn.map((p)=>'<option value="'+esc(p.name)+'">').join('')+'</datalist><button class="btn" id="saPnB">Move</button></div><p class="muted small">The customer is not told.</p></div>'+
 (s.status==='pending'?'<div class="act"><h3>🗑 Remove</h3><p class="muted small">An old order that will never be activated: off every list, the customer is not told, nothing refunded.</p><div class="row"><button class="btn danger" id="saRm">Remove the order</button></div></div>':'');
 const out=$('#saOut');if(out)out.before(box);else $('#db').appendChild(box);
 $('#saPnB').onclick=async(e)=>{const n=$('#saPn').value.trim();if(!n)return;await act(e.currentTarget,()=>apiPost('cgb/panel',{ref:String(id),name:n}));toast('✅ Moved to '+n);seatDrawer(id);};
 const rm=$('#saRm');if(rm)rm.onclick=async()=>{if(!confirm('Remove order #'+id+'?'))return;const w=(await api('cgb/old?days=0')).rows.find((x)=>String(x.order_id)===String(id));if(!w)return toast('Not waiting anymore',true);await act(rm,()=>apiPost('cgb/remove',{ids:[w.id]}));toast('🗑 Removed');closeDrawer();if(route().page==='chatgpt')PAGES.chatgpt(route().qs);};};
// ═══ V167.90 — 🎨 Canva page ═══
NAV.splice(NAV.findIndex((n)=>n[0]==='chatgpt')+1,0,['canva','🎨','Canva']);
const cvTitle=(t)=>typeof rt==='function'?rt(t):esc(String(t||'').replace(/\\[emoji:\\d+\\]/gi,''));
PAGES.canva=async function(){const c=await api('canva');
 const pn=(id)=>{const p=c.panels.find((x)=>x.id===id);return p?p.name:id;};
 main.innerHTML='<div class="ph"><h1>🎨 Canva</h1>'+(c.available?'<span class="pill p-green">automatic</span>':'<span class="pill p-red">automation off (browser missing)</span>')+'</div>'+
 '<div class="card"><h2>🛒 Products <span class="muted small">which team each one invites into</span></h2><p class="muted small">A product with its own panels invites ONLY there (the next one when a team is full). A product without panels uses the shared ones (those no product took). Every paid order is invited by itself.</p>'+
 (c.products.map((p)=>'<div class="cvp"><div class="cvh"><b>'+cvTitle(p.title)+'</b><span>'+money(p.price)+' · #'+p.id+' · '+p.sold30+' sold in 30 d'+(p.active?'':' · hidden')+'</span></div>'+
  '<div class="chips">'+c.panels.map((x)=>'<button class="chip'+(p.own.includes(x.id)?' on':'')+'" data-p="'+p.id+'" data-x="'+x.id+'">'+(p.own.includes(x.id)?'✅ ':'')+esc(x.name)+(x.full?' ⛔':'')+(x.logged_in?'':' 🔴')+'</button>').join('')+'<button class="chip" data-nw="'+p.id+'">➕ New Canva account for it</button></div>'+
  '<div class="muted small">→ invites go to <b>'+(p.pool.map((x)=>esc(pn(x))).join(' → ')||'—')+'</b>'+(p.own.length?'':' (shared)')+'</div></div>').join('')||'<div class="empty">No product with "Canva" in its name.</div>')+'</div>'+
 '<div class="card"><h2>🎨 Panels <span class="muted small">a Canva team holds 50 people</span></h2>'+c.panels.map((x)=>{const usedBy=c.products.filter((p)=>p.own.includes(x.id));return '<div class="sr">'+avatar(x.name,38)+'<div class="sr-m"><b>'+esc(x.name)+(x.active?' <span class="pill p-blue">main</span>':'')+'</b><span>'+(x.logged_in?'🔐 logged in':'🔴 not logged in')+(x.count!=null?' · '+x.count+'/50':'')+(x.full?' · ⛔ full':'')+' · '+(usedBy.length?'for '+usedBy.map((p)=>'#'+p.id).join(', '):'shared')+'</span></div><div class="sr-r">'+
  (x.full?'<button class="btn" data-a="unfull" data-id="'+x.id+'">✔ Not full</button>':'')+(!x.active&&x.logged_in?'<button class="btn" data-a="use" data-id="'+x.id+'">Make main</button>':'')+(c.login_url?'<button class="btn" data-a="login" data-id="'+x.id+'">🔁 Log in</button>':'')+'</div></div>';}).join('')+
 '<div class="row" style="margin-top:10px"><button class="btn pri" id="cvNew">🔐 Log in a NEW Canva account</button></div></div>';
 const post=async(b,body)=>{const r=await act(b,()=>apiPost('canva',body));return r;};
 main.querySelectorAll('[data-x]').forEach((b)=>b.onclick=async()=>{const p=c.products.find((y)=>String(y.id)===b.dataset.p);const own=p.own.includes(b.dataset.x)?p.own.filter((z)=>z!==b.dataset.x):p.own.concat([b.dataset.x]);await post(b,{action:'product',product:p.id,panels:own});toast('✅ Saved');PAGES.canva();});
 const openLogin=(made)=>{toast('🔐 '+made+' — log in with the new Canva account');if(c.login_url)window.open(c.login_url,'_blank','noopener');};
 main.querySelectorAll('[data-nw]').forEach((b)=>b.onclick=async()=>{if(!confirm('Make a new panel for this product and log in a new Canva account?'))return;const r=await post(b,{action:'new',product:b.dataset.nw});openLogin(r.made);PAGES.canva();});
 $('#cvNew').onclick=async(e)=>{const r=await post(e.currentTarget,{action:'new'});openLogin(r.made);PAGES.canva();};
 main.querySelectorAll('[data-a]').forEach((b)=>b.onclick=async()=>{await post(b,{action:b.dataset.a,id:b.dataset.id});if(b.dataset.a==='login'&&c.login_url){window.open(c.login_url,'_blank','noopener');toast('🔐 Log in with that panel\\'s Canva account');}else toast('✅ Done');PAGES.canva();});};
// ═══ V167.91 — 🍪 cookies for Canva panels + 🅰️ Autodesk ═══
NAV.forEach((n)=>{if(n[0]==='canva')n[2]='Canva · Autodesk';});
function cookieDrawer(title,hint,send){drawer(title,'<p class="muted small">'+hint+'</p><ol class="small muted"><li>Chrome → log in to that account and open the page above.</li><li>Cookie-Editor → <b>Export</b> → <b>JSON</b>.</li><li>Paste it here (or choose the exported file).</li></ol>'+
 '<textarea id="ckT" rows="8" placeholder="[ { &quot;name&quot;: … } ]" style="width:100%;font-family:monospace;font-size:12px" autocomplete="off" spellcheck="false"></textarea><div class="row"><input type="file" id="ckF" accept=".json,.txt"><button class="btn pri" id="ckGo">🍪 Save & check</button></div><p class="muted small">It is checked from the server (10–30 s). Nothing is stored in this phone or browser.</p>');
 $('#ckF').onchange=async(e)=>{const f=e.target.files[0];if(f)$('#ckT').value=await f.text();};
 $('#ckGo').onclick=async(e)=>{const t=$('#ckT').value.trim();if(!t)return toast('Paste the export first',true);const r=await act(e.currentTarget,()=>send(t));$('#ckT').value='';closeDrawer();toast('✅ Saved'+(r&&r.made?' · '+r.made:''));PAGES.canva();};}
const _cvPage=PAGES.canva;PAGES.canva=async function(){await _cvPage();
 // Canva: 🍪 per product and per panel
 main.querySelectorAll('[data-nw]').forEach((b)=>{const c=document.createElement('button');c.className='chip';c.textContent='🍪 New panel by cookies';c.onclick=()=>cookieDrawer('🍪 New Canva panel for this product','canva.com/settings/people — the other Canva account (its team).',(t)=>apiPost('canva',{action:'cookies',product:b.dataset.nw,text:t}));b.after(c);});
 main.querySelectorAll('[data-a="login"]').forEach((b)=>{const c=document.createElement('button');c.className='btn';c.textContent='🍪';c.title='Cookies';c.onclick=()=>cookieDrawer('🍪 Canva cookies','canva.com/settings/people — the Canva account of this panel.',(t)=>apiPost('canva',{action:'cookies',id:b.dataset.id,text:t}));b.after(c);});
 // Autodesk
 let a;try{a=await api('autodesk');}catch(_){return;}
 const box=document.createElement('div');box.className='card';
 box.innerHTML='<h2>🅰️ Autodesk <span class="muted small">'+(a.available?'automatic':'off (browser missing)')+'</span></h2><p class="muted small">Every paid order of an Autodesk product: Invite users → any name → the email → every product ticked → Send invite. Autodesk then emails the customer.</p>'+
 (a.panels.map((x)=>'<div class="sr">'+avatar(x.name,38)+'<div class="sr-m"><b>'+esc(x.name)+(x.active?' <span class="pill p-blue">in use</span>':'')+'</b><span>'+(x.logged_in?'🔐 cookies ok':'🔴 no cookies')+(x.full?' · ⛔ no seats':'')+(x.last?' · last invite '+when(x.last):'')+'</span></div><div class="sr-r">'+
  '<button class="btn pri" data-ac="login" data-id="'+x.id+'">🔐 Log in</button><button class="btn" data-ac="ck" data-id="'+x.id+'">🍪</button><button class="btn" data-ac="check" data-id="'+x.id+'">🔄 Check</button>'+(x.full?'<button class="btn" data-ac="unfull" data-id="'+x.id+'">✔ Seats free</button>':'')+'<button class="btn danger" data-ac="remove" data-id="'+x.id+'">🗑</button></div></div>').join('')||'<div class="empty">No Autodesk panel yet.</div>')+
 '<div class="row" style="margin-top:10px"><button class="btn pri" id="adNewL">➕ Add an Autodesk panel (log in)</button><button class="btn" id="adNew">➕ by cookies</button></div><p class="muted small">🔐 Log in opens Autodesk running on the server: sign in there once (email, password, code), wait for User Management, then tap ✅. Autodesk keeps its sign-in inside the page, so this works better than cookies.</p>'+
 '<h3 style="margin-top:14px">Products</h3>'+(a.products.map((p)=>'<div class="sr"><div class="sr-m"><b>'+cvTitle(p.title)+'</b><span>'+money(p.price)+' · #'+p.id+(p.manual?' · added by hand':' · Autodesk in its name')+'</span></div>'+(p.manual?'<div class="sr-r"><button class="btn" data-pr="'+p.id+'">Remove</button></div>':'')+'</div>').join('')||'<div class="muted small">No product with Autodesk in its name.</div>')+
 '<div class="row"><input id="adPid" type="number" placeholder="Product id" style="width:140px"><button class="btn" id="adPAdd">➕ Make this product Autodesk</button></div>';
 main.appendChild(box);
 $('#adNewL').onclick=async(e)=>{const w=window.open('about:blank','_blank');const r=await act(e.currentTarget,()=>apiPost('autodesk',{action:'newlogin'}));if(w)w.location=r.url;else location.href=r.url;PAGES.canva();};
 $('#adNew').onclick=()=>cookieDrawer('➕ New Autodesk panel','manage.autodesk.com/uma/user-list/users with the Autodesk admin account — then ALSO accounts.autodesk.com: export both and paste them one after the other.',(t)=>apiPost('autodesk',{action:'cookies',text:t}));
 box.querySelectorAll('[data-ac]').forEach((b)=>b.onclick=async()=>{const ac=b.dataset.ac,id=b.dataset.id;
  if(ac==='login'){const w=window.open('about:blank','_blank');const r=await act(b,()=>apiPost('autodesk',{action:'login',id:id}));if(w)w.location=r.url;else location.href=r.url;return;}
  if(ac==='ck')return cookieDrawer('🍪 Autodesk cookies','manage.autodesk.com/uma/user-list/users with this panel\\'s admin account — then ALSO accounts.autodesk.com: export both and paste them one after the other.',(t)=>apiPost('autodesk',{action:'cookies',id:id,text:t}));
  if(ac==='remove'&&!confirm('Remove this Autodesk panel and its cookies?'))return;
  await act(b,()=>apiPost('autodesk',{action:ac,id:id}));toast(ac==='check'?'✅ User Management opens':'✅ Done');PAGES.canva();});
 box.querySelectorAll('[data-pr]').forEach((b)=>b.onclick=async()=>{await act(b,()=>apiPost('autodesk',{action:'product',product:b.dataset.pr,on:false}));PAGES.canva();});
 $('#adPAdd').onclick=async(e)=>{const v=$('#adPid').value;if(!v)return;await act(e.currentTarget,()=>apiPost('autodesk',{action:'product',product:v,on:true}));toast('✅ Product #'+v+' is Autodesk');PAGES.canva();};};
// ═══ V167.96 — 🧠 Dodo AI: the assistant inside the app ═══
NAV.splice(1,0,['ai','🧠','Dodo AI']);
const AI={busy:false,imgs:[],ctrl:null};
function aiMd(t){let h=esc(String(t||''));
 h=h.replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(new RegExp(String.fromCharCode(96)+'([^'+String.fromCharCode(96)+']+)'+String.fromCharCode(96),'g'),'<code>$1</code>').replace(/(https?:\\/\\/[^\\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>');
 h=h.replace(/^#{1,3} (.+)$/gm,'<b>$1</b>').replace(/^[-•] /gm,'• ');return h.replace(/\\n/g,'<br>');}
const aiPlain=(h)=>String(h||'').replace(/<br\\s*\\/?>/gi,'\\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
function aiBubble(role,html,extra){const d=document.createElement('div');d.className='aim '+(role==='user'?'usr':role==='event'?'ev':role==='error'?'er':'bot');d.innerHTML=(role==='bot'||role==='assistant'?'<div class="aia">🧠</div>':'')+'<div class="aib">'+html+'</div>'+(extra||'');$('#aiL').appendChild(d);aiDown();return d;}
function aiDown(){const l=$('#aiL');if(l)l.scrollTop=l.scrollHeight;}
function aiCard(kind,o){const c=document.createElement('div');c.className='aic';
 if(kind==='draft'){c.innerHTML='<div class="ach">💬 Reply to <b>'+esc(o.to||o.user_id)+'</b>'+(o.why?'<span class="muted small"> · '+esc(o.why)+'</span>':'')+'</div><div class="acb">'+esc(o.text)+'</div><div class="row"><button class="btn pri" data-k="ok">✅ Send</button><a class="btn" href="#inbox?src=support&id='+encodeURIComponent(o.user_id)+'">✏️ Open chat</a><button class="btn" data-k="no">✕</button></div>';
  c.querySelector('[data-k=ok]').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/approve',{draft_id:o.draft_id}));c.classList.add('done');c.querySelector('.row').innerHTML='<span class="ok">✅ Sent</span>';};}
 else if(kind==='stock'){c.innerHTML='<div class="ach">📦 <b>'+esc(o.product)+'</b> · +'+o.count+' (stock '+o.in_stock_now+' → '+o.after+')</div>'+(o.preview||[]).map((p)=>'<div class="acb mono">'+esc(p)+'</div>').join('')+'<div class="row"><button class="btn pri" data-k="ok">➕ Add to stock</button><button class="btn" data-k="no">✕</button></div>';
  c.querySelector('[data-k=ok]').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('ai/stock/approve',{draft_id:o.stock_draft_id}));c.classList.add('done');c.querySelector('.row').innerHTML='<span class="ok">✅ +'+(r.added||o.count)+' — now '+(r.now!=null?r.now:'')+'</span>';};}
 else{c.innerHTML='<div class="ach"><b>'+esc(aiPlain(o.title||o.kind))+'</b></div>'+(o.summary?'<div class="acs">'+esc(o.summary).replace(/\\n/g,'<br>')+'</div>':'')+(o.preview?'<div class="acb">'+esc(aiPlain(o.preview)).replace(/\\n/g,'<br>')+'</div>':'')+'<div class="row"><button class="btn pri" data-k="ok">'+esc(o.confirm||'✅ Do it')+'</button><button class="btn" data-k="no">✕ No</button></div>';
  c.querySelector('[data-k=ok]').onclick=async(e)=>{const r=await act(e.currentTarget,()=>apiPost('ai/action/approve',{action_id:o.action_id}));c.classList.add('done');c.querySelector('.row').innerHTML='<span class="ok">'+esc(r.message||'✅ Done')+'</span>';};}
 c.querySelector('[data-k=no]').onclick=()=>{c.classList.add('done');c.querySelector('.row').innerHTML='<span class="muted">✕ Rejected — say why so Dodo AI learns</span>';$('#aiT').focus();};
 $('#aiL').appendChild(c);aiDown();}
async function aiHistory(){const h=await api('ai/history?limit=60').catch(()=>({items:[]}));$('#aiL').innerHTML='';
 let any=false;for(const it of h.items||[]){if(it.role==='divider'){$('#aiL').innerHTML='';any=false;continue;}if(it.role==='auto')continue;any=true;
  if(it.role==='user')aiBubble('user',esc(it.content).replace(/\\n/g,'<br>')+(it.meta&&it.meta.images?' <span class="muted small">🖼×'+it.meta.images+'</span>':''));
  else if(it.role==='assistant')aiBubble('bot',aiMd(it.content));else if(it.role==='event')aiBubble('event',esc(it.content));else if(it.role==='error')aiBubble('error',esc(it.content));}
 if(!any)$('#aiL').innerHTML='<div class="aiw"><div style="font-size:42px">🧠</div><h2>Dodo AI</h2><p class="muted">Your shop partner. It builds products in your style, digs into customer problems and drafts the answers, and finds ways to sell more. You accept or reject — it learns.</p></div>';aiDown();}
async function aiSend(){if(AI.busy)return;const t=$('#aiT').value.trim();if(!t&&!AI.imgs.length)return;const imgs=AI.imgs.slice();AI.imgs=[];$('#aiP').innerHTML='';$('#aiT').value='';aiGrow();
 const w=$('#aiL').querySelector('.aiw');if(w)w.remove();
 aiBubble('user',esc(t).replace(/\\n/g,'<br>')+(imgs.length?'<div class="aiimgs">'+imgs.map((u)=>'<img src="'+u+'">').join('')+'</div>':''));
 const b=aiBubble('bot','<span class="aity"><i></i><i></i><i></i></span><span class="ais muted small"></span>');const body=b.querySelector('.aib');let txt='';
 AI.busy=true;$('#aiS').textContent='■';AI.ctrl=new AbortController();
 try{const r=await fetch('/admin/api/ai/chat/stream',{method:'POST',credentials:'same-origin',signal:AI.ctrl.signal,headers:{'Content-Type':'application/json','X-Idle':'0'},body:JSON.stringify({message:t||'(photo)',images:imgs,mode:'auto'})});
  if(r.status===423){lockApp();return;}if(!r.ok||!r.body)throw new Error('HTTP '+r.status);
  const rd=r.body.getReader();const dec=new TextDecoder();let buf='';
  const on=(ev)=>{if(ev.type==='status'){const s=b.querySelector('.ais');if(s)s.textContent=ev.text||'';}
   else if(ev.type==='delta'){txt+=ev.text||'';body.innerHTML=aiMd(txt);aiDown();}
   else if(ev.type==='draft')aiCard('draft',ev.draft);else if(ev.type==='stock_draft')aiCard('stock',ev.draft);else if(ev.type==='action')aiCard('action',ev.action);
   else if(ev.type==='image'){const d=document.createElement('div');d.className='aim bot';d.innerHTML='<div class="aia">🖼</div><div class="aib"><img class="aig" src="/admin/api/ai/gen/'+encodeURIComponent(ev.ref)+'"><div class="muted small">'+esc(ev.ref)+'</div></div>';$('#aiL').appendChild(d);aiDown();}
   else if(ev.type==='auto_reply')aiBubble('event','🤝 Answered '+esc(ev.to)+' by itself: “'+esc(ev.text)+'”');
   else if(ev.type==='auto_action')aiAuto(ev);
   else if(ev.type==='auto_credit')aiBubble('event','⚡️ Credited $'+ev.amount+' to '+esc(ev.user_id));
   else if(ev.type==='error'){body.innerHTML='<span class="er">⚠️ '+esc(ev.error)+'</span>'+(/key|مفتاح/i.test(ev.error||'')?' <a href="#" onclick="aiSettings();return false">⚙️ Add the key</a>':'');}
   else if(ev.type==='done'){if(!txt&&!body.querySelector('.er'))body.innerHTML=aiMd('✅');b.title=(ev.model||'')+(ev.tools&&ev.tools.length?' · '+ev.tools.join(', '):'');}};
  for(;;){const x=await rd.read();if(x.done)break;buf+=dec.decode(x.value,{stream:true});let i;while((i=buf.indexOf('\\n\\n'))>=0){const chunk=buf.slice(0,i);buf=buf.slice(i+2);const line=chunk.split('\\n').find((l)=>l.indexOf('data: ')===0);if(line){try{on(JSON.parse(line.slice(6)));}catch(_){}}}}
 }catch(e){if(e.name!=='AbortError')body.innerHTML='<span class="er">⚠️ '+esc(e.message)+'</span>';else body.innerHTML=aiMd(txt||'⏹');}
 finally{AI.busy=false;AI.ctrl=null;$('#aiS').textContent=document.querySelector('.gsend')?'↑':'➤';}}
function aiGrow(){const t=$('#aiT');if(!t)return;t.style.height='auto';t.style.height=Math.min(160,t.scrollHeight)+'px';}
function aiPic(file){return new Promise((ok)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',0.85));};im.onerror=()=>ok(null);im.src=fr.result;};fr.readAsDataURL(file);});}
async function aiSettings(){const k=await api('ai/ai-key').catch(()=>({}));const st=await api('ai/settings').catch(()=>({}));
 drawer('⚙️ Dodo AI settings','<div class="list"><div><span>AI</span><b>'+(k.provider?esc(k.provider):'— none')+'</b></div><div><span>OpenAI key</span><b>'+(k.openai?esc(k.openai)+' <span class="muted small">('+esc(k.source)+')</span>':'—')+'</b></div><div><span>Everyday model</span><b>'+esc(k.fast||'—')+'</b></div><div><span>Deep model</span><b>'+esc(k.deep||'—')+'</b></div></div>'+
 '<h3>🔑 OpenAI API key</h3><p class="muted small">Kept on the server only (never in this phone). Get it at platform.openai.com → API keys. It is checked before it is saved.</p>'+
 '<div class="row"><input id="akK" autocomplete="off" spellcheck="false" placeholder="sk-…" style="flex:1;-webkit-text-security:disc"><button class="btn pri" id="akS">Save</button></div>'+(k.source==='app'?'<div class="row"><button class="btn" id="akD">Remove the app key</button></div>':'')+
 '<h3>🤖 Model</h3><div class="row"><input id="akM" list="akML" value="'+esc(k.model||'')+'" placeholder="automatic (best available)" style="flex:1"><datalist id="akML"><option value="gpt-5"><option value="gpt-5-mini"><option value="gpt-4.1"><option value="gpt-4o"></datalist><button class="btn" id="akMS">Save</button></div><p class="muted small">Empty = automatic: a cheap model for everyday questions, a stronger one for analysis.</p>'+
 '<h3>💸 Daily budget</h3><div class="row"><input id="akB" type="number" min="0" max="100" step="0.5" value="'+esc(st.daily_budget_usd!=null?st.daily_budget_usd:'')+'" style="width:120px"><span class="muted small">$ per day'+(st.spent_today!=null?' · today $'+Number(st.spent_today).toFixed(2):'')+'</span><button class="btn" id="akBS">Save</button></div>'+
 '<h3>🤝 Answer simple questions alone</h3><label class="chk"><input type="checkbox" id="akA"'+(String(st.auto_reply)==='1'||st.auto_reply===true?' checked':'')+'> Dodo AI may answer easy, factual customer questions itself (never money, refunds or promises)</label>');
 $('#akS').onclick=async(e)=>{const v=$('#akK').value.trim();if(!v)return;await act(e.currentTarget,()=>apiPost('ai/ai-key',{openai_key:v}));$('#akK').value='';toast('✅ Key saved');aiSettings();};
 const d=$('#akD');if(d)d.onclick=async(e)=>{if(!confirm('Remove the key saved from the app?'))return;await act(e.currentTarget,()=>apiPost('ai/ai-key',{openai_key:''}));aiSettings();};
 $('#akMS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/ai-key',{model:$('#akM').value.trim()}));toast('✅ Model saved');aiSettings();};
 $('#akBS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/settings',{daily_budget_usd:$('#akB').value}));toast('✅ Saved');};
 $('#akA').onchange=async()=>{await apiPost('ai/settings',{auto_reply:$('#akA').checked?'1':'0'});toast('✅ Saved');};}
async function aiMemory(){const m=await api('ai/memory').catch(()=>({items:[]}));
 drawer('🧠 What Dodo AI knows ('+(m.items||[]).length+')','<p class="muted small">Learned from your chats: your rules, preferences, customers, products. Remove anything wrong, or teach it something.</p><div class="row"><input id="amT" placeholder="e.g. Never sell under cost · reply to customers in English" style="flex:1"><button class="btn pri" id="amA">➕ Teach</button></div>'+
 (m.items||[]).map((x)=>'<div class="sr"><div class="sr-m"><b style="font-weight:500">'+esc(x.text)+'</b><span>'+esc(x.category||'')+' · '+when(x.updated_at||x.created_at)+'</span></div><div class="sr-r"><button class="btn" data-d="'+x.id+'">🗑</button></div></div>').join(''));
 $('#amA').onclick=async(e)=>{const v=$('#amT').value.trim();if(!v)return;await act(e.currentTarget,()=>apiPost('ai/memory/add',{text:v}));aiMemory();};
 document.querySelectorAll('#db [data-d]').forEach((b)=>b.onclick=async()=>{await act(b,()=>apiPost('ai/memory/delete',{id:+b.dataset.d}));b.closest('.sr').remove();});}
PAGES.ai=async function(){
 main.innerHTML='<div class="aiwrap"><div class="aih"><div class="aih-t"><b>🧠 Dodo AI</b><span class="muted small" id="aiSub">your shop partner</span></div><button class="ic" title="What it knows" onclick="aiMemory()">📚</button><button class="ic" title="New chat" id="aiN">🆕</button><button class="ic" title="Settings" onclick="aiSettings()">⚙️</button></div>'+
 '<div class="ail" id="aiL"></div>'+
 '<div class="aiq">'+[['➕ Add a product','I want to add a new product. Ask me what you need.'],['📈 Sell more','What should I do this week to sell more? Prepare the actions.'],['💬 Waiting customers','Which customers are waiting for an answer? Check each one and draft the replies.'],['🔎 Market prices','Compare my best sellers with the market prices.'],['📦 Stock check','What is out of stock or about to run out among my best sellers?']].map((q)=>'<button class="chip" data-q="'+esc(q[1])+'">'+q[0]+'</button>').join('')+'</div>'+
 '<div id="aiP" class="aip"></div><div class="aic2"><label class="ic" title="Photo">📎<input type="file" id="aiF" accept="image/*" multiple hidden></label><textarea id="aiT" rows="1" placeholder="Talk to Dodo AI…"></textarea><button class="send" id="aiS">➤</button></div></div>';
 await aiHistory();
 api('ai/ai-key').then((k)=>{if(!k.provider){aiBubble('event','🔑 Add your OpenAI key to start: <a href="#" onclick="aiSettings();return false">⚙️ Settings</a>');}else $('#aiSub').textContent=k.provider+' · '+(k.fast||'');}).catch(()=>{});
 $('#aiS').onclick=()=>{if(AI.busy&&AI.ctrl){AI.ctrl.abort();return;}aiSend();};
 const t=$('#aiT');t.oninput=aiGrow;t.onkeydown=(e)=>{if(e.key==='Enter'&&!e.shiftKey&&!isPhone()){e.preventDefault();aiSend();}};
 $('#aiN').onclick=async()=>{await apiPost('ai/reset');aiHistory();};
 main.querySelectorAll('[data-q]').forEach((b)=>b.onclick=()=>{t.value=b.dataset.q;aiGrow();aiSend();});
 $('#aiF').onchange=async(e)=>{for(const f of [...e.target.files].slice(0,4)){const u=await aiPic(f);if(u)AI.imgs.push(u);}e.target.value='';
  $('#aiP').innerHTML=AI.imgs.map((u,i)=>'<span class="aipi"><img src="'+u+'"><b data-i="'+i+'">✕</b></span>').join('');
  $('#aiP').querySelectorAll('[data-i]').forEach((x)=>x.onclick=()=>{AI.imgs.splice(+x.dataset.i,1);x.parentNode.remove();});};
 if(!isPhone())t.focus();};
// ═══ V167.97 — 🧠 Dodo AI, ChatGPT-style: conversations, markdown, feedback, 📥 To approve, 🤖 autopilot ═══
const BT=String.fromCharCode(96),BT3=BT+BT+BT;
function gptMd(src){const t=String(src||'');const parts=t.split(BT3);let out='';
 for(let i=0;i<parts.length;i++){if(i%2){const p=parts[i].replace(/^[a-z0-9+-]*\\n/i,'');out+='<pre class="gcode"><button class="gcp" onclick="navigator.clipboard.writeText(this.nextSibling.textContent);toast(\\'Copied\\')">Copy</button><code>'+esc(p)+'</code></pre>';continue;}
  const lines=parts[i].split('\\n');let list=null,tbl=[];const flushL=()=>{if(list){out+='</'+list+'>';list=null;}};
  const flushT=()=>{if(!tbl.length)return;const rows=tbl.filter((r)=>!/^\\s*\\|?\\s*:?-{2,}/.test(r)).map((r)=>r.replace(/^\\s*\\||\\|\\s*$/g,'').split('|').map((c)=>inl(c.trim())));out+='<div class="gtw"><table class="gtab">'+rows.map((r,k)=>'<tr>'+r.map((c)=>k?'<td>'+c+'</td>':'<th>'+c+'</th>').join('')+'</tr>').join('')+'</table></div>';tbl=[];};
  for(const ln of lines){
   if(/^\\s*\\|.*\\|\\s*$/.test(ln)){flushL();tbl.push(ln);continue;}flushT();
   let m;
   if((m=/^\\s*(#{1,4})\\s+(.*)$/.exec(ln))){flushL();out+='<h'+(m[1].length+2)+'>'+inl(m[2])+'</h'+(m[1].length+2)+'>';continue;}
   if((m=/^\\s*[-*•]\\s+(.*)$/.exec(ln))){if(list!=='ul'){flushL();out+='<ul>';list='ul';}out+='<li>'+inl(m[1])+'</li>';continue;}
   if((m=/^\\s*(\\d+)[.)]\\s+(.*)$/.exec(ln))){if(list!=='ol'){flushL();out+='<ol>';list='ol';}out+='<li>'+inl(m[2])+'</li>';continue;}
   flushL();if(/^\\s*(-{3,}|_{3,})\\s*$/.test(ln)){out+='<hr>';continue;}if(!ln.trim()){out+='<div class="gsp"></div>';continue;}out+='<p>'+inl(ln)+'</p>';}
  flushL();flushT();}
 return out;
 function inl(s){let h=esc(s);h=h.replace(new RegExp(BT+'([^'+BT+']+)'+BT,'g'),'<code>$1</code>').replace(/\\*\\*([^*]+)\\*\\*/g,'<b>$1</b>').replace(/(^|[^*])\\*([^*\\s][^*]*)\\*/g,'$1<i>$2</i>').replace(/\\[([^\\]]+)\\]\\((https?:[^)\\s]+)\\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/(^|[\\s(])(https?:\\/\\/[^\\s<)]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');return h;}}
const G={view:'chat',thread:null,lastUser:''};
aiMd=gptMd;
aiBubble=function(role,html,extra){const d=document.createElement('div');const r=role==='assistant'?'bot':role==='user'?'usr':role;d.className='gm '+r;
 if(r==='bot')d.innerHTML='<div class="gav">D</div><div class="gb"><div class="aib gtx">'+html+'</div>'+(extra||'')+'<div class="gtools"><button title="Copy" data-a="cp">⧉</button><button title="Good" data-a="up">👍</button><button title="Bad — tell it why" data-a="dn">👎</button><button title="Try again" data-a="re">↻</button></div></div>';
 else if(r==='usr')d.innerHTML='<div class="aib gu">'+html+'</div>';
 else d.innerHTML='<div class="aib gev'+(r==='error'?' gerr':'')+'">'+html+'</div>';
 const L=$('#aiL');L.appendChild(d);
 d.querySelectorAll('.gtools button').forEach((b)=>b.onclick=async()=>{const txt=d.querySelector('.gtx').innerText;const a=b.dataset.a;
  if(a==='cp'){navigator.clipboard.writeText(txt);toast('Copied');}
  else if(a==='up'){b.classList.add('on');await apiPost('ai/feedback',{vote:'up',text:txt}).catch(()=>{});toast('👍 Noted');}
  else if(a==='dn'){const why=prompt('What was wrong? (Dodo AI will remember)','');if(why===null)return;b.classList.add('on');await apiPost('ai/feedback',{vote:'down',text:txt,reason:why}).catch(()=>{});toast('👎 Noted — it will learn');}
  else if(a==='re'&&G.lastUser){$('#aiT').value=G.lastUser;aiSend();}});
 aiDown();return d;};
aiDown=function(){const s=$('#gS');if(s)s.scrollTop=s.scrollHeight;};
async function gptThreads(){const t=await api('ai/threads').catch(()=>({threads:[]}));const q=await api('ai/queue').catch(()=>({pending:0,autopilot:{}}));
 const el=$('#gT');if(!el)return;const today=new Date().toISOString().slice(0,10);
 el.innerHTML=(t.threads||[]).map((x,i)=>'<a class="gth'+((G.thread?G.thread.from===x.from:i===0)&&G.view==='chat'?' on':'')+'" data-f="'+x.from+'" data-t="'+(x.to||'')+'" data-i="'+i+'">'+esc(x.title)+'<span>'+(String(x.at).slice(0,10)===today?String(x.at).slice(11,16):String(x.at).slice(5,10))+'</span></a>').join('')||'<div class="muted small" style="padding:8px">No conversations yet</div>';
 el.querySelectorAll('.gth').forEach((a)=>a.onclick=()=>{G.view='chat';G.thread=a.dataset.i==='0'?null:{from:+a.dataset.f,to:a.dataset.t?+a.dataset.t:null};gptSide(false);gptShow();});
 $('#gQn').textContent=q.pending||'';$('#gQn').style.display=q.pending?'':'none';
 const ap=q.autopilot||{};$('#gAp').innerHTML='🤖 Autopilot <b class="'+(ap.on==='1'?'on':'')+'">'+(ap.on==='1'?'ON':'OFF')+'</b>';}
function gptSide(open){const s=$('.gside');if(s)s.classList.toggle('open',open);}
async function gptShow(){if(G.view==='queue')return gptQueue();if(G.view==='ideas')return gptIdeas();if(G.view==='traffic')return gptTraffic();
 const L=$('#aiL');L.innerHTML='';$('#gIn').style.display='';
 let items;if(G.thread){items=(await api('ai/thread?from='+G.thread.from+(G.thread.to?'&to='+G.thread.to:'')).catch(()=>({items:[]}))).items;}
 else{const h=await api('ai/history?limit=80').catch(()=>({items:[]}));items=[];for(const it of h.items||[]){if(it.role==='divider'){items=[];continue;}items.push(it);}}
 for(const it of items){if(it.role==='auto'||it.role==='divider')continue;
  if(it.role==='user'){G.lastUser=it.content;aiBubble('user',esc(it.content).replace(/\\n/g,'<br>')+(it.meta&&it.meta.images?' <span class="muted small">🖼×'+it.meta.images+'</span>':''));}
  else if(it.role==='assistant')aiBubble('assistant',gptMd(it.content));else if(it.role==='event')aiBubble('event',esc(it.content));else if(it.role==='error')aiBubble('error',esc(it.content));}
 if(G.thread)L.insertAdjacentHTML('afterbegin','<div class="gold">📜 Older conversation — write below to continue with Dodo AI now.</div>');
 if(!items.filter((x)=>x.role==='user'||x.role==='assistant').length&&!G.thread)gptEmpty();aiDown();}
async function gptEmpty(){const q=await api('ai/queue').catch(()=>({pending:0,autopilot:{}}));const ap=q.autopilot||{};
 $('#aiL').innerHTML='<div class="gempty"><div class="glogo">D</div><h1>What should we do today?</h1>'+
 (q.pending?'<button class="gqbig" onclick="G.view=\\'queue\\';gptShow()">📥 '+q.pending+' thing'+(q.pending>1?'s':'')+' ready for you to approve</button>':'')+
 (ap.last_note?'<div class="gnote">🤖 <b>Autopilot</b> · '+when(ap.last)+'<br>'+esc(ap.last_note)+'</div>':'')+
 '<div class="gsug">'+[['➕ Add a product','I want to add a new product. Ask me what you need.'],['📈 Make more money this week','What should I do this week to make more money? Prepare the actions.'],['💬 Answer my customers','Which customers are waiting? Check each one and prepare the replies.'],['🔎 Am I too expensive?','Compare my best sellers with the market prices and tell me what to change.'],['📦 What runs out soon?','What is out of stock or about to run out among my best sellers?'],['📣 A post that sells','Prepare a post for the channel that will sell today.'],['💰 Forgotten money in bots','Check my Telegram bots for any leftover wallet balance I forgot about, and list where and how much.'],['📊 Recalculate profits','Recalculate my profit per product and in total using the cost prices, and show products with no cost set.'],['🔭 Research Telegram','Go through Telegram: trends, new products we do not sell, cheaper suppliers and bots for my best sellers. Give me numbers and links.'],['🗂 Tidy my categories','Look at my categories and products and reorganise them so customers find things faster.'],['🔬 Study a competitor bot','I want you to study a competitor bot: what it sells, what sells most, where it buys, how it markets, and what we should copy. Ask me which bot.'],['🤖 My bots','Which bots are in my Telegram account? Study the shop bots among them and tell me what we can learn.'],['📍 Where can I post?','Find the groups and channels where I can post (mine and the groups I am in that accept ads), and propose a posting plan with the Auto-Poster.'],['📈 Grow my bot & channel','How do the bots and channels around me grow? Research the methods, see who grows fast, and give me an organised plan with new ideas.']].map((x)=>'<button data-q="'+esc(x[1])+'"><b>'+x[0]+'</b><span>'+esc(x[1])+'</span></button>').join('')+'</div></div>';
 $('#aiL').querySelectorAll('[data-q]').forEach((b)=>b.onclick=()=>{$('#aiT').value=b.dataset.q;aiSend();});}
async function gptQueue(){G.view='queue';gptSide(false);$('#gIn').style.display='none';const L=$('#aiL');L.innerHTML='<div class="muted" style="padding:20px">…</div>';
 const q=await api('ai/queue');const ap=q.autopilot||{};
 L.innerHTML='<div class="gqh"><h2>📥 To approve</h2><span class="muted small">Prepared by Dodo AI while you were busy. ✅ does it · ✕ tells it why (it learns).</span><div class="row"><button class="btn" id="gRun">🤖 Run autopilot now</button><button class="btn" onclick="G.view=\\'chat\\';gptShow();gptThreads()">← Chat</button></div></div>'+
 ((q.items||[]).map((x)=>'<div class="aic gq" data-id="'+x.id+'"><div class="ach">'+(x.type==='draft'?'💬 Reply to <b>'+esc(x.title.replace(/^💬\\s*/,''))+'</b>':'<b>'+esc(aiPlain(x.title))+'</b>')+' <span class="pill">'+(x.source==='autopilot'?'🤖 autopilot':esc(x.source))+'</span><span class="muted small"> · '+when(x.created_at)+'</span></div>'+
  (x.summary?'<div class="acs">'+esc(x.summary).replace(/\\n/g,'<br>')+'</div>':'')+
  (x.type==='draft'?'<textarea class="gqt" rows="3">'+esc(x.text)+'</textarea>':x.preview?'<div class="acb">'+esc(aiPlain(x.preview)).replace(/\\n/g,'<br>')+'</div>':'')+
  '<div class="row"><button class="btn pri" data-k="ok">'+(x.type==='draft'?'✅ Send':esc(x.confirm||'✅ Do it'))+'</button>'+(x.type==='draft'?'<a class="btn" href="#inbox?src=support&id='+x.user_id+'">💬 Open chat</a>':'')+'<input class="gwhy" placeholder="✕ why not? (optional)"><button class="btn" data-k="no">✕</button></div></div>').join('')||'<div class="gempty"><div style="font-size:40px">✅</div><h2>Nothing waiting</h2><p class="muted">'+(ap.on==='1'?'Autopilot runs every '+ap.every_h+' h between '+ap.from+' and '+ap.to+(ap.last?' · last '+when(ap.last):''):'Autopilot is off — turn it on in ⚙️')+'</p></div>');
 $('#gRun').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/autopilot/run'));toast('🤖 Autopilot is working — the items appear here in 1–3 minutes');setTimeout(()=>{if(G.view==='queue')gptQueue();gptThreads();},90000);};
 L.querySelectorAll('.gq').forEach((c)=>{const id=c.dataset.id;
  c.querySelector('[data-k=ok]').onclick=async(e)=>{const ta=c.querySelector('.gqt');const r=await act(e.currentTarget,()=>apiPost('ai/queue/'+id+'/approve',ta?{text:ta.value}:{}));c.classList.add('done');c.querySelector('.row').innerHTML='<span class="ok">'+esc(r.message||'✅ Done')+'</span>';gptThreads();};
  c.querySelector('[data-k=no]').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/queue/'+id+'/reject',{reason:c.querySelector('.gwhy').value}));c.classList.add('done');c.querySelector('.row').innerHTML='<span class="muted">✕ Rejected'+(c.querySelector('.gwhy')&&c.querySelector('.gwhy').value?' — Dodo AI will remember why':'')+'</span>';gptThreads();};});}
const _aiSettings=aiSettings;aiSettings=async function(){await _aiSettings();const ap=await api('ai/autopilot').catch(()=>({}));
 const box=document.createElement('div');box.innerHTML='<h3>🤖 Autopilot</h3><p class="muted small">Dodo AI works on its own while you are busy: answers to waiting customers, restocks, prices, posts — all prepared in 📥 To approve. Nothing is sent or changed without your ✅.</p>'+
 '<label class="chk"><input type="checkbox" id="apOn"'+(ap.on==='1'?' checked':'')+'> On</label><div class="row"><label>Every <select id="apE">'+['1','2','3','4','6','8','12'].map((h)=>'<option'+(String(ap.every_h)===h?' selected':'')+'>'+h+'</option>').join('')+'</select> h</label><label>from <input id="apF" type="time" value="'+esc(ap.from||'09:00')+'"></label><label>to <input id="apT" type="time" value="'+esc(ap.to||'23:30')+'"></label><button class="btn" id="apS">Save</button></div>';
 $('#db').appendChild(box);$('#apS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/autopilot',{on:$('#apOn').checked?'1':'0',every_h:$('#apE').value,from:$('#apF').value,to:$('#apT').value}));toast('✅ Autopilot saved');gptThreads();};};
const _aiSendOld=aiSend;aiSend=async function(){const t=$('#aiT').value.trim();if(t)G.lastUser=t;if(G.thread||G.view!=='chat'){G.thread=null;G.view='chat';await gptShow();}const e=$('#aiL').querySelector('.gempty');if(e)e.remove();await _aiSendOld();gptThreads();};
PAGES.ai=async function(){
 main.innerHTML='<div class="gpt"><aside class="gside"><button class="gnew" id="gNew">✏️ New chat</button><button class="gside-b" id="gQ">📥 To approve <b id="gQn" class="gcnt"></b></button><button class="gside-b" id="gAp" onclick="aiSettings()">🤖 Autopilot</button><div class="gsec">Conversations</div><div class="gthl" id="gT"></div><div class="gfoot"><button class="gside-b" onclick="aiMemory()">📚 What it knows</button><button class="gside-b" onclick="aiSettings()">⚙️ Settings</button></div></aside><div class="gshade" onclick="gptSide(false)"></div>'+
 '<section class="gmain"><header class="ghead"><button class="gmenu" onclick="gptSide(true)">☰</button><b>Dodo AI</b><span class="muted small" id="aiSub"></span><button class="gmenu" title="New chat" id="gNew2">✏️</button></header>'+
 '<div class="gscroll" id="gS"><div class="gcol" id="aiL"></div></div>'+
 '<div class="gin" id="gIn"><div id="aiP" class="aip"></div><div class="gbox"><label class="gat" title="Photo">＋<input type="file" id="aiF" accept="image/*" multiple hidden></label><textarea id="aiT" rows="1" placeholder="Message Dodo AI"></textarea><button class="gsend" id="aiS">↑</button></div><div class="gdis">Dodo AI prepares — you decide. It can make mistakes: check prices and amounts.</div></div></section></div>';
 G.view=location.hash.indexOf('queue')>0?'queue':'chat';G.thread=null;
 await Promise.all([gptShow(),gptThreads()]);
 api('ai/ai-key').then((k)=>{if(!k.provider)aiBubble('event','🔑 Add your OpenAI key to start: <a href="#" onclick="aiSettings();return false">⚙️ Settings</a>');else $('#aiSub').textContent=k.fast||'';}).catch(()=>{});
 $('#aiS').onclick=()=>{if(AI.busy&&AI.ctrl){AI.ctrl.abort();return;}aiSend();};
 const t=$('#aiT');t.oninput=aiGrow;t.onkeydown=(e)=>{if(e.key==='Enter'&&!e.shiftKey&&!isPhone()){e.preventDefault();aiSend();}};
 const nw=async()=>{await apiPost('ai/reset');G.thread=null;G.view='chat';gptSide(false);await gptShow();gptThreads();};$('#gNew').onclick=nw;$('#gNew2').onclick=nw;
 $('#gQ').onclick=()=>gptQueue();
 $('#aiF').onchange=async(e)=>{for(const f of [...e.target.files].slice(0,4)){const u=await aiPic(f);if(u)AI.imgs.push(u);}e.target.value='';
  $('#aiP').innerHTML=AI.imgs.map((u,i)=>'<span class="aipi"><img src="'+u+'"><b data-i="'+i+'">✕</b></span>').join('');
  $('#aiP').querySelectorAll('[data-i]').forEach((x)=>x.onclick=()=>{AI.imgs.splice(+x.dataset.i,1);x.parentNode.remove();});};
 if(!isPhone())t.focus();};
// V167.99 — ✍️ which AI corrects your replies
const _aiSettings2=aiSettings;aiSettings=async function(){await _aiSettings2();const r=await api('ai/reply-ai').catch(()=>null);if(!r)return;
 const opt=[['auto','⚡ Auto — every AI at once, the fastest answer wins'],['openai','OpenAI (your key)'],['gemini','Gemini (free key)'],['anthropic','Claude'],['off','Off — offline spelling fixes only']];
 const box=document.createElement('div');box.innerHTML='<h3>✍️ Correcting your replies (Smart reply)</h3><p class="muted small">When you answer a customer (Telegram support bot or here), your text is corrected before it is sent. Keys: OpenAI '+(r.keys.openai?'✅':'—')+' · Gemini '+(r.keys.gemini?'✅':'—')+' · Claude '+(r.keys.anthropic?'✅':'—')+'</p>'+
 '<div class="row"><select id="raC" style="flex:1">'+opt.map((o)=>'<option value="'+o[0]+'"'+(r.choice===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select><button class="btn" id="raS">Save</button></div>'+
 '<div class="row"><input id="raT" value="pls wait 5 min i check ur order" style="flex:1"><button class="btn" id="raX">▶ Test</button></div><div id="raO" class="muted small"></div>';
 $('#db').appendChild(box);
 $('#raS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/reply-ai',{choice:$('#raC').value}));toast('✅ Saved');};
 $('#raX').onclick=async(e)=>{const x=await act(e.currentTarget,()=>apiPost('ai/reply-ai/test',{text:$('#raT').value}));$('#raO').innerHTML=(x.ai?'🤖 '+esc(x.provider):'📝 offline')+' · <b>'+(x.ms/1000).toFixed(1)+' s</b><br>'+esc(x.fixed)+(x.off?'<br>⚠️ '+esc(x.off):'');};};
// V168.00 — 🔓 full control, ↩ undo, 🔭 research
function aiAuto(ev){const d=document.createElement('div');d.className='aic auto';d.innerHTML='<div class="ach">🔓 <b>Done by itself</b> · '+esc(aiPlain(ev.title||''))+'</div>'+(ev.summary?'<div class="acs">'+esc(ev.summary)+'</div>':'')+'<div class="row"><span class="ok">'+esc(ev.message||'✅')+'</span>'+(ev.undo_id?'<button class="btn" data-u="'+esc(ev.undo_id)+'">↩ Undo</button>':'')+'</div>';
 const b=d.querySelector('[data-u]');if(b)b.onclick=async()=>{const r=await act(b,()=>apiPost('ai/undo/'+b.dataset.u));b.outerHTML='<span class="muted">'+esc(r.message||'↩ Undone')+'</span>';};$('#aiL').appendChild(d);aiDown();}
const _aiSettings3=aiSettings;aiSettings=async function(){await _aiSettings3();const c=await api('ai/control').catch(()=>null);const ap=await api('ai/autopilot').catch(()=>({}));if(!c)return;
 const box=document.createElement('div');box.innerHTML='<h3>🚀 Autonomous mode</h3><p class="muted small">ON: Dodo AI does <b>everything by itself</b> and tells you after — adds products, changes prices &amp; categories, manages stock, adds posting places, writes and posts in your channels &amp; groups (within a daily limit). Each change has ↩ Undo. <b>Only money to customers (credit / refund) and permanent delete still ask you.</b></p><label class="chk"><input type="checkbox" id="auOn"'+(c.autonomous?' checked':'')+'> 🚀 Do everything autonomously</label>'+'<h3 style="margin-top:10px">🔓 Full control (products &amp; categories only)</h3><label class="chk"><input type="checkbox" id="fcOn"'+(c.full_control?' checked':'')+'> Full control</label>'+
 (c.undo&&c.undo.length?'<div class="list">'+c.undo.slice(0,8).map((u)=>'<div><span>'+esc(u.title)+' <span class="muted small">'+when(u.at)+'</span></span>'+(u.undone?'<b class="muted">undone</b>':'<button class="btn" data-u="'+esc(u.id)+'">↩ Undo</button>')+'</div>').join('')+'</div>':'')+
 '<h3>🔭 Telegram research shift</h3><p class="muted small">Once a day Dodo AI goes through Telegram with your account: trends, new products, cheaper suppliers and bots, how big channels post — then prepares product cards and a short report.</p><div class="row"><label class="chk"><input type="checkbox" id="rsOn"'+(ap.research_on==='1'?' checked':'')+'> Every day at</label><input type="time" id="rsAt" value="'+esc(ap.research_at||'11:00')+'"><button class="btn" id="rsS">Save</button><button class="btn pri" id="rsGo">🔭 Research now</button></div>'+(ap.research_last?'<p class="muted small">Last: '+when(ap.research_last)+'</p>':'');
 $('#db').appendChild(box);
 $('#auOn').onchange=async()=>{const r=await apiPost('ai/autonomous',{autonomous:$('#auOn').checked?'1':'0'});if(r.full_control&&$('#fcOn'))$('#fcOn').checked=true;toast(r.autonomous?'🚀 Autonomous ON — Dodo works on its own':'🛑 Autonomous OFF');};
 $('#fcOn').onchange=async()=>{const r=await apiPost('ai/control',{full_control:$('#fcOn').checked?'1':'0'});toast(r.full_control?'🔓 Full control ON':'🔒 Full control OFF');};
 box.querySelectorAll('[data-u]').forEach((b)=>b.onclick=async()=>{const r=await act(b,()=>apiPost('ai/undo/'+b.dataset.u));b.outerHTML='<b class="muted">'+esc(r.message||'undone')+'</b>';});
 $('#rsS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/autopilot',{research_on:$('#rsOn').checked?'1':'0',research_at:$('#rsAt').value}));toast('✅ Saved');};
 $('#rsGo').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/research/run'));toast('🔭 Research started — the report and the cards arrive in a few minutes');};};
// V168.01 — 📣 smart promotion + 👁 watch list
const _aiSettings4=aiSettings;aiSettings=async function(){await _aiSettings4();const ap=await api('ai/autopilot').catch(()=>null);if(!ap)return;
 const W=ap.watch||[];const box=document.createElement('div');
 box.innerHTML='<h3>📣 Smart promotion</h3><p class="muted small">Every day Dodo AI studies the competitors you follow (their channels and bots: what they post, when, which offers), then writes posts for YOUR products in your style and schedules them at the best hours. Never copies their text, never names them.</p>'+
 '<label class="chk"><input type="checkbox" id="prOn"'+(ap.promo_on==='1'?' checked':'')+'> On — every day at</label><div class="row"><input type="time" id="prAt" value="'+esc(ap.promo_at||'10:00')+'"><label>posts a day <select id="prN">'+['1','2','3','4','5','6'].map((n)=>'<option'+(String(ap.promo_per_day)===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div>'+
 '<label class="chk"><input type="checkbox" id="prAuto"'+(ap.promo_auto==='1'?' checked':'')+'> Publish by itself (otherwise the posts wait in 📥 To approve)</label>'+
 '<div class="row"><button class="btn" id="prS">Save</button><button class="btn pri" id="prGo">📣 Plan today\\'s posts now</button></div>'+
 '<h3>👁 Competitors followed ('+W.length+')</h3><div class="list">'+W.map((w)=>'<div><span>@'+esc(w.username)+(w.note?' <span class="muted small">'+esc(w.note)+'</span>':'')+(w.last_study?' <span class="muted small">· studied '+when(w.last_study)+'</span>':'')+'</span><button class="btn" data-wr="'+esc(w.username)+'">✕</button></div>').join('')+'</div>'+
 '<div class="row"><input id="wA" placeholder="@bot or @channel" style="flex:1"><input id="wN" placeholder="note (optional)" style="flex:1"><button class="btn" id="wAdd">➕ Follow</button></div>';
 $('#db').appendChild(box);
 $('#prS').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/autopilot',{promo_on:$('#prOn').checked?'1':'0',promo_at:$('#prAt').value,promo_per_day:$('#prN').value,promo_auto:$('#prAuto').checked?'1':'0'}));toast('✅ Saved');};
 $('#prGo').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('ai/promo/run'));toast('📣 Planning — the posts arrive in a few minutes');};
 $('#wAdd').onclick=async(e)=>{const v=$('#wA').value.trim();if(!v)return;await act(e.currentTarget,()=>apiPost('ai/watch',{op:'add',chat:v,note:$('#wN').value}));toast('👁 Following '+v);aiSettings();};
 box.querySelectorAll('[data-wr]').forEach((b)=>b.onclick=async()=>{await act(b,()=>apiPost('ai/watch',{op:'remove',chat:b.dataset.wr}));b.parentNode.remove();});};
// V168.02 — 💡 ideas board + 📊 what works
async function gptIdeas(){G.view='ideas';gptSide(false);$('#gIn').style.display='none';const L=$('#aiL');const r=await api('ai/ideas').catch(()=>({ideas:[]}));const I=r.ideas||[];
 const card=(i)=>'<div class="aic gq" data-id="'+esc(i.id)+'"><div class="ach">💡 <b>'+esc(i.title)+'</b> <span class="pill">'+esc(i.area||'')+'</span> <span class="pill">'+esc(i.effort||'')+' effort</span>'+(i.status!=='new'?' <span class="pill '+(i.status==='adopted'?'p-green':'')+'">'+esc(i.status)+'</span>':'')+'</div>'+
  (i.why?'<div class="acs">'+esc(i.why)+'</div>':'')+(i.plan?'<div class="acb">'+esc(i.plan)+'</div>':'')+(i.impact?'<div class="acs">🎯 '+esc(i.impact)+'</div>':'')+
  (i.status==='new'?'<div class="row"><button class="btn pri" data-k="ok">🚀 Let\\'s do it</button><button class="btn" data-k="no">✕ Drop</button></div>':'')+'</div>';
 L.innerHTML='<div class="gqh"><h2>💡 Ideas</h2><span class="muted small">New ideas Dodo AI found (growth, marketing, products). 🚀 starts the work in the chat; ✕ teaches it your taste.</span><div class="row"><button class="btn" onclick="G.view=\\'chat\\';gptShow();gptThreads()">← Chat</button></div></div>'+
  (I.filter((i)=>i.status==='new').map(card).join('')||'<div class="gempty"><div style="font-size:40px">💡</div><h2>No new idea yet</h2><p class="muted">The daily research shift adds 2 ideas a day. Or ask: “give me 3 new ideas to grow the bot”.</p></div>')+
  (I.some((i)=>i.status!=='new')?'<h3 style="margin-top:20px">Decided</h3>'+I.filter((i)=>i.status!=='new').slice(0,15).map(card).join(''):'');
 L.querySelectorAll('.gq').forEach((c)=>{const id=c.dataset.id;const i=I.find((x)=>x.id===id);const ok=c.querySelector('[data-k=ok]');if(!ok)return;
  ok.onclick=async()=>{await apiPost('ai/ideas/'+id,{status:'adopted'});G.view='chat';await gptShow();$('#aiT').value='Let\\'s do the idea "'+i.title+'". Plan the first steps and prepare everything you can now (cards, posts, places).';aiSend();};
  c.querySelector('[data-k=no]').onclick=async()=>{await apiPost('ai/ideas/'+id,{status:'dropped'});c.remove();toast('✕ Dropped — tell Dodo why in the chat if you want');};});}
async function gptTraffic(){G.view='traffic';gptSide(false);$('#gIn').style.display='none';const L=$('#aiL');const r=await api('ai/traffic?days=30').catch(()=>({sources:[]}));
 L.innerHTML='<div class="gqh"><h2>📊 What works (30 days)</h2><span class="muted small">Every post Dodo AI schedules carries a tracking link — here you see which group / post brought visitors and buyers.</span><div class="row"><button class="btn" onclick="G.view=\\'chat\\';gptShow();gptThreads()">← Chat</button></div></div>'+
 ((r.sources||[]).length?'<div class="gtw"><table class="gtab"><tr><th>Source</th><th>Visitors</th><th>New</th><th>Buyers</th><th>Revenue (new)</th></tr>'+r.sources.map((s)=>'<tr><td>'+esc(s.place||s.src)+'<br><span class="muted small">'+esc(s.src)+'</span></td><td>'+s.visitors+'</td><td>'+(s.new_users||0)+'</td><td>'+(s.buyers||0)+'</td><td>'+money(s.revenue_new||0)+'</td></tr>').join('')+'</table></div>':'<div class="gempty"><div style="font-size:40px">📊</div><h2>No tracked visits yet</h2><p class="muted">They appear after the first posts Dodo AI schedules in your groups and channels.</p></div>');}
(function(){const _pa=PAGES.ai;PAGES.ai=async function(){await _pa();const q=$('#gQ');if(!q)return;q.insertAdjacentHTML('afterend','<button class="gside-b" id="gId">💡 Ideas</button><button class="gside-b" id="gTr">📊 What works</button>');$('#gId').onclick=()=>gptIdeas();$('#gTr').onclick=()=>gptTraffic();};})();
// ═══ V168.03 — 🔎 Scanner / Email 360 ═══
NAV.splice(NAV.findIndex((n)=>n[0]==='chatgpt')+1,0,['scan','🔎','Scanner']);
const scStatus=(s)=>({active:'<span class="pill p-green">active</span>',ending:'<span class="pill p-amber">ending soon</span>',ended:'<span class="pill">ended</span>',closed:'<span class="pill p-red">closed / problem</span>',refunded:'<span class="pill p-red">refunded</span>',customer:'<span class="pill p-blue">customer</span>',unknown:'<span class="pill">—</span>'}[s]||'<span class="pill">'+esc(s||'—')+'</span>');
const scCat=(c)=>({closed:'🔒 closed',disabled:'⛔ disabled',lost_access:'🚪 lost access',workspace:'👥 workspace',sub_stopped:'🛑 stopped',login:'🔑 login',refund:'🔄 refund',not_working:'⚠️ not working'}[c]||c);
async function scProfile(email){const p=await api('scan/email?email='+encodeURIComponent(email));if(p.error)return toast(p.error,true);
 const seat=(s)=>'<div class="scr"><b>#'+s.id+'</b>'+(s.order_id?' · ord '+s.order_id:'')+' · '+esc(s.status||'')+(s.renew_intent?' · renew:'+esc(s.renew_intent):'')+'<br>'+esc(s.email)+'<br><span class="muted small">'+esc(s.start||'?')+' → '+esc(s.end||'?')+' · panel '+esc(s.panel||'—')+'</span></div>';
 drawer('🔎 '+email,'<div class="scp"><div class="sch">'+avatar(email,40)+'<div><b>'+esc(email)+'</b><div>'+scStatus(p.status)+' <button class="btn mini" onclick="navigator.clipboard.writeText(\\''+esc(email)+'\\');toast(\\'Copied\\')">⧉ copy</button></div></div></div>'+
  (p.customer?'<div class="scsec">👤 <b>'+(p.customer.username?'@'+esc(p.customer.username):esc(p.customer.name||p.customer.telegram_id))+'</b> · id <code>'+p.customer.telegram_id+'</code> · wallet '+money(p.customer.balance||0)+(p.customer.vip?' · ⭐VIP':'')+' <a href="#inbox?src=support&id='+p.customer.telegram_id+'">💬 chat</a></div>':'')+
  (p.renewal_chain&&p.renewal_chain.length?'<div class="scsec muted small">🔁 renewal chain: '+p.renewal_chain.map(esc).join(' → ')+'</div>':'')+
  (p.estimate?'<div class="scsec">⏳ <b>'+(p.estimate.exact?'Account ends:':'Estimated expiry:')+'</b> '+esc(p.estimate.end)+(p.estimate.days_left!=null?' · '+(p.estimate.days_left<0?'<span class="dn">expired '+(-p.estimate.days_left)+'d ago</span>':'<span class="up">'+p.estimate.days_left+'d left</span>'):'')+' <span class="muted small">— '+(p.estimate.priced?esc(p.estimate.start)+' + '+p.estimate.days+'-day plan the customer paid for (exact)':p.estimate.exact?'fixed end date set on the product (exact)':'activated '+esc(p.estimate.start)+' + '+(p.estimate.days||30)+' days (estimate)')+'</span></div>':'')+
  (p.seats.length?'<h4>🤖 ChatGPT seats</h4>'+p.seats.map(seat).join(''):'')+
  (p.orders.length?'<h4>🛒 Orders</h4>'+p.orders.map((o)=>'<div class="scr">#'+o.id+' · '+esc(o.product||'')+' · '+money(o.paid||0)+' · '+esc(o.method||'')+' · '+esc(o.status||'')+' <span class="muted small">'+when(o.at)+'</span></div>').join(''):'')+
  (p.refunds.length?'<h4>🔄 Refunds</h4>'+p.refunds.map((r)=>'<div class="scr">#'+r.id+' · '+esc(r.status||'')+(r.amount?' · '+money(r.amount):'')+' <span class="muted small">'+esc(String(r.reason||'').slice(0,60))+'</span></div>').join(''):'')+
  (p.complaints&&p.complaints.length?'<h4>⚠️ Complaints ('+p.complaints.length+')</h4>'+p.complaints.map((m)=>'<div class="scr warn">'+scCat(m.complaint)+' · '+esc(m.where)+' · '+esc(m.date)+'<br>'+esc(m.text)+(m.link?' <a href="'+esc(m.link)+'" target="_blank">↗</a>':'')+'</div>').join(''):'')+
  (p.telegram&&p.telegram.length?'<h4>📨 Telegram mentions ('+p.telegram.length+')</h4><div class="sctl">'+p.telegram.slice(0,20).map((m)=>'<div class="scr small'+(m.complaint?' warn':'')+'">'+esc(m.src)+' · '+esc(m.where||'')+' · '+esc(m.date)+(m.complaint?' · '+scCat(m.complaint):'')+'<br>'+esc(m.text)+(m.link?' <a href="'+esc(m.link)+'" target="_blank">↗</a>':'')+'</div>').join('')+'</div>':'')+
  (p.timeline.length?'<h4>🗓 Timeline</h4><div class="sctl">'+p.timeline.map((t)=>'<div class="scr small"><b>'+esc(t.date)+'</b> · '+esc(t.what)+'</div>').join('')+'</div>':'')+
  '<div class="row" style="margin-top:12px"><button class="btn pri" onclick="go(\\'ai\\');setTimeout(()=>{if(window.$(\\'#aiT\\')){$(\\'#aiT\\').value=\\'Handle the account '+esc(email)+': check it and prepare the reply / refund / replacement.\\';aiSend();}},300)">🧠 Ask Dodo AI to handle it</button></div></div>');}
PAGES.scan=async function(qs){const tab=(qs&&qs.get('t'))||'exp';
 main.innerHTML='<div class="ph"><h1>🔎 Scanner</h1><span class="muted small">Expiry &amp; renewal manager</span></div>'+
 '<div class="tabs2 sctabs">'+[['exp','📅 Expiry'],['bulk','📋 Bulk check'],['hist','🔎 Lookup']].map((x)=>'<button class="'+(tab===x[0]?'on':'')+'" onclick="go(\\'scan?t='+x[0]+'\\')">'+x[1]+'</button>').join('')+'</div>'+
 '<div id="scBody"></div>';
 if(tab==='bulk')scBulk();else if(tab==='hist')scLookup();else scExpiry();};
// ── copy / export helpers ──
function scCopy(list){navigator.clipboard.writeText(list.join('\\n')).then(()=>toast('⧉ '+list.length+' copied'),()=>toast('Copy failed',true));}
function scCsv(name,head,rows){const esc2=(v)=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const csv=[head.map(esc2).join(',')].concat(rows.map((r)=>r.map(esc2).join(','))).join('\\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name+'.csv';a.click();}
const scDay=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
// ── EXPIRY TAB ──
async function scExpiry(){const b=$('#scBody');
 b.innerHTML='<div class="card bar"><button class="btn sm" id="xPrev">‹</button><label>From <input type="date" id="xF" value="'+scDay(0)+'"></label><label id="xTw" class="hidden">To <input type="date" id="xT" value="'+scDay(0)+'"></label><button class="btn sm" id="xNext">›</button><label class="chk"><input type="checkbox" id="xR"> range</label><div class="grow"></div>'+
 [['-1','Yesterday'],['0','Today'],['1','Tomorrow'],['2','+2'],['w','Next 7']].map((q)=>'<button class="chip" data-xq="'+q[0]+'">'+q[1]+'</button>').join('')+'</div>'+
 '<div class="stats3" id="xStats"></div><div class="cols2" id="xCols"></div>';
 const load=async()=>{const f=$('#xF').value;const t=$('#xR').checked?$('#xT').value:f;const r0=await api('scan/expiry?from='+f+'&to='+t);const r={remove:(r0&&r0.remove)||[],renewed:(r0&&r0.renewed)||[],total:(r0&&r0.total)||0};
  $('#xStats').innerHTML=[['📅',r.total,'In this period','b-blue'],['✕',r.remove.length,'To remove (not renewed)','b-red'],['↻',r.renewed.length,'Renewed','b-green']].map((k)=>'<div class="card stat"><div class="ic '+k[3]+'">'+k[0]+'</div><div><div class="v">'+k[1]+'</div><div class="l">'+k[2]+'</div></div></div>').join('');
  const col=(id,title,rows,cls)=>{const ths='<div class="list-head"><h3><span class="badge '+cls+'">'+rows.length+'</span> '+title+'</h3></div><div class="tools"><input type="search" placeholder="filter…" data-f="'+id+'"><button class="btn sm" data-cp="'+id+'">⧉ Copy all</button><button class="btn sm" data-cs="'+id+'">☑ Selected</button><button class="btn sm" data-cv="'+id+'">CSV</button></div><div class="rows" id="rows_'+id+'"></div>';return '<div class="card">'+ths+'</div>';};
  $('#xCols').innerHTML=col('rem','To remove',r.remove,'b-red')+col('ren','Renewed',r.renewed,'b-green');
  const paint=(id,rows,filt)=>{const q=(filt||'').toLowerCase();const el=$('#rows_'+id);el.innerHTML=rows.filter((x)=>!q||x.email.includes(q)).map((x)=>'<label class="erow"><input type="checkbox" class="ck_'+id+'" value="'+esc(x.email)+'"><span class="em" data-e="'+esc(x.email)+'">'+esc(x.email)+'</span><span class="muted small">'+(x.username?'@'+esc(x.username):'')+' · ends '+(x.estimated?'~':'')+esc(x.end)+(x.days_left!=null?' ('+(x.days_left<0?x.days_left:'+'+x.days_left)+'d)':'')+(x.panel?' · '+esc(x.panel):'')+(x.exact?' · 📝 manual (fixed)':x.estimated?' · 📝 manual'+(x.days?' ~'+x.days+'d':''):'')+'</span></label>').join('')||'<div class="muted small" style="padding:8px">None.</div>';
   el.querySelectorAll('.em').forEach((s)=>s.onclick=()=>scProfile(s.dataset.e));};
  paint('rem',r.remove);paint('ren',r.renewed);
  const map={rem:r.remove,ren:r.renewed};
  b.querySelectorAll('[data-f]').forEach((i)=>i.oninput=()=>paint(i.dataset.f,map[i.dataset.f],i.value));
  b.querySelectorAll('[data-cp]').forEach((x)=>x.onclick=()=>scCopy(map[x.dataset.cp].map((r)=>r.email)));
  b.querySelectorAll('[data-cs]').forEach((x)=>x.onclick=()=>scCopy([...b.querySelectorAll('.ck_'+x.dataset.cs+':checked')].map((c)=>c.value)));
  b.querySelectorAll('[data-cv]').forEach((x)=>x.onclick=()=>{const rows=map[x.dataset.cv];scCsv('expiry_'+x.dataset.cv+'_'+f,['email','end','start','days_left','status','panel','order','customer'],rows.map((r)=>[r.email,r.end,r.start,r.days_left,r.status,r.panel,r.order_id,r.username]));});};
 $('#xR').onchange=()=>{$('#xTw').classList.toggle('hidden',!$('#xR').checked);load();};
 $('#xF').onchange=load;$('#xT').onchange=load;
 $('#xPrev').onclick=()=>{$('#xF').value=scDay0($('#xF').value,-1);if(!$('#xR').checked)load();else{$('#xT').value=$('#xF').value;load();}};
 $('#xNext').onclick=()=>{$('#xF').value=scDay0($('#xF').value,1);if(!$('#xR').checked){load();}else{$('#xT').value=$('#xF').value;load();}};
 b.querySelectorAll('[data-xq]').forEach((c)=>c.onclick=()=>{const q=c.dataset.xq;if(q==='w'){$('#xR').checked=true;$('#xTw').classList.remove('hidden');$('#xF').value=scDay(0);$('#xT').value=scDay(7);}else{$('#xR').checked=false;$('#xTw').classList.add('hidden');$('#xF').value=scDay(+q);}load();});
 load();}
function scDay0(d,n){const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10);}
// ── BULK TAB ──
function scBulk(){const b=$('#scBody');
 b.innerHTML='<div class="card"><div class="bulkin"><textarea id="bIn" rows="8" placeholder="Paste emails (any format, any separator)…" spellcheck="false"></textarea><div class="bulkside"><div class="bign" id="bN">0</div><div class="muted small">emails detected</div><div class="muted small" id="bDup"></div><button class="btn pri" id="bRun">🔍 Check</button><button class="btn" id="bClr">Clear</button></div></div></div><div id="bOut"></div>';
 const upd=()=>{const t=$('#bIn').value;const m=t.match(/[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}/g)||[];const uniq=[...new Set(m.map((x)=>x.toLowerCase()))];$('#bN').textContent=uniq.length;$('#bDup').textContent=m.length>uniq.length?(m.length-uniq.length)+' duplicate(s)':'';};
 $('#bIn').oninput=upd;$('#bClr').onclick=()=>{$('#bIn').value='';upd();$('#bOut').innerHTML='';};
 $('#bRun').onclick=async(e)=>{const t=$('#bIn').value.trim();if(!t)return;const r=await act(e.currentTarget,()=>apiPost('scan/bulk',{text:t}));
  const St={active:'p-green',renewed:'p-green',expired:'p-red',cancelled:'p-red',ended:'p-amber',delivered:'p-grey',not_found:''};
  const SP={expired:0,ended:1,active:2,delivered:3,renewed:4,cancelled:5,unknown:6,not_found:7};
  const nn=(v)=>v==null?999999:v;
  const sorters={def:(a,b)=>a.n-b.n,
    state:(a,b)=>((SP[a.state]==null?9:SP[a.state])-(SP[b.state]==null?9:SP[b.state]))||(nn(a.days_left)-nn(b.days_left)),
    left:(a,b)=>nn(a.days_left)-nn(b.days_left),
    end:(a,b)=>(a.end?0:1)-(b.end?0:1)||String(a.end||'').localeCompare(String(b.end||'')),
    email:(a,b)=>String(a.email).localeCompare(String(b.email)),
    customer:(a,b)=>String(a.customer||'~').localeCompare(String(b.customer||'~'))};
  const rowHtml=(x)=>'<tr><td>'+x.n+'</td><td class="em" data-e="'+esc(x.email)+'">'+esc(x.email)+(x.product?'<div class="muted small">'+esc(x.product)+(x.source==='manual'||x.source==='order'?' · 📝 manual'+(x.exact?' (fixed)':x.days?' ~'+x.days+'d':''):'')+'</div>':'')+'</td><td><span class="pill '+(St[x.state]||'')+'">'+esc(x.state)+(x.estimated?' ~':'')+'</span></td><td>'+(x.estimated?'~':'')+esc(x.end||'')+'</td><td>'+(x.days_left!=null?x.days_left+'d':'')+'</td><td>'+(x.renewed?'↻':'')+'</td><td>'+(x.order_id||'')+'</td><td>'+esc(x.customer||'')+'</td><td>'+esc(x.panel||'')+'</td></tr>';
  const draw=(key)=>{const rows=r.rows.slice().sort(sorters[key]||sorters.def);$('#bTB').innerHTML=rows.map(rowHtml).join('');$('#bTB').querySelectorAll('.em').forEach((s)=>s.onclick=()=>scProfile(s.dataset.e));};
  $('#bOut').innerHTML='<div class="card" style="margin-top:12px"><div class="tools"><b>'+r.detected+'</b> checked'+(r.dupes?' · '+r.dupes+' dupes':'')+' <label class="srt">Sort <select id="bSort"><option value="def">Order pasted</option><option value="state">Status</option><option value="left">Days left</option><option value="end">End date</option><option value="email">Email</option><option value="customer">Customer</option></select></label><div class="grow"></div><button class="btn sm" id="bCopyNf">⧉ Not found</button><button class="btn sm" id="bCopyRm">⧉ To remove</button><button class="btn sm" id="bCsv">CSV</button></div><div class="tbl"><table><thead><tr><th>#</th><th>Email</th><th>State</th><th>End</th><th>Left</th><th>Renewed</th><th>Order</th><th>Customer</th><th>Panel</th></tr></thead><tbody id="bTB"></tbody></table></div></div>';
  draw('def');
  $('#bSort').onchange=(ev)=>draw(ev.target.value);
  $('#bCopyNf').onclick=()=>scCopy(r.rows.filter((x)=>x.state==='not_found').map((x)=>x.email));
  $('#bCopyRm').onclick=()=>scCopy(r.rows.filter((x)=>x.state==='expired'||x.state==='ended').map((x)=>x.email));
  $('#bCsv').onclick=()=>scCsv('bulk_check',['n','email','state','start','end','days_left','renewed','order','customer','panel'],r.rows.map((x)=>[x.n,x.email,x.state,x.start,x.end,x.days_left,x.renewed?'yes':'',x.order_id,x.customer,x.panel]));};}
// ── LOOKUP TAB ──
function scLookup(){const b=$('#scBody');
 b.innerHTML='<div class="card bar"><input type="search" id="hq" placeholder="Type any email or part of it…" style="flex:1" autocomplete="off"></div><div id="hOut"></div>';
 const go2=async()=>{const v=$('#hq').value.trim();if(v.length<2){$('#hOut').innerHTML='';return;}if(v.indexOf('@')>0&&/\\.[a-z]{2,}$/i.test(v))return scProfile(v);
  const r=await api('scan/search?q='+encodeURIComponent(v));$('#hOut').innerHTML='<div class="card" style="margin-top:12px">'+((r.results||[]).map((x)=>'<div class="sr click" data-e="'+esc(x.email)+'">'+avatar(x.email,32)+'<div class="sr-m"><b>'+esc(x.email)+'</b><span>'+x.seen_in.map(esc).join(' · ')+'</span></div></div>').join('')||'<div class="muted small" style="padding:8px">Nothing found.</div>')+'</div>';
  $('#hOut').querySelectorAll('[data-e]').forEach((el)=>el.onclick=()=>scProfile(el.dataset.e));};
 let tmr;$('#hq').oninput=()=>{clearTimeout(tmr);tmr=setTimeout(go2,250);};$('#hq').onkeydown=(e)=>{if(e.key==='Enter')go2();};
 setTimeout(()=>{if(!isPhone())$('#hq').focus();},100);
 const rs=$('#hBody');}

// ═══ V168.06 — 🔔 Notifications (automation notices live here, not the main bot) ═══
NAV.splice(1,0,['notifs','🔔','Notifications']);
const nfMeta=(m)=>{try{return typeof m==='string'?JSON.parse(m):m;}catch(_){return null;}};
PAGES.notifs=async function(){const r=await api('notify');
 const routeName={app:'📱 In the app only',channel:'📢 A Telegram channel',main:'🤖 The main bot',off:'🔕 Off'}[r.route]||r.route;
 main.innerHTML='<div class="ph"><h1>🔔 Notifications</h1><span class="muted small">'+r.unread+' unread</span></div>'+
 '<div class="card bar"><span class="muted small">Automation notices (auto-poster, shorts, AI &amp; credit errors) arrive here — not in the main bot. Sales &amp; orders stay in the bot.</span><div class="grow"></div><label>Send them to <select id="nfRoute"><option value="app"'+(r.route==='app'?' selected':'')+'>📱 App only</option><option value="channel"'+(r.route==='channel'?' selected':'')+'>📢 Telegram channel</option><option value="main"'+(r.route==='main'?' selected':'')+'>🤖 Main bot</option><option value="off"'+(r.route==='off'?' selected':'')+'>🔕 Off</option></select></label>'+(r.route==='channel'?'<span class="muted small">'+(r.channel?'channel '+esc(r.channel):'⚠️ run /notifyhere in your channel')+'</span>':'')+'<button class="btn" id="nfRead">✓ Mark all read</button></div>'+
 '<div id="nfList">'+(r.items.length?r.items.map(nfCard).join(''):'<div class="empty">✅ Nothing here. New automation notices will show up as they happen.</div>')+'</div>';
 $('#nfRoute').onchange=async()=>{await apiPost('notify/route',{route:$('#nfRoute').value});toast('✅ Saved');PAGES.notifs();};
 $('#nfRead').onclick=async(e)=>{await act(e.currentTarget,()=>apiPost('notify/read',{}));setBadge(0);PAGES.notifs();};
 bindNf();};
function nfCard(n){const m=nfMeta(n.meta);const ap=m&&m.approve;
 return '<div class="nfc'+(n.read?'':' un')+'" data-id="'+n.id+'"><div class="nfh"><b>'+esc(n.title||({shorts:'📹 Shorts',autoposter:'📣 Auto-Poster',automation:'🔔 Automation'}[n.category]||'🔔'))+'</b><span class="muted small">'+when(n.created_at)+'</span></div><div class="nfb">'+esc(n.body||'').replace(/\\n/g,'<br>').replace(/(https?:\\/\\/[^\\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>')+'</div>'+
  (ap?'<div class="row"><button class="btn pri" data-ap="'+n.id+'">✅ Post it</button><button class="btn" data-sk="'+n.id+'">🗑 Skip</button></div>':'')+'</div>';}
function bindNf(){main.querySelectorAll('[data-ap]').forEach((b)=>b.onclick=async()=>{const c=b.closest('.nfc');const n=(await api('notify')).items.find((x)=>String(x.id)===b.dataset.ap);const r=await act(b,()=>apiPost('notify/approve',{id:+b.dataset.ap,meta:nfMeta(n&&n.meta)}));c.querySelector('.row').innerHTML='<span class="ok">'+esc(r.ok?(r.message||'✅ Posted'):('❌ '+(r.error||'failed')))+'</span>';});
 main.querySelectorAll('[data-sk]').forEach((b)=>b.onclick=async()=>{const c=b.closest('.nfc');const n=(await api('notify')).items.find((x)=>String(x.id)===b.dataset.sk);await act(b,()=>apiPost('notify/approve',{id:+b.dataset.sk,skip:true,meta:nfMeta(n&&n.meta)}));c.querySelector('.row').innerHTML='<span class="muted">🗑 Skipped</span>';});}
function setBadge(n){navCounts=Object.assign({},navCounts,{notifs:n||''});renderNav(navCounts);}
async function pollNf(){try{const r=await api('notify/unread');setBadge(r.unread);}catch(_){}}
// ── phone: the ☰ More tab opens a sheet with every section (like WhatsApp's tabs + settings) ──
function moreSheet(){drawer('More','<div class="sheet">'+NAV.filter((n)=>n[0]!=='sep').map((n)=>'<a href="#'+n[0]+'"><span>'+n[1]+'</span>'+esc(n[2])+(navCounts[n[0]]?'<b>'+navCounts[n[0]]+'</b>':'')+'</a>').join('')+
 '<button onclick="closeDrawer();lockApp()"><span>🔒</span>Lock</button><button onclick="logout()"><span>🚪</span>Log out</button></div>');
 $('#db').querySelectorAll('.sheet a').forEach((a)=>a.addEventListener('click',()=>closeDrawer()));}
(function(){const tb=document.createElement('button');tb.className='topbtn';tb.title='Lock';tb.textContent='🔒';tb.onclick=()=>lockApp();$('.top').appendChild(tb);})();
async function render(){const {page,qs}=route();renderNav(navCounts);if(!window.__nfPoll){window.__nfPoll=setInterval(()=>{if(typeof pollNf==='function')pollNf();},30000);setTimeout(()=>{if(typeof pollNf==='function')pollNf();},1500);}clearInterval(timer);main.innerHTML='<div class="skel"></div>';
 try{await (PAGES[page]||PAGES.home)(qs);}catch(e){main.innerHTML='<div class="card empty">Could not load: '+esc(e.message)+'</div>';}
 if(page==='home')timer=setInterval(()=>{if(!document.hidden&&!$('#drawer').classList.contains('on'))PAGES.home(route().qs).catch(()=>{});},60000);}
// ═══ V167.84 — 🔒 app lock: the code is asked every time the app is opened, or the screen turns off / the device sleeps ═══
let lastAct=Date.now(),idleMin=0,hidW=0,hidM=0,isLocked=true,graceUntil=0;
const idleSec=()=>Math.max(0,Math.round((Date.now()-lastAct)/1000));
['pointerdown','keydown','touchstart','wheel','input'].forEach((ev)=>addEventListener(ev,()=>{lastAct=Date.now();},{passive:true,capture:true}));
function lockDots(){const v=$('#lockI').value;$('#lockD').innerHTML=v?'<span>'+'•'.repeat(Math.min(v.length,16))+'</span>':'<em>••••••</em>';}
function lockApp(initial){if(isLocked&&!initial)return;isLocked=true;try{closeDrawer();}catch(_){}main.innerHTML='';clearInterval(timer);clearInterval(IB.poll);
 document.body.classList.remove('chat-open');document.body.classList.add('locked');$('#lockS').classList.add('on');$('#lockI').value='';lockDots();
 document.title=document.title.replace(/^\\(\\d+\\)\\s*/,'');if(!initial&&navigator.sendBeacon)navigator.sendBeacon('/admin/lock');setTimeout(()=>$('#lockI').focus(),80);}
async function tryUnlock(){askScreenWatch();const i=$('#lockI');const v=i.value;if(!v)return;i.value='';lockDots();$('#lockB').disabled=true;let j={};
 try{const r=await fetch('/admin/unlock',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({p:v})});
  if(r.status===401){location.replace('/admin');return;}j=await r.json().catch(()=>({}));}catch(_){$('#lockB').disabled=false;$('#lockE').textContent='No connection';return;}
 $('#lockB').disabled=false;
 if(j.go==='dash'){isLocked=false;lastAct=Date.now();$('#lockE').textContent='';document.body.classList.remove('locked');$('#lockS').classList.remove('on');
  api('security').then((s)=>{idleMin=Number(s.idle_min)||0;}).catch(()=>{});render();renderTabbar();pollCounts();return;}
 location.replace('/admin/play');}
$('#lockB').onclick=tryUnlock;$('#lockI').addEventListener('keydown',(e)=>{if(e.key==='Enter'){e.preventDefault();tryUnlock();}});$('#lockI').addEventListener('input',lockDots);
$('#lockK').onclick=()=>{const i=$('#lockI');const num=i.getAttribute('inputmode')!=='numeric';i.setAttribute('inputmode',num?'numeric':'text');$('#lockK').textContent=num?'ABC':'123';try{localStorage.setItem('lock_kb',num?'n':'t');}catch(_){}i.blur();setTimeout(()=>i.focus(),50);};
try{if(localStorage.getItem('lock_kb')==='n'){$('#lockI').setAttribute('inputmode','numeric');$('#lockK').textContent='ABC';}}catch(_){}
// V167.94: the phone's own "screen locked" signal (Idle Detection API, Chrome on Android & desktop).
// Asked once (Chrome: "know when you're actively using this device"); from then on locking the phone locks the app at once.
let idleDet=null,screenLockedAt=0;
async function startScreenWatch(){if(idleDet||!('IdleDetector' in window))return;try{if((await navigator.permissions.query({name:'idle-detection'})).state!=='granted')return;
 const d=new IdleDetector();d.addEventListener('change',()=>{if(d.screenState==='locked'){screenLockedAt=Date.now();if(!isLocked)lockApp();}});await d.start({threshold:60000});idleDet=d;}catch(_){}}
function askScreenWatch(){try{if('IdleDetector' in window&&!idleDet)IdleDetector.requestPermission().then((p)=>{if(p==='granted')startScreenWatch();}).catch(()=>{});}catch(_){}}
startScreenWatch();
// V167.87: switching apps, opening a photo or a file picker does NOT lock. Only the screen turning off / the phone or PC sleeping does:
// while the device sleeps the wall clock keeps running but the monotonic clock (performance.now) stops — the gap shows it slept.
const slept=()=>(screenLockedAt&&screenLockedAt>=hidW-1000&&hidW)||hidW&&(Date.now()-hidW)-(performance.now()-hidM)>1500;
document.addEventListener('visibilitychange',()=>{if(document.hidden){hidW=Date.now();hidM=performance.now();if(!isLocked&&navigator.sendBeacon)navigator.sendBeacon('/admin/seen');return;}if(!isLocked&&slept())lockApp();hidW=0;});
document.addEventListener('resume',()=>{if(!isLocked&&slept())lockApp();});
addEventListener('pagehide',()=>{if(!isLocked&&navigator.sendBeacon)navigator.sendBeacon('/admin/seen');});   // V167.92: closing/switching never locks by itself
setInterval(()=>{if(!isLocked&&idleMin>0&&Date.now()-lastAct>idleMin*60000)lockApp();},5000);
document.addEventListener('click',(e)=>{if(e.target.closest('input[type=file],label.att,.ph-pick'))graceUntil=Date.now()+90000;},true);   // the file picker is not "leaving the app"
lockApp(true);
// just signed in (Telegram link / code on the sign-in page), or no code set yet → open straight away
fetch('/admin/api/security',{credentials:'same-origin',headers:{'X-Idle':'0'}}).then((r)=>{if(r.status===401){location.replace('/admin');return;}if(!r.ok)return;
 return r.json().then((s)=>{idleMin=Number(s.idle_min)||0;isLocked=false;document.body.classList.remove('locked');$('#lockS').classList.remove('on');render();renderTabbar();pollCounts();});}).catch(()=>{});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'}).catch(()=>{});
</script></body></html>`;
}

/**
 * The lock screen = start screen of the phone app.
 * One password field: the dashboard password signs in; the game password opens
 * Snake (and nothing else); a wrong one is refused. `look` = 'admin' | 'snake'.
 */
function loginPage(storeName, msg = '', { look = 'admin', hasPassword = true, autoplay = false } = {}) {
  const name = String(storeName || 'DIGITRUST').replace(/[<>&"]/g, '');
  const snake = look === 'snake';
  const title = snake ? 'Snake' : `${name} Admin`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="${snake ? '#10291c' : '#1a1a1a'}">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="${title}">
<link rel="manifest" href="/admin/manifest.webmanifest"><link rel="apple-touch-icon" href="/admin/icon/${snake ? 'snake' : 'admin'}-180.png">
<link rel="icon" href="/admin/icon/${snake ? 'snake' : 'admin'}-192.png"><title>${title}</title>
<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;height:100%;overscroll-behavior:none}
body{background:${snake ? 'radial-gradient(circle at 50% 30%,#1f5236,#0b1f14)' : 'radial-gradient(circle at 50% 30%,#2b2b2b,#111)'};color:#fff;
font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;
padding:env(safe-area-inset-top) 16px env(safe-area-inset-bottom)}
.lock{width:100%;max-width:340px;text-align:center}.lock img{width:88px;height:88px;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
h1{font-size:22px;margin:18px 0 4px}.sub{color:rgba(255,255,255,.6);font-size:14px;margin:0 0 24px}
/* the code is never a password field and never in a form: browsers and phones have nothing to offer to save */
.pbox{position:relative}#p{position:absolute;inset:0;width:100%;height:52px;opacity:0;font-size:16px;border:0}
#pd{height:52px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:26px;letter-spacing:6px;pointer-events:none}
#pd em{font-style:normal;color:rgba(255,255,255,.25)}.pbox:focus-within #pd{border-color:#5bd47b}
.kb{margin-top:12px;background:transparent;border:1px solid rgba(255,255,255,.25);color:rgba(255,255,255,.75);border-radius:10px;padding:6px 14px;font-size:13px}
button.go{width:100%;height:50px;margin-top:12px;border:0;border-radius:14px;background:#5bd47b;color:#0b3d1f;font-size:17px;font-weight:700;cursor:pointer}
.err{min-height:22px;margin-top:12px;color:#ff8a80;font-size:14px}.shake{animation:sh .35s}@keyframes sh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.note{margin-top:22px;color:rgba(255,255,255,.45);font-size:12px}
#game{display:none;position:fixed;inset:0;background:#0b1f14;flex-direction:column;align-items:center;justify-content:center;padding:env(safe-area-inset-top) 10px env(safe-area-inset-bottom)}
#game.on{display:flex}.hud{display:flex;justify-content:space-between;width:min(92vw,420px);font-weight:700;margin-bottom:10px;color:#cfeedd}
canvas{background:#123322;border-radius:14px;box-shadow:inset 0 0 0 2px #1f5236;touch-action:none;width:min(92vw,420px);height:min(92vw,420px)}
.pad{display:grid;grid-template-columns:repeat(3,64px);gap:8px;margin-top:16px}.pad button{height:56px;border:0;border-radius:14px;background:#1f5236;color:#cfeedd;font-size:22px}
.pad .e{visibility:hidden}.over{position:absolute;text-align:center}.over button{margin-top:12px;padding:12px 26px;border:0;border-radius:12px;background:#5bd47b;color:#0b3d1f;font-weight:700;font-size:16px}
.x{position:fixed;top:calc(env(safe-area-inset-top) + 10px);right:12px;background:rgba(255,255,255,.1);border:0;color:#fff;border-radius:10px;width:36px;height:36px;font-size:18px}
</style></head><body>
<div class="lock" id="lock"><img src="/admin/icon/${snake ? 'snake' : 'admin'}-192.png" alt="">
<h1>${snake ? '🐍 Snake' : name}</h1><p class="sub">${snake ? 'Enter your code to play' : 'Enter your password'}</p>
<div id="f"><div class="pbox"><input id="p" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" name="dash-k-nosave" data-lpignore="true" data-1p-ignore data-form-type="other" aria-label="Code" ${hasPassword ? '' : 'disabled'}><div id="pd"><em>••••••</em></div></div>
<button class="go" id="go" type="button" ${hasPassword ? '' : 'disabled'}>${snake ? 'Play' : 'Unlock'}</button><button class="kb" id="kb" type="button">123</button></div>
<div class="err" id="e">${msg ? String(msg).replace(/[<>&]/g, '') : ''}</div>
${snake ? '' : `<div class="note">${hasPassword ? '' : 'No password yet — set it in the Telegram bot: /dashboard → 🔑.<br>'}Or sign in from the bot: /dashboard</div>`}</div>
<div id="game"><button class="x" onclick="quit()">✕</button><div class="hud"><span>Score <b id="sc">0</b></span><span>Best <b id="bs">0</b></span></div>
<canvas id="cv" width="420" height="420"></canvas><div class="over" id="ov"></div>
<div class="pad"><button class="e"></button><button data-d="0,-1">▲</button><button class="e"></button><button data-d="-1,0">◀</button><button data-d="0,1">▼</button><button data-d="1,0">▶</button></div></div>
<script>
if('serviceWorker' in navigator)navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'}).catch(()=>{});
const f=document.getElementById('f'),p=document.getElementById('p'),e=document.getElementById('e'),pd=document.getElementById('pd');
const dots=()=>{pd.innerHTML=p.value?'•'.repeat(Math.min(p.value.length,16)):'<em>••••••</em>';};p.addEventListener('input',dots);
p.addEventListener('keydown',(k)=>{if(k.key==='Enter'){k.preventDefault();send();}});document.getElementById('go').onclick=()=>send();
const kb=document.getElementById('kb');const setKb=(n)=>{p.setAttribute('inputmode',n?'numeric':'text');kb.textContent=n?'ABC':'123';};
try{setKb(localStorage.getItem('lock_kb')==='n');}catch(_){}kb.onclick=()=>{const n=p.getAttribute('inputmode')!=='numeric';setKb(n);try{localStorage.setItem('lock_kb',n?'n':'t');}catch(_){}p.blur();setTimeout(()=>p.focus(),50);};
setTimeout(()=>{try{p.focus();}catch(_){}},150);
async function send(){e.textContent='';const v=p.value;if(!v)return;
 try{const r=await fetch('/admin/password',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({p:v})});
  const j=await r.json().catch(()=>({}));p.value='';dots();
  if(j.go==='dash'){location.replace('/admin');return;}
  play();}
 catch(_){e.textContent='No connection';}}
// ── Snake ──
const N=20,cv=document.getElementById('cv'),cx=cv.getContext('2d'),C=cv.width/N;let sn,dir,nd,food,score,alive,timer,speed;
const best=()=>{try{return +localStorage.getItem('snake_best')||0}catch(_){return 0}};
function place(){do{food=[Math.floor(Math.random()*N),Math.floor(Math.random()*N)]}while(sn.some(s=>s[0]===food[0]&&s[1]===food[1]))}
let started=false;
function reset(){sn=[[8,10],[7,10],[6,10]];dir=[1,0];nd=[1,0];score=0;alive=true;speed=140;started=false;place();document.getElementById('sc').textContent=0;
 document.getElementById('bs').textContent=best();clearInterval(timer);draw();
 document.getElementById('ov').innerHTML='<div style="font-size:18px;font-weight:700;opacity:.9">Swipe or tap an arrow to start</div>';}
function start(){if(started||!alive)return;started=true;document.getElementById('ov').innerHTML='';timer=setInterval(step,speed);}
function step(){if(!alive)return;dir=nd;const h=[sn[0][0]+dir[0],sn[0][1]+dir[1]];
 if(h[0]<0||h[1]<0||h[0]>=N||h[1]>=N||sn.some(s=>s[0]===h[0]&&s[1]===h[1]))return over();
 sn.unshift(h);if(h[0]===food[0]&&h[1]===food[1]){score++;document.getElementById('sc').textContent=score;place();
  if(score%4===0&&speed>70){speed-=10;clearInterval(timer);timer=setInterval(step,speed);}}else sn.pop();draw();}
function draw(){cx.fillStyle='#123322';cx.fillRect(0,0,cv.width,cv.height);
 cx.fillStyle='#eb4646';cx.beginPath();cx.arc(food[0]*C+C/2,food[1]*C+C/2,C*0.38,0,7);cx.fill();
 sn.forEach((s,i)=>{cx.fillStyle=i?'#5fd778':'#8cf096';const r=C*0.28,x=s[0]*C+1.5,y=s[1]*C+1.5,w=C-3;
  cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+w,r);cx.arcTo(x+w,y+w,x,y+w,r);cx.arcTo(x,y+w,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.fill();});}
function over(){alive=false;clearInterval(timer);try{if(score>best())localStorage.setItem('snake_best',score)}catch(_){}
 document.getElementById('bs').textContent=best();document.getElementById('ov').innerHTML='<div style="font-size:26px;font-weight:800">Game over</div><div>Score '+score+'</div><button onclick="reset()">Play again</button>';}
function turn(x,y){if(!alive)return;if(x===-dir[0]&&y===-dir[1]&&started)return;if(!started&&x===-dir[0]&&y===-dir[1])return start();nd=[x,y];start();}
document.querySelectorAll('.pad button[data-d]').forEach(b=>b.onclick=()=>{const d=b.dataset.d.split(',').map(Number);turn(d[0],d[1]);});
document.addEventListener('keydown',(k)=>{if(!document.getElementById('game').classList.contains('on'))return;
 const m={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[k.key];if(m){k.preventDefault();turn(m[0],m[1]);}});
let t0=null;cv.addEventListener('touchstart',(t)=>{t0=[t.touches[0].clientX,t.touches[0].clientY]},{passive:true});
cv.addEventListener('touchend',(t)=>{if(!t0)return;const dx=t.changedTouches[0].clientX-t0[0],dy=t.changedTouches[0].clientY-t0[1];
 if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;Math.abs(dx)>Math.abs(dy)?turn(Math.sign(dx),0):turn(0,Math.sign(dy));t0=null;},{passive:true});
function play(){document.getElementById('lock').style.display='none';document.getElementById('game').classList.add('on');reset();}
function quit(){clearInterval(timer);document.getElementById('game').classList.remove('on');document.getElementById('lock').style.display='';p.value='';dots();}
${autoplay ? 'play();' : ''}
</script></body></html>`;
}

module.exports = { app, loginPage };
