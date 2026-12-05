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
.chart svg{width:100%;height:220px;display:block}.legend{display:flex;gap:16px;font-size:12px;color:var(--ink2);margin-top:6px}
.empty{padding:28px;text-align:center;color:var(--muted)}
.skel{background:linear-gradient(90deg,#eee,#f6f6f6,#eee);background-size:200% 100%;animation:s 1.2s infinite;border-radius:8px;height:120px}@keyframes s{to{background-position:-200% 0}}
@media(max-width:1100px){.g6{grid-template-columns:repeat(3,1fr)}.g3,.g2{grid-template-columns:1fr}}
@media(max-width:760px){nav{position:fixed;left:-260px;z-index:35;transition:left .2s;top:56px}nav.on{left:0}.burger{display:block}.g6{grid-template-columns:repeat(2,1fr)}main{padding:14px}.me span{display:none}}
</style></head><body>
<div class="top"><button class="burger" onclick="nav.classList.toggle('on')">☰</button><div class="logo"><i>${name.slice(0, 1)}</i>${name}</div>
<div class="search"><input id="gs" placeholder="Search orders, customers, products" autocomplete="off"></div>
<div class="me"><span id="who">Admin</span><button onclick="logout()">Log out</button></div></div>
<div class="wrap"><nav id="nav"></nav><main id="main"><div class="skel"></div></main></div>
<div class="shade" id="shade" onclick="closeDrawer()"></div><aside class="drawer" id="drawer"><header><b id="dt"></b><button onclick="closeDrawer()">✕</button></header><div class="in" id="db"></div></aside>
<script>
const NAV=[['home','🏠','Home'],['orders','📥','Orders'],['products','🏷️','Products'],['customers','👤','Customers'],['payments','💳','Payments'],
['chatgpt','🤖','ChatGPT seats'],['support','💬','Support'],['sep'],['marketing','📺','Marketing'],['suppliers','🔌','Suppliers'],['sep'],['settings','⚙️','Settings']];
const $=(s)=>document.querySelector(s);const main=$('#main');const nav=$('#nav');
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
async function api(p){const ac=new AbortController();const to=setTimeout(()=>ac.abort(),25000);let r;
 try{r=await fetch('/admin/api/'+p,{credentials:'same-origin',signal:ac.signal});}catch(e){throw new Error(e.name==='AbortError'?'the server took too long — tap Refresh or try again in a minute':'no connection');}finally{clearTimeout(to);}
if(r.status===401){location.href='/admin';throw new Error('logged out')}if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
function route(){const h=(location.hash.slice(1)||'home');const [page,qs]=h.split('?');return{page,qs:new URLSearchParams(qs||'')};}
function go(h){location.hash=h;}
function renderNav(counts){const {page}=route();nav.innerHTML=NAV.map((n)=>n[0]==='sep'?'<div class="sep"></div>':
 '<a href="#'+n[0]+'" class="'+(page===n[0]?'on':'')+'"><span>'+n[1]+'</span>'+n[2]+(counts&&counts[n[0]]?'<b>'+counts[n[0]]+'</b>':'')+'</a>').join('');}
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
 rows.map((r,i)=>'<tr class="'+(onclick?'click':'')+'" '+(onclick?'data-i="'+i+'"':'')+'>'+cols.map((c)=>'<td class="'+(c.num?'num':'')+'">'+c.f(r)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function bindRows(sel,rows,fn){main.querySelectorAll(sel+' tr.click').forEach((tr)=>tr.onclick=()=>fn(rows[tr.dataset.i]));}

const ORDER_COLS=[{t:'Order',f:(r)=>'<b>#'+r.id+'</b>'},{t:'Date',f:(r)=>when(r.created_at)},{t:'Customer',f:who},{t:'Product',f:(r)=>esc(r.title||'—')+(r.quantity>1?' <span class="muted">×'+r.quantity+'</span>':'')},
 {t:'Payment',f:(r)=>esc(r.payment_method||'—')},{t:'Status',f:(r)=>badge(r.status)},{t:'Total',num:1,f:(r)=>money(r.total_price)}];
async function orderDrawer(id){const o=await api('order/'+id);const profit=o.cost&&o.cost.c!=null?o.total_price-o.cost.c:null;
 drawer('Order #'+o.id,'<dl class="kv"><dt>Status</dt><dd>'+badge(o.status)+'</dd><dt>Date</dt><dd>'+when(o.created_at)+'</dd><dt>Paid</dt><dd>'+when(o.paid_at)+'</dd>'+
 '<dt>Customer</dt><dd><a href="#customers?id='+o.user_id+'">'+who(o)+'</a> <span class="muted">'+o.user_id+'</span></dd><dt>Product</dt><dd>'+esc(o.title)+' ×'+o.quantity+'</dd>'+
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
 main.innerHTML='<h1>Home <small>'+({today:'Today','7d':'Last 7 days','30d':'Last 30 days','90d':'Last 90 days'})[d.range]+' · compared with the period before</small></h1>'+
 '<div class="filters"><div class="tabs">'+['today','7d','30d','90d'].map((x)=>'<button class="'+(x===d.range?'on':'')+'" onclick="go(\\'home?r='+x+'\\')">'+({today:'Today','7d':'7 days','30d':'30 days','90d':'90 days'})[x]+'</button>').join('')+'</div></div>'+
 '<div class="grid g6">'+K.map((x)=>'<div class="card kpi"><span class="l">'+x[0]+'</span><div class="v">'+x[1]+'</div>'+x[2]+'</div>').join('')+'</div>'+
 '<div class="grid g3"><div class="card chart"><h2>Sales over time <span class="muted small">'+money(k.revenue)+' · '+k.orders+' orders · '+k.buyers+' buyers</span></h2>'+chart(d.series)+'</div>'+
 '<div class="card todo"><h2>To do</h2>'+(d.alerts.length?d.alerts.map((a)=>'<div><span class="dot" style="background:'+(a.level==='warn'?'#e51c00':'#2c6ecb')+'"></span><a href="#'+a.go+'">'+esc(a.text)+'</a></div>').join(''):'<div class="muted">✅ Nothing waiting. All good.</div>')+
 (k.refundCount?'<div><span class="dot" style="background:#8a8a8a"></span><span class="muted">'+k.refundCount+' refund(s) · '+money(k.refunds)+'</span></div>':'')+'</div></div>'+
 '<div class="grid g2"><div class="card"><h2>Top products</h2>'+(d.top.length?d.top.map((t)=>'<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><span>'+esc(t.title)+'</span><b>'+money(t.rev)+'</b></div><div class="bar"><i style="width:'+(t.rev/maxTop*100).toFixed(0)+'%"></i></div><span class="muted small">'+t.n+' order(s)</span></div>').join(''):'<div class="empty">No sales in this period.</div>')+'</div>'+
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
 '<div class="card"><h2>Purchases</h2>'+table([{t:'#',f:(r)=>r.id},{t:'When',f:(r)=>when(r.created_at)},{t:'Supplier',f:(r)=>esc(r.link)},{t:'Into',f:(r)=>esc(r.title||'—')},{t:'Asked → added',num:1,f:(r)=>r.qty+' → '+r.added},{t:'Cost',num:1,f:(r)=>r.cost==null?'—':money(r.cost)},{t:'Status',f:(r)=>badge(r.status)+(r.trigger==='auto'?' <span class="muted small">auto</span>':'')}],d.buys)+'</div>';},

async settings(){const d=await api('sessions');
 main.innerHTML='<h1>Settings</h1><div class="card"><h2>Signed-in browsers</h2>'+table([{t:'Since',f:(r)=>when(new Date(r.created_at).toISOString())},{t:'Last seen',f:(r)=>when(new Date(r.last_seen).toISOString())},{t:'IP',f:(r)=>esc(r.ip)},{t:'Browser',f:(r)=>'<span class="small">'+esc(String(r.agent).slice(0,70))+'</span>'}],d.sessions)+
 '<p><button class="pill" onclick="logoutAll()">Log out everywhere</button></p><p class="muted small">To sign in again, ask the bot: /admin → 🖥 Dashboard. Links work once and expire after 10 minutes.</p></div>';},
};
async function logoutAll(){if(!confirm('Log out every browser, including this one?'))return;await fetch('/admin/logout-all',{method:'POST',credentials:'same-origin'});location.href='/admin';}
async function customerDrawer(id,fromRoute){const c=await api('customer/'+id);if(fromRoute&&!main.querySelector('#ct'))await PAGES.customers(new URLSearchParams());
 drawer(c.username?'@'+c.username:String(c.id),'<dl class="kv"><dt>Telegram ID</dt><dd>'+c.id+'</dd><dt>Name</dt><dd>'+esc([c.first_name,c.last_name].filter(Boolean).join(' ')||'—')+'</dd><dt>Wallet</dt><dd>'+money(c.balance)+'</dd><dt>Spent (rank)</dt><dd>'+money(c.rank_spend)+'</dd>'+
 '<dt>Joined</dt><dd>'+when(c.created_at)+'</dd><dt>Last seen</dt><dd>'+when(c.last_seen)+'</dd><dt>Language</dt><dd>'+esc(c.language||'—')+'</dd><dt>Flags</dt><dd>'+(c.is_vip?'VIP ':'')+(c.is_banned?'banned':'')+'</dd></dl>'+
 '<h3>Orders</h3><div class="list">'+(c.orders.map((o)=>'<div><span><a href="#orders?q='+o.id+'">#'+o.id+'</a> '+esc(o.title||'')+' <span class="muted small">'+when(o.created_at)+'</span></span><span>'+badge(o.status)+' <b>'+money(o.total_price)+'</b></span></div>').join('')||'<div class="muted">none</div>')+'</div>'+
 '<h3>Wallet</h3><div class="list">'+(c.transactions.map((t)=>'<div><span>'+esc(t.type)+' <span class="muted small">'+when(t.created_at)+'</span></span><b>'+money(t.amount)+'</b></div>').join('')||'<div class="muted">none</div>')+'</div>');}
let timer=null;
async function render(){const {page,qs}=route();renderNav(navCounts);clearInterval(timer);main.innerHTML='<div class="skel"></div>';
 try{await (PAGES[page]||PAGES.home)(qs);}catch(e){main.innerHTML='<div class="card empty">Could not load: '+esc(e.message)+'</div>';}
 if(page==='home')timer=setInterval(()=>{if(!document.hidden&&!$('#drawer').classList.contains('on'))PAGES.home(route().qs).catch(()=>{});},60000);}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'}).catch(()=>{});
</script></body></html>`;
}

/**
 * The lock screen = start screen of the phone app.
 * One password field: the dashboard password signs in; the game password opens
 * Snake (and nothing else); a wrong one is refused. `look` = 'admin' | 'snake'.
 */
function loginPage(storeName, msg = '', { look = 'admin', hasPassword = true } = {}) {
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
input{width:100%;height:52px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-size:20px;
text-align:center;letter-spacing:4px;outline:none}input:focus{border-color:#5bd47b}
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
<form id="f" autocomplete="off"><input id="p" type="password" inputmode="text" autocomplete="current-password" placeholder="••••••" ${hasPassword ? '' : 'disabled'}>
<button class="go" type="submit" ${hasPassword ? '' : 'disabled'}>${snake ? 'Play' : 'Unlock'}</button></form>
<div class="err" id="e">${msg ? String(msg).replace(/[<>&]/g, '') : ''}</div>
${snake ? '' : `<div class="note">${hasPassword ? '' : 'No password yet — set it in the Telegram bot: /dashboard → 🔑.<br>'}Or sign in from the bot: /dashboard</div>`}</div>
<div id="game"><button class="x" onclick="quit()">✕</button><div class="hud"><span>Score <b id="sc">0</b></span><span>Best <b id="bs">0</b></span></div>
<canvas id="cv" width="420" height="420"></canvas><div class="over" id="ov"></div>
<div class="pad"><button class="e"></button><button data-d="0,-1">▲</button><button class="e"></button><button data-d="-1,0">◀</button><button data-d="0,1">▼</button><button data-d="1,0">▶</button></div></div>
<script>
if('serviceWorker' in navigator)navigator.serviceWorker.register('/admin/sw.js',{scope:'/admin/'}).catch(()=>{});
const f=document.getElementById('f'),p=document.getElementById('p'),e=document.getElementById('e');
f.onsubmit=async(ev)=>{ev.preventDefault();e.textContent='';const v=p.value;if(!v)return;
 try{const r=await fetch('/admin/password',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({p:v})});
  const j=await r.json().catch(()=>({}));p.value='';
  if(j.go==='dash'){location.replace('/admin');return;}
  if(j.go==='game'){play();return;}
  e.textContent=j.error||'Wrong password';f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');}
 catch(_){e.textContent='No connection';}};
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
function quit(){clearInterval(timer);document.getElementById('game').classList.remove('on');document.getElementById('lock').style.display='';}
</script></body></html>`;
}

module.exports = { app, loginPage };
