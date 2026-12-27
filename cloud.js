/* 賦盈 財務系統 試用版：雲端同步＋LINE 單據。
   每位試用者一組代碼＝一本帳；先存在瀏覽器（畫面不等網路），再自動存到雲端。後端沒設定時，就只存在瀏覽器。 */
(function(){
'use strict';
const CFG=window.FY_CFG||{},API=String(CFG.api||''),LINE=String(CFG.line||'').replace(/^@/,''),QR=String(CFG.qr||'');
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const KDB='fy-ledger1',KWS='fy-ws',KREV='fy-rev',KDIRTY='fy-dirty',KON='fy-on';
const AL='ABCDEFGHJKMNPQRSTUVWXYZ',AD='23456789';
const okWs=s=>/^[A-HJKMNP-Z][A-HJKMNP-Z2-9]{9}$/.test(s||'')&&/\d/.test(s);
const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmt=w=>w.slice(0,5)+'-'+w.slice(5);
function newWs(){const a=new Uint8Array(10);crypto.getRandomValues(a);let s=AL[a[0]%AL.length];for(let i=1;i<9;i++)s+=(AL+AD)[a[i]%(AL+AD).length];return s+AD[a[9]%AD.length]}
/* 網址帶 ?ws=代碼：換成那一本帳，再把代碼從網址拿掉 */
try{const u=new URL(location.href),w=clean(u.searchParams.get('ws'));if(u.searchParams.has('ws')){u.searchParams.delete('ws');history.replaceState(null,'',u.pathname+u.search+u.hash);if(okWs(w)&&w!==LS.get(KWS)){LS.set(KWS,w);[KDB,KREV,KDIRTY,KON].forEach(LS.del)}}}catch(e){}
let ws=LS.get(KWS);if(!okWs(ws)){ws=newWs();LS.set(KWS,ws)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hm=()=>{const d=new Date();return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)};

async function post(body,ms){
 if(!API)throw new Error('noapi');
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),ms||15000);
 try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({ws},body)),signal:ctl.signal});return await r.json()}
 finally{clearTimeout(tm)}
}
/* ---- 狀態 ---- */
const st={s:API?'idle':'local',t:'',line:0,note:''};
const TXT={local:'只存在這台裝置',idle:'還沒有修改；一改就自動存到雲端',saving:'儲存中…',saved:'已存到雲端',offline:'連不到雲端，先存在這台裝置；恢復後自動補存',stale:'另一台裝置剛改過，已載入最新的',full:'試用名額滿了，先存在這台裝置',limit:'今天存太多次了，先存在這台裝置'};
const SHORT={local:'本機',idle:'雲端',saving:'儲存中',saved:'已存',offline:'離線',stale:'已更新',full:'本機',limit:'本機'};
const insts=[],fresh=[];
const _mount=Ledger.mount,_mock=Ledger.mock;
Ledger.mount=function(el,api,opt){const i=_mount(el,api,opt);insts.push(i);return i};
const refresh=()=>{fresh.forEach(f=>f());insts.forEach(i=>{try{i.reload()}catch(e){}})};
function adopt(data,rev){LS.set(KDB,data);LS.set(KREV,String(rev));LS.del(KDIRTY);LS.set(KON,'1')}
/* ---- 讀：雲端有較新的就換上 ---- */
let pulling=null;
function pull(){
 if(!API)return Promise.resolve(false);
 if(pulling)return pulling;
 return pulling=(async()=>{try{
   const r=await post({a:'load'},12000);if(!r||!r.ok)throw new Error((r&&r.err)||'load');
   st.line=r.line?1:0;const dirty=LS.get(KDIRTY)==='1';
   if(r.data&&r.rev!==(+LS.get(KREV)||0)){if(dirty)LS.set(KDB+'-bak',LS.get(KDB)||'');const had=LS.get(KON)==='1'||dirty;adopt(r.data,r.rev);st.s=had?'stale':'saved';refresh();paint();return true}
   if(r.data)LS.set(KON,'1');
   if(dirty)schedule(0);else if(st.s!=='saving')st.s=r.data?'saved':'idle';
   paint();return false
  }catch(e){if(st.s!=='saving')st.s='offline';paint();return false}finally{pulling=null}})();
}
/* ---- 寫：改完 0.7 秒後整本存上去；版次對不上就先讀雲端的 ---- */
let timer=0,pushing=false,again=false;
/* 開頁時系統自己補的預設值（月結規則等）不算修改；人動過手才開始存，免得只是看一眼就在雲端留一筆 */
let armed=LS.get(KON)==='1';['pointerdown','keydown'].forEach(t=>addEventListener(t,()=>{armed=true},{capture:true,once:true}));
function touch(){if(!armed)return;LS.set(KDIRTY,'1');schedule()}
function schedule(ms){if(!API)return;clearTimeout(timer);timer=setTimeout(push,ms==null?700:ms);st.s='saving';paint()}
async function push(){
 if(pushing){again=true;return}
 const data=LS.get(KDB);if(!data){st.s='idle';return paint()}
 pushing=true;let wait=1200;
 try{
  const r=await post({a:'save',rev:LS.get(KON)==='1'?(+LS.get(KREV)||0):null,data},25000);
  if(r&&r.ok){LS.set(KREV,String(r.rev));LS.set(KON,'1');if(LS.get(KDB)===data)LS.del(KDIRTY);else again=true;st.s='saved';st.t=hm()}
  else if(r&&r.stale){LS.set(KDB+'-bak',data);const g=await post({a:'load'},12000);if(g&&g.ok&&g.data){adopt(g.data,g.rev);st.s='stale';refresh()}else st.s='offline'}
  else if(r&&r.busy){again=true;wait=2500}
  else st.s=r&&r.err==='full'?'full':r&&r.err==='limit'?'limit':'offline';
 }catch(e){st.s='offline'}
 pushing=false;paint();
 if(again){again=false;schedule(wait)}
}
addEventListener('online',()=>{if(LS.get(KDIRTY)==='1')schedule(0)});
let seen=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'||Date.now()-seen<20000)return;seen=Date.now();if(LS.get(KDIRTY)==='1')schedule(0);else if(!pushing)pull()});
/* ---- LINE 單據：自己的（雲端）排前面，後面接範例；確認狀態存在自己的帳裡 ---- */
const CATU=['未分類','原材料採購','總工務採購','外發加工'];let sig='';
const toCase=c=>({id:c.id,t:c.t,name:c.kind==='text'?'你傳的文字':'你傳的照片',unit:CATU[c.cat]||CATU[0],cat:c.cat||0,st:'完成',light:c.amt?'🟢':'🟡',
 issues:(c.amt?'讀到金額 '+Number(c.amt).toLocaleString('en-US'):'沒讀到金額，請看照片自己填')+(c.date?'、日期 '+c.date:'')+(c.note?'（'+c.note+'）':''),n:1,fin:'待確認',amt:c.amt,own:1,img:c.img?1:0,sd:c.date||''});
const sigOf=cs=>cs.map(c=>c.id+':'+c.cat).join(',');
async function inbox(m){
 const base=await m.getInbox(),d=await m.getAll(),fin={};(d.fin||[]).forEach(r=>{fin[r.id]=r.fin});
 let mine=[],err=false;
 if(API){try{const r=await post({a:'inbox'},12000);if(r&&r.ok){st.line=r.line?1:0;mine=(r.cases||[]).map(toCase);sig=sigOf(r.cases||[])}else err=true}catch(e){err=true}}
 const cases=mine.concat(base.cases.map(c=>Object.assign({},c)));cases.forEach(c=>{if(fin[c.id])c.fin=fin[c.id]});paint();
 return{cases,src:mine.length?'你用 LINE 傳的 '+mine.length+' 張＋範例單據':err?'連不到雲端，先看範例單據':LINE&&API?(st.line?'LINE 已綁定，還沒有單據；下面是範例':'範例單據；按「代碼」接上 LINE 就能自己傳'):'範例單據'};
}
setInterval(async()=>{
 if(!API||!LINE||!st.line||document.visibilityState!=='visible'||pushing)return;
 if(!insts.some(i=>/^(post|in|home)$/.test(i.mode||'')))return;
 const a=document.activeElement;if(a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))return;
 try{const r=await post({a:'inbox'},10000);if(r&&r.ok&&sigOf(r.cases||[])!==sig)insts.forEach(i=>i.reload())}catch(e){}
},20000);
/* 從 LINE 切回這一頁時馬上查一次：剛綁定、剛傳的單據不用重新整理就出現 */
let lastBack=0;
async function back(){
 if(!API||!LINE||document.visibilityState!=='visible'||pushing||Date.now()-lastBack<8000)return;
 const a=document.activeElement;if(a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))return;
 lastBack=Date.now();
 try{const r=await post({a:'inbox'},10000);if(!r||!r.ok)return;const was=st.line,now=r.line?1:0;if(now!==was||sigOf(r.cases||[])!==sig){st.line=now;paint();insts.forEach(i=>i.reload())}}catch(e){}
}
document.addEventListener('visibilitychange',back);window.addEventListener('focus',back);
Ledger.mock=function(){
 let m=_mock();fresh.push(()=>{m=_mock()});
 const mut=fn=>(...a)=>{const p=m[fn](...a);touch();return p};
 return{get name(){return API?'雲端（試用代碼 '+fmt(ws)+'）':m.name},
  getAll:()=>m.getAll(),getReport:()=>m.getReport(),getInbox:()=>inbox(m),
  upsert:mut('upsert'),reset:mut('reset'),remove:mut('remove'),putAll:mut('putAll'),addRows:mut('addRows'),removeRows:mut('removeRows'),
  setFin:(id,fin)=>{const p=m.upsert('fin',{id:String(id),fin:String(fin)});touch();return p}};
};
/* ---- 畫面：一顆「代碼」鈕＋一張卡（代碼｜LINE｜資料），不佔版面 ---- */
const css=document.createElement('style');css.textContent=`
.fyc{flex:none;display:inline-flex;align-items:center;gap:6px;font:800 12px/1 Inter,'Noto Sans TC',sans-serif;color:#f5d27a;background:#1a1711;border:1px solid #5a4a22;border-radius:999px;padding:4px 10px;cursor:pointer;white-space:nowrap}
.fyc:hover{border-color:#f5d27a}.fyc:focus-visible,.fyk button:focus-visible,.fyk a:focus-visible,.fyk input:focus-visible{outline:2px solid #f5d27a;outline-offset:2px}
.fyc i{width:8px;height:8px;border-radius:50%;background:#8a8273}.fyc i.saved,.fyc i.idle{background:#3ddc84}.fyc i.saving{background:#f5d27a;animation:fyb 1s infinite}.fyc i.offline,.fyc i.full,.fyc i.limit{background:#ff6b5a}.fyc i.stale{background:#5fe1ff}
.fyc span{font-weight:600;color:#cfc6b2}@keyframes fyb{50%{opacity:.3}}@media (prefers-reduced-motion:reduce){.fyc i.saving{animation:none}}
.fys{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:12px}.fys[hidden]{display:none}
.fyk{width:min(560px,100%);max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#12100c;color:#efe8d8;border:1px solid #5a4a22;border-radius:16px;box-shadow:0 24px 80px #000;font:14px/1.5 'Noto Sans TC',Inter,sans-serif;overflow:hidden}
.fyk header{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #2a2620}.fyk header button{font:800 13px/1 inherit;color:#cfc6b2;background:none;border:0;border-radius:999px;padding:8px 12px;cursor:pointer}
.fyk header button[aria-selected=true]{background:#f5d27a;color:#120e05}.fyk header .x{margin-left:auto;font-size:20px;padding:4px 10px;color:#efe8d8}
.fyk section{padding:12px 14px;display:flex;flex-direction:column;gap:8px;min-height:0}.fyk section[hidden]{display:none}
.fyk h3{margin:0;font:900 15px/1.3 'Noto Sans TC',sans-serif;color:#f5d27a}.fyk p{margin:0;color:#cfc6b2;font-size:13px}.fyk p b{color:#efe8d8}
.fyk .code{font:900 clamp(24px,7vw,34px)/1.1 Inter,monospace;letter-spacing:.08em;color:#fff;user-select:all}
.fyk .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.fyk .bt,.fyk a.bt{font:800 13px/1 'Noto Sans TC',sans-serif;color:#efe8d8;background:#221e16;border:1px solid #5a4a22;border-radius:10px;padding:9px 12px;cursor:pointer;text-decoration:none}
.fyk .bt.pri{background:#f5d27a;color:#120e05;border-color:#f5d27a}.fyk .bt.red{color:#ff8b7d;border-color:#6b2a22}.fyk .bt[disabled]{opacity:.5;cursor:default}
.fyk input{flex:1;min-width:0;font:800 15px/1 Inter,monospace;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:#0b0a08;border:1px solid #5a4a22;border-radius:10px;padding:9px 10px}
.fyk .st{font-size:12px;color:#9c937f}.fyk .st b{color:#3ddc84}.fyk .st.bad b{color:#ff8b7d}
.fyk ol{margin:0;padding-left:1.3em;color:#efe8d8;font-size:13px}.fyk ol li{margin:1px 0}.fyk .two{display:flex;gap:12px;align-items:center}.fyk .two>div:first-child{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.fyk .two>.qr{flex:0 0 116px;width:116px;background:#fff;border-radius:10px;padding:6px;line-height:0}.fyk .qr svg{width:100%;height:auto}.fyk small{color:#9c937f;font-size:11px}
@media (max-width:560px),(max-height:420px){.fyk .qr{display:none}}
@media (max-height:420px){.fyk{width:min(720px,100%)}.fyk section{padding:8px 12px;gap:5px}.fyk p,.fyk ol{font-size:12px;line-height:1.35}.fyk .code{font-size:24px}.fyk .bt,.fyk a.bt{padding:7px 10px}.fyk input{padding:7px 10px}.fyk header{padding:4px 8px}.fyk header button{padding:6px 10px}}
.fyp{position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;color:#efe8d8;font:14px 'Noto Sans TC',sans-serif}.fyp[hidden]{display:none}
.fyp img{max-width:100%;max-height:100%;object-fit:contain}.fyp button{position:absolute;top:10px;right:10px;font:900 15px/1 'Noto Sans TC',sans-serif;color:#120e05;background:#f5d27a;border:0;border-radius:999px;padding:9px 14px;cursor:pointer}`;
document.head.appendChild(css);
let pill=null,shade=null,tab='code',lastFocus=null,wipeStep=0,flash='';
function paint(){
 if(pill){const narrow=matchMedia('(max-width:700px),(max-height:500px)').matches;pill.innerHTML=`<i class="${st.s}"></i>代碼${narrow?'':`<span>${esc(fmt(ws))} · ${SHORT[st.s]}</span>`}`;pill.title='試用代碼 '+fmt(ws)+'：'+TXT[st.s];pill.setAttribute('aria-label','試用代碼與 LINE（'+TXT[st.s]+'）')}
 if(shade&&!shade.hidden)body();
}
function copy(t,b){const done=()=>{const o=b.textContent;b.textContent='已複製';setTimeout(()=>{b.textContent=o},1500)};
 if(navigator.clipboard&&isSecureContext)navigator.clipboard.writeText(t).then(done,()=>fb());else fb();
 function fb(){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}a.remove()}}
function body(){
 const k=shade.firstChild,bad=/offline|full|limit/.test(st.s);
 k.querySelectorAll('header button[data-t]').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===tab));
 const S=n=>k.querySelector('section[data-s="'+n+'"]');['code','line','data'].forEach(n=>{S(n).hidden=n!==tab});
 if(tab==='code'){const keep=document.activeElement&&document.activeElement.id==='fyin'?document.activeElement.value:null;
  S('code').innerHTML=`<h3>你的試用代碼</h3><div class="code" id="fycode">${esc(fmt(ws))}</div>
  <p>這組代碼就是你的那本帳。換手機或電腦，輸入同一組就接著用；給同事同一組，就是同一本帳。</p>
  <div class="row"><button class="bt pri" data-a="cp">複製代碼</button><button class="bt" data-a="ln">複製接續連結</button></div>
  <p class="st${bad?' bad':''}"><b>●</b> ${esc(TXT[st.s])}${st.s==='saved'&&st.t?' '+st.t:''}</p>
  <div class="row"><input id="fyin" maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="輸入另一組代碼" aria-label="輸入另一組代碼"><button class="bt" data-a="sw">換成這組</button></div>
  ${flash?`<p class="st bad" role="status"><b>!</b> ${esc(flash)}</p>`:''}`;
  if(keep!=null){const i=k.querySelector('#fyin');i.value=keep;i.focus()}}
 if(tab==='line'){S('line').innerHTML=LINE&&API?`<h3>用 LINE 傳單據${st.line?' · 已綁定':''}</h3><div class="two"><div>
  <ol><li>加好友：<b>@${esc(LINE)}</b></li><li>把你的代碼 <b>${esc(fmt(ws))}</b> 傳給它，看完提醒按「同意」</li><li>傳單據照片，或打「金額 說明」</li></ol>
  <div class="row"><a class="bt pri" href="https://line.me/R/oaMessage/%40${encodeURIComponent(LINE)}/?${ws}" target="_blank" rel="noopener">開 LINE，自動帶代碼</a><a class="bt" href="https://line.me/R/ti/p/%40${encodeURIComponent(LINE)}" target="_blank" rel="noopener">只加好友</a></div>
  <p>傳完回到「管理 → 入帳」，看著照片確認金額，再按入帳。</p></div>${QR?`<div class="qr" aria-label="LINE 加好友條碼">${QR}</div>`:''}</div>
  <small>免費試用：照片存到 Google 雲端，用 Google 內建的文字辨識讀金額（不是 AI 模型）。請當成不保密，只傳範例或遮掉機密；同意才收，照片 30 天後刪除。</small>`
  :`<h3>用 LINE 傳單據</h3><p>LINE 上傳還在準備。現在先到「管理 → 入帳」，用範例單據走一次：確認 → 選科目 → 入帳。</p>`}
 if(tab==='data'){S('data').innerHTML=`<h3>你的資料</h3>
  <p><b>存什麼：</b>你在這裡按的每一步${LINE?'、你用 LINE 傳的單據':''}。不用登入，不記姓名和信箱${LINE?'；LINE 只記一組綁定用的編號':''}。</p>
  <p><b>存在哪：</b>賦盈的 Google 雲端（試算表${LINE?'、雲端硬碟':''}）${LINE?'；照片用 Google 內建的文字辨識讀，不是 AI 模型':''}。</p>
  <p><b>存多久：</b>60 天沒用就自動刪除；單據照片 30 天後刪除。</p>
  <p><b>提醒：</b>免費試用，資料交給 Google 的服務處理，請當成不保密：不要放真實個資或機密金額。畫面上的公司和數字都是虛構的範例。</p>
  <div class="row"><button class="bt red" data-a="wipe">${wipeStep?'確定刪除？再按一次':'刪除我的試用資料'}</button>${wipeStep?'<button class="bt" data-a="nowipe">不刪</button>':''}<small>刪除後會給你一組新的代碼</small></div><small>Bin Chang</small>`}
}
function open(t){if(!shade)return;if(t)tab=t;wipeStep=0;flash='';lastFocus=document.activeElement;shade.hidden=false;body();shade.querySelector('.x').focus();if(tab==='line'&&API&&LINE)watch()}
function shut(){if(!shade||shade.hidden)return;shade.hidden=true;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
let watching=0;
function watch(){clearInterval(watching);let n=0;watching=setInterval(async()=>{if(shade.hidden||tab!=='line'||st.line||++n>30)return clearInterval(watching);try{const r=await post({a:'inbox'},8000);if(r&&r.ok&&r.line){st.line=1;paint();insts.forEach(i=>i.reload())}}catch(e){}},5000)}
async function swap(v){
 const w=clean(v);if(!okWs(w)){flash='代碼是 10 個英數字（例：ABCDE-23456），再看一次。';return body()}
 if(w===ws){flash='這就是現在這一組。';return body()}
 if(LS.get(KDIRTY)==='1'&&API){flash='這台還有沒存上去的修改，等「已存到雲端」再換。';return body()}
 const old=ws;ws=w;
 try{const r=API?await post({a:'load'},12000):{ok:true};if(!r||!r.ok)throw 0;LS.set(KWS,w);[KDB,KREV,KDIRTY,KON].forEach(LS.del);if(r.data)adopt(r.data,r.rev);location.reload()}
 catch(e){ws=old;flash='連不到雲端，現在換不了，等一下再試。';body()}
}
async function wipe(){
 try{if(API){const r=await post({a:'wipe'},20000);if(!r||!r.ok)throw 0}[KDB,KREV,KDIRTY,KON,KDB+'-bak'].forEach(LS.del);LS.set(KWS,newWs());location.reload()}
 catch(e){wipeStep=0;flash='';tab='data';body();const b=shade.querySelector('[data-a="wipe"]');if(b)b.textContent='連不到雲端，沒有刪掉；再按一次'}
}
/* 看照片 */
let pv=null;
async function photo(id){
 if(!pv){pv=document.createElement('div');pv.className='fyp';pv.hidden=true;pv.setAttribute('role','dialog');pv.setAttribute('aria-modal','true');pv.setAttribute('aria-label','單據照片');document.body.appendChild(pv);pv.onclick=e=>{if(e.target===pv||e.target.tagName==='BUTTON')pv.hidden=true}}
 pv.innerHTML='<button>✕ 關閉</button><span>讀取照片…</span>';pv.hidden=false;pv.firstChild.focus();
 try{const r=await post({a:'img',id},30000);if(!r||!r.ok)throw new Error(r&&r.err==='big'?'照片太大，這裡開不了':'這張照片已經刪除或讀不到');
  if(!/^image\/(jpeg|png|webp|gif)$/.test(r.mime)||!/^[A-Za-z0-9+/=]+$/.test(r.b64))throw new Error('檔案格式不對');
  pv.querySelector('span').outerHTML=`<img alt="單據 ${esc(id)} 的照片" src="data:${r.mime};base64,${r.b64}">`}
 catch(e){const s=pv.querySelector('span');if(s)s.textContent=e.message&&/照片|格式/.test(e.message)?e.message:'連不到雲端，照片開不了'}
}
function init(){
 pill=document.getElementById('fyc');if(!pill)return;
 pill.type='button';pill.setAttribute('aria-haspopup','dialog');pill.onclick=()=>open();
 shade=document.createElement('div');shade.className='fys';shade.hidden=true;
 shade.innerHTML=`<div class="fyk" role="dialog" aria-modal="true" aria-label="試用代碼與 LINE"><header><button data-t="code">代碼</button><button data-t="line">LINE</button><button data-t="data">資料</button><button class="x" aria-label="關閉">×</button></header><section data-s="code"></section><section data-s="line" hidden></section><section data-s="data" hidden></section></div>`;
 document.body.appendChild(shade);
 shade.addEventListener('click',e=>{
  if(e.target===shade||e.target.closest('.x'))return shut();
  const t=e.target.closest('[data-t]');if(t){tab=t.dataset.t;wipeStep=0;flash='';body();if(tab==='line'&&API&&LINE)watch();return}
  const a=e.target.closest('[data-a]');if(!a)return;const k=a.dataset.a;
  if(k==='cp')copy(fmt(ws),a);else if(k==='ln')copy(location.origin+location.pathname.replace(/[^/]*$/,'')+'?ws='+ws,a);
  else if(k==='sw')swap(shade.querySelector('#fyin').value);
  else if(k==='nowipe'){wipeStep=0;body()}
  else if(k==='wipe'){if(!wipeStep){wipeStep=1;body()}else{a.disabled=true;a.textContent='刪除中…';wipe()}}
 });
 shade.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fyin')swap(e.target.value)});
 addEventListener('keydown',e=>{if(e.key==='Escape'){if(pv&&!pv.hidden)pv.hidden=true;else shut()}});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-fyc]');if(b){e.preventDefault();open(b.dataset.fyc||'code')}});
 addEventListener('resize',paint);
 paint();pull();
}
window.FYC={open,photo,get ws(){return ws},get state(){return st.s},pull,line:LINE,api:API};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
